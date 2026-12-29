import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiStaff("library.manage");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "Plan id is required" }, { status: 400 });

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body?.name === "string" && body.name.trim()) updates.name = body.name.trim();
  if (typeof body?.badge === "string") updates.badge = body.badge.trim() || null;
  if (typeof body?.description === "string") updates.description = body.description.trim() || null;
  if (Number.isFinite(Number(body?.price_minor)) && Number(body.price_minor) >= 0) {
    updates.price_minor = Math.round(Number(body.price_minor));
  }
  if (Number.isFinite(Number(body?.duration_days)) && Number(body.duration_days) > 0) {
    updates.duration_days = Math.round(Number(body.duration_days));
  }
  if (typeof body?.is_active === "boolean") updates.is_active = body.is_active;

  const admin = createAdminClient();
  const { data, error: upErr } = await admin
    .from("library_card_plans")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });
  return NextResponse.json({ plan: data });
}
