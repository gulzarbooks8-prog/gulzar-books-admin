import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { sendTransactionalEmail } from "@/lib/email";
import { formatDateLocal, formatMoney } from "@/lib/format";

const ALLOWED_STATUSES = new Set(["requested", "printing", "ready", "delivered", "cancelled"]);

function addMonthsExact(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiStaff("library.manage");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const cardId = String(body?.cardId ?? "");
  const action = String(body?.action ?? "");
  const planId = body?.planId ? String(body.planId) : null;

  if (!cardId || !action) {
    return NextResponse.json({ error: "cardId and action are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: card } = await admin
    .from("library_cards")
    .select("*, profiles!library_cards_user_id_fkey (email, full_name)")
    .eq("id", cardId)
    .single();

  if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });
  const prof = card.profiles as unknown as { email: string | null; full_name: string | null } | null;

  if (action === "activate_3m" || action === "activate_plan") {
    const [{ data: kyc }, { data: plan }] = await Promise.all([
      admin
        .from("kyc_verifications")
        .select("status")
        .eq("user_id", card.user_id)
        .maybeSingle(),
      (planId || card.plan_id)
        ? admin
            .from("library_card_plans")
            .select("*")
            .eq("id", planId || card.plan_id)
            .maybeSingle()
        : admin
            .from("library_card_plans")
            .select("*")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .limit(1)
            .maybeSingle(),
    ]);

    if (kyc?.status !== "approved") {
      return NextResponse.json(
        { error: "Cannot activate library card: customer KYC is not approved yet." },
        { status: 403 }
      );
    }

    const months = plan?.duration_months ?? 3;
    const durationDays = plan?.duration_days ?? 90;
    const feeMinor = plan?.price_minor ?? 50000;
    const planName = plan?.name ?? `${months}-Month Library Pass`;

    const now = new Date();
    const expires = addMonthsExact(now, months);

    const { error: upErr } = await admin
      .from("library_cards")
      .update({
        plan_id: plan?.id ?? card.plan_id ?? null,
        duration_days: durationDays,
        status: "active",
        membership_status: "active",
        membership_started_at: now.toISOString(),
        membership_expires_at: expires.toISOString(),
        membership_fee_minor: feeMinor,
      })
      .eq("id", cardId);

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

    await admin.from("notifications").insert({
      user_id: card.user_id,
      type: "library_card",
      title: `${planName} Activated!`,
      body: `Your Gulzar Library Card (${card.card_number}) is active from ${formatDateLocal(now)} to ${formatDateLocal(expires)}. Enjoy ${months} months of free home book borrowing!`,
    });

    await sendTransactionalEmail({
      to: prof?.email,
      subject: `Gulzar Books — ${planName} (${card.card_number}) Activated!`,
      heading: `Your ${planName} is Now Active`,
      bodyHtml: `<p>Dear ${prof?.full_name || "Reader"}, your <strong>${planName} (${formatMoney(feeMinor, "PKR")})</strong> is now active!</p>
        <p><strong>Card Number:</strong> ${card.card_number}<br/>
        <strong>Start Date:</strong> ${formatDateLocal(now)}<br/>
        <strong>Expiry Date:</strong> ${formatDateLocal(expires)}</p>
        <p>You can now borrow physical books home for free in Quetta during this ${months}-month period.</p>`,
      ctaLabel: "Open My Library Card",
      ctaUrl: "/account/card",
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "suspend") {
    await admin
      .from("library_cards")
      .update({ status: "suspended", membership_status: "suspended" })
      .eq("id", cardId);
    return NextResponse.json({ ok: true });
  }

  if (action === "reactivate") {
    await admin
      .from("library_cards")
      .update({ status: "active", membership_status: "active" })
      .eq("id", cardId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiStaff("library.manage");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const requestId = String(body?.requestId ?? "");
  const status = body?.status ? String(body.status) : undefined;
  const paymentStatus =
    body?.paymentStatus === "paid" || body?.paymentStatus === "pending"
      ? body.paymentStatus
      : undefined;

  if (!requestId) {
    return NextResponse.json({ error: "requestId is required" }, { status: 400 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (status && ALLOWED_STATUSES.has(status)) updates.status = status;
  if (paymentStatus) updates.payment_status = paymentStatus;

  const admin = createAdminClient();
  const { data: row, error: upErr } = await admin
    .from("library_card_requests")
    .update(updates)
    .eq("id", requestId)
    .select(
      "*, profiles!library_card_requests_user_id_fkey (email, full_name), library_cards (card_number), library_card_plans (*)"
    )
    .single();

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  const prof = row.profiles as unknown as { email: string | null; full_name: string | null } | null;
  const cardObj = row.library_cards as unknown as { card_number: string } | null;
  const planObj = row.library_card_plans as unknown as {
    id: string;
    name: string;
    duration_months: number;
    duration_days: number;
    price_minor: number;
  } | null;

  let activatedDates: { start: string; end: string; planName: string } | null = null;
  if (paymentStatus === "paid") {
    const { data: kyc } = await admin
      .from("kyc_verifications")
      .select("status")
      .eq("user_id", row.user_id)
      .maybeSingle();

    if (kyc?.status === "approved") {
      const months = planObj?.duration_months ?? 3;
      const durationDays = planObj?.duration_days ?? row.duration_days ?? 90;
      const planName = planObj?.name ?? `${months}-Month Library Pass`;
      const now = new Date();
      const expires = addMonthsExact(now, months);

      await admin
        .from("library_cards")
        .update({
          plan_id: planObj?.id ?? row.plan_id ?? null,
          duration_days: durationDays,
          status: "active",
          membership_status: "active",
          membership_started_at: now.toISOString(),
          membership_expires_at: expires.toISOString(),
          membership_fee_minor: row.fee_minor,
        })
        .eq("id", row.card_id);
      activatedDates = {
        start: formatDateLocal(now),
        end: formatDateLocal(expires),
        planName,
      };
    }
  }

  if (status || paymentStatus === "paid") {
    const nextStatus = status ?? row.status;
    await admin.from("notifications").insert({
      user_id: row.user_id,
      type: "library_card",
      title: activatedDates
        ? `${activatedDates.planName} Activated!`
        : `Library Card Status: ${nextStatus.toUpperCase()}`,
      body: activatedDates
        ? `Your ${activatedDates.planName} (${cardObj?.card_number}) is active from ${activatedDates.start} to ${activatedDates.end}.`
        : `Your library card order is now ${nextStatus}.`,
    });

    await sendTransactionalEmail({
      to: prof?.email,
      subject: activatedDates
        ? `Gulzar Books — ${activatedDates.planName} (${cardObj?.card_number || ""}) Activated!`
        : `Gulzar Books — Library Card Update (${nextStatus})`,
      heading: activatedDates
        ? `Your ${activatedDates.planName} is Active!`
        : `Library Card Status: ${nextStatus.toUpperCase()}`,
      bodyHtml: activatedDates
        ? `<p>Payment of <strong>${formatMoney(row.fee_minor, row.currency || "PKR")}</strong> confirmed! Your ${activatedDates.planName} is now active.</p>
           <p><strong>Card Number:</strong> ${cardObj?.card_number}<br/>
           <strong>Start Date:</strong> ${activatedDates.start}<br/>
           <strong>Expiry Date:</strong> ${activatedDates.end}</p>`
        : `<p>Your Library Card order (${cardObj?.card_number}) status is now <strong>${nextStatus}</strong>.</p>`,
      ctaLabel: "View My Library Card",
      ctaUrl: "/account/card",
    });
  }

  return NextResponse.json({ request: row });
}
