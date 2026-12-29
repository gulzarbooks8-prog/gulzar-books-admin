import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

export async function GET() {
  const { error } = await requireApiStaff();
  if (error) return error;

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("bank_accounts")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
  return NextResponse.json({ banks: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiStaff("finance.manage");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const bankName = String(body?.bank_name ?? "").trim();
  const accountTitle = String(body?.account_title ?? "").trim();
  const accountNumber = String(body?.account_number ?? "").trim();

  if (!bankName || !accountTitle || !accountNumber) {
    return NextResponse.json(
      { error: "Bank name, account title, and account number are required." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("bank_accounts")
    .insert({
      bank_name: bankName,
      account_title: accountTitle,
      account_number: accountNumber,
      iban: body?.iban?.trim() || null,
      branch_code: body?.branch_code?.trim() || null,
      branch_name: body?.branch_name?.trim() || null,
      swift_code: body?.swift_code?.trim() || null,
      contact_email: body?.contact_email?.trim() || null,
      contact_phone: body?.contact_phone?.trim() || null,
      instructions: body?.instructions?.trim() || null,
      is_active: body?.is_active !== false,
    })
    .select("*")
    .single();

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
  return NextResponse.json({ bank: data }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiStaff("finance.manage");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const fields = [
    "bank_name",
    "account_title",
    "account_number",
    "iban",
    "branch_code",
    "branch_name",
    "swift_code",
    "contact_email",
    "contact_phone",
    "instructions",
  ] as const;

  for (const key of fields) {
    if (body?.[key] !== undefined) {
      updates[key] = typeof body[key] === "string" ? body[key].trim() || null : body[key];
    }
  }
  if (typeof body?.is_active === "boolean") updates.is_active = body.is_active;

  const admin = createAdminClient();
  const { data, error: dbErr } = await admin
    .from("bank_accounts")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
  return NextResponse.json({ bank: data });
}

export async function DELETE(req: NextRequest) {
  const { error } = await requireApiStaff("finance.manage");
  if (error) return error;

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const admin = createAdminClient();
  const { error: dbErr } = await admin.from("bank_accounts").delete().eq("id", id);
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
