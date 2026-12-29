import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("finance.reconcile");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const action = String(body?.action ?? "");
  const admin = createAdminClient();

  if (action === "approve_payment") {
    const attemptId = String(body?.attemptId ?? "");
    const { error: rpcErr } = await admin.rpc("confirm_payment_collected", {
      p_attempt_id: attemptId,
      p_provider_reference: body?.reference || "STAFF-VERIFIED",
      p_actor_id: session.userId,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (action === "reject_payment") {
    const attemptId = String(body?.attemptId ?? "");
    await admin.from("payment_attempts").update({ status: "failed" }).eq("id", attemptId);
    return NextResponse.json({ ok: true });
  }

  if (action === "refund") {
    const { error: permErr } = await requireApiStaff("finance.refund");
    if (permErr) return permErr;

    const orderId = String(body?.orderId ?? "");
    const amountMinor = Math.round(Number(body?.amountMinor ?? 0));
    const reason = String(body?.reason ?? "").trim();
    if (!orderId || amountMinor <= 0 || !reason) {
      return NextResponse.json(
        { error: "orderId, positive amountMinor, and reason are required" },
        { status: 400 }
      );
    }

    const { data: refundId, error: rpcErr } = await admin.rpc("process_refund", {
      p_order_id: orderId,
      p_amount_minor: amountMinor,
      p_reason: reason,
      p_actor_id: session.userId,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    return NextResponse.json({ ok: true, refundId });
  }

  return NextResponse.json({ error: "Unsupported finance action" }, { status: 400 });
}
