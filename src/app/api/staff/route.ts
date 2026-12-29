import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

const ALLOWED_ROLES = new Set([
  "owner",
  "catalog_editor",
  "librarian",
  "fulfillment",
  "finance",
  "support",
]);

export async function GET() {
  const { error, session } = await requireApiStaff();
  if (error || !session) return error!;

  const admin = createAdminClient();
  const [{ data: staff }, { data: roles }] = await Promise.all([
    admin
      .from("staff_members")
      .select("user_id, role_id, is_active, created_at, profiles!staff_members_user_id_fkey (full_name, email, phone)")
      .order("created_at", { ascending: false }),
    admin.from("roles").select("id, name, description").order("id"),
  ]);

  return NextResponse.json({
    staff: staff ?? [],
    roles: roles ?? [],
    currentRole: session.roleId,
  });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff();
  if (error || !session) return error!;

  if (session.roleId !== "owner") {
    return NextResponse.json(
      { error: "Only the Store Owner can create new admin/staff accounts." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const roleId = String(body?.roleId ?? "catalog_editor");

  if (!fullName || !email || password.length < 8) {
    return NextResponse.json(
      { error: "Full name, valid email, and password (min 8 chars) are required." },
      { status: 400 }
    );
  }

  if (!ALLOWED_ROLES.has(roleId)) {
    return NextResponse.json({ error: "Invalid staff role." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Enforce strict separation: do not reuse an existing storefront customer email
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existingProfile) {
    return NextResponse.json(
      {
        error:
          "This email already belongs to an existing account. Use a dedicated staff email so admin and storefront customer accounts remain strictly separate.",
      },
      { status: 409 }
    );
  }

  const { data: createdUser, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, account_scope: "staff" },
  });

  if (authErr || !createdUser.user) {
    return NextResponse.json(
      { error: authErr?.message || "Failed to create staff auth user." },
      { status: 400 }
    );
  }

  const userId = createdUser.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
    account_type: "staff",
    is_verified: true,
  });

  const { error: staffErr } = await admin.from("staff_members").insert({
    user_id: userId,
    role_id: roleId,
    is_active: true,
    mfa_required: false,
  });

  if (staffErr) {
    return NextResponse.json({ error: staffErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, userId, email, roleId }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireApiStaff();
  if (error || !session) return error!;

  if (session.roleId !== "owner") {
    return NextResponse.json(
      { error: "Only the Store Owner can modify staff roles or status." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const userId = String(body?.userId ?? "");
  if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

  if (userId === session.userId && body?.isActive === false) {
    return NextResponse.json(
      { error: "You cannot deactivate your own owner account." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body?.isActive === "boolean") updates.is_active = body.isActive;
  if (body?.roleId && ALLOWED_ROLES.has(String(body.roleId))) {
    updates.role_id = String(body.roleId);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid updates provided." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: upErr } = await admin
    .from("staff_members")
    .update(updates)
    .eq("user_id", userId);

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
