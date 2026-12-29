import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { StaffManager, type RoleOption, type StaffMemberRow } from "@/components/StaffManager";

export default async function AdminStaffPage() {
  await connection();
  const session = await requireStaff();
  const admin = createAdminClient();

  const [{ data: staffRaw }, { data: rolesRaw }] = await Promise.all([
    admin
      .from("staff_members")
      .select("user_id, role_id, is_active, created_at, profiles!staff_members_user_id_fkey (full_name, email)")
      .order("created_at", { ascending: false }),
    admin.from("roles").select("id, name, description").order("id"),
  ]);

  const initialStaff: StaffMemberRow[] = (staffRaw ?? []).map((s) => {
    const p = s.profiles as unknown as { full_name: string | null; email: string | null } | null;
    return {
      user_id: s.user_id,
      role_id: s.role_id,
      is_active: s.is_active,
      created_at: s.created_at,
      full_name: p?.full_name ?? null,
      email: p?.email ?? null,
    };
  });

  return (
    <StaffManager
      initialStaff={initialStaff}
      roles={(rolesRaw ?? []) as RoleOption[]}
      currentUserId={session.userId}
      isOwner={session.roleId === "owner"}
    />
  );
}
