import { NextResponse } from "next/server";
import { getStaffSession, hasStaffPermission } from "@/lib/auth";

export async function requireApiStaff(permission?: string) {
  const session = await getStaffSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), session: null };
  }
  if (permission && !hasStaffPermission(session, permission)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), session: null };
  }
  return { error: null, session };
}
