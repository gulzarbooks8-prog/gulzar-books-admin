import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { count } = await admin
    .from("staff_members")
    .select("*", { count: "exact", head: true })
    .eq("role_id", "owner")
    .eq("is_active", true);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "An active owner already exists. Ask the owner for a staff invitation." },
      { status: 403 }
    );
  }

  await admin.from("profiles").upsert({
    id: user.id,
    email: user.email,
    full_name: user.user_metadata?.full_name || "Store Owner",
    is_verified: true,
  });

  const { error } = await admin.from("staff_members").insert({
    user_id: user.id,
    role_id: "owner",
    is_active: true,
    mfa_required: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, role: "owner" });
}
