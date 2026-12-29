import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export interface StaffSession {
  userId: string;
  email: string;
  fullName: string;
  roleId: string;
  permissions: string[];
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_members")
    .select("user_id, role_id, is_active")
    .eq("user_id", user.id)
    .single();

  if (!staff?.is_active) return null;

  const [{ data: profile }, { data: perms }] = await Promise.all([
    admin.from("profiles").select("full_name, email").eq("id", user.id).single(),
    admin.from("role_permissions").select("permission_id").eq("role_id", staff.role_id),
  ]);

  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? "",
    fullName: profile?.full_name ?? "Staff Member",
    roleId: staff.role_id,
    permissions: (perms ?? []).map((p) => p.permission_id),
  };
}

export async function requireStaff(requiredPermission?: string): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    redirect("/login");
  }
  if (
    requiredPermission &&
    session.roleId !== "owner" &&
    !session.permissions.includes(requiredPermission)
  ) {
    redirect("/?denied=1");
  }
  return session;
}

export function hasStaffPermission(session: StaffSession, perm: string): boolean {
  return session.roleId === "owner" || session.permissions.includes(perm);
}
