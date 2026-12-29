import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  CardsWorkspace,
  type AdminCardItem,
  type AdminCardPlan,
  type AdminCardRequestItem,
} from "@/components/CardsWorkspace";

export default async function AdminCardsPage() {
  await connection();
  const admin = createAdminClient();

  const [{ data: cardsRaw }, { data: requestsRaw }, { data: kycRows }, { data: plansRaw }] =
    await Promise.all([
      admin
        .from("library_cards")
        .select(
          `
          *,
          profiles!library_cards_user_id_fkey (
            full_name, father_name, email, phone, city, institution_name, avatar_asset_id
          )
        `
        )
        .order("created_at", { ascending: false }),
      admin
        .from("library_card_requests")
        .select(
          `
          *,
          profiles!library_card_requests_user_id_fkey (full_name, email),
          library_cards (card_number)
        `
        )
        .order("created_at", { ascending: false })
        .limit(50),
      admin.from("kyc_verifications").select("user_id, status"),
      admin.from("library_card_plans").select("*").order("sort_order", { ascending: true }),
    ]);

  const kycMap = new Map<string, string>();
  for (const k of kycRows ?? []) {
    kycMap.set(k.user_id, k.status);
  }

  const cards: AdminCardItem[] = (cardsRaw ?? []).map((c) => {
    const p = c.profiles as unknown as {
      full_name: string | null;
      father_name: string | null;
      email: string | null;
      phone: string | null;
      city: string | null;
      institution_name: string | null;
      avatar_asset_id: string | null;
    } | null;

    return {
      id: c.id,
      user_id: c.user_id,
      card_number: c.card_number,
      issued_at: c.issued_at,
      expires_at: c.expires_at,
      status: c.status,
      membership_status: c.membership_status ?? "inactive",
      membership_started_at: c.membership_started_at ?? null,
      membership_expires_at: c.membership_expires_at ?? null,
      membership_fee_minor: c.membership_fee_minor ?? 50000,
      member_name: p?.full_name ?? null,
      member_father_name: p?.father_name ?? null,
      member_email: p?.email ?? null,
      member_phone: p?.phone ?? null,
      member_city: p?.city ?? null,
      member_institution: p?.institution_name ?? null,
      member_avatar_id: p?.avatar_asset_id ?? null,
      kyc_status: kycMap.get(c.user_id) ?? null,
    };
  });

  const requests: AdminCardRequestItem[] = (requestsRaw ?? []).map((r) => {
    const p = r.profiles as unknown as { full_name: string | null; email: string | null } | null;
    const lc = r.library_cards as unknown as { card_number: string | null } | null;
    return {
      id: r.id,
      user_id: r.user_id,
      card_id: r.card_id,
      request_type: r.request_type ?? "print_card",
      fee_minor: r.fee_minor,
      currency: r.currency,
      fulfillment_method: r.fulfillment_method,
      delivery_address: r.delivery_address,
      contact_phone: r.contact_phone,
      payment_status: r.payment_status,
      status: r.status,
      created_at: r.created_at,
      member_name: p?.full_name ?? null,
      member_email: p?.email ?? null,
      card_number: lc?.card_number ?? null,
    };
  });

  return (
    <CardsWorkspace
      cards={cards}
      requests={requests}
      plans={(plansRaw ?? []) as AdminCardPlan[]}
    />
  );
}
