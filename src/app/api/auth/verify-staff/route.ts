import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_members")
    .select("user_id, role_id, is_active")
    .eq("user_id", user.id)
    .single();

  if (!staff || !staff.is_active) {
    await supabase.auth.signOut();
    return NextResponse.json(
      {
        error:
          "Access denied. Storefront customer accounts cannot sign in to the Gulzar Admin Desk.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, roleId: staff.role_id });
}
