import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireApiStaff("settings.manage");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const admin = createAdminClient();

  const { data, error: upErr } = await admin
    .from("store_settings")
    .update({
      store_name: String(body?.store_name ?? "Gulzar Books"),
      support_email: body?.support_email || null,
      support_phone: body?.support_phone || null,
      store_address: body?.store_address || null,
      opening_hours: body?.opening_hours || null,
      currency: String(body?.currency ?? "PKR"),
      country: String(body?.country ?? "US"),
      timezone: String(body?.timezone ?? "UTC"),
      checkout_enabled: Boolean(body?.checkout_enabled),
      cod_enabled: Boolean(body?.cod_enabled),
      bank_transfer_enabled: Boolean(body?.bank_transfer_enabled),
      card_payment_enabled: Boolean(body?.card_payment_enabled),
      shipping_flat_minor: Math.max(0, Math.round(Number(body?.shipping_flat_minor ?? 0))),
      loan_days: Math.max(1, Math.round(Number(body?.loan_days ?? 14))),
      max_loans_per_member: Math.max(1, Math.round(Number(body?.max_loans_per_member ?? 3))),
      max_renewals: Math.max(0, Math.round(Number(body?.max_renewals ?? 2))),
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });
  return NextResponse.json({ settings: data });
}
