import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  CustomersWorkspace,
  type CustomerAddress,
  type CustomerKyc,
  type CustomerRecord,
} from "@/components/CustomersWorkspace";

export default async function AdminCustomersPage() {
  await connection();
  const admin = createAdminClient();

  const [{ data: profiles }, { data: staffRows }, { data: kycRows }, { data: addresses }, { data: orders }, { data: loans }] =
    await Promise.all([
      admin
        .from("profiles")
        .select(
          "id, full_name, email, phone, is_verified, account_type, father_name, date_of_birth, gender, national_id_number, occupation, institution_name, student_id_number, city, address_line, emergency_contact_name, emergency_contact_phone, bio, preferred_loan_days, avatar_asset_id, created_at"
        )
        .eq("account_type", "customer")
        .order("created_at", { ascending: false })
        .limit(100),
      admin.from("staff_members").select("user_id"),
      admin.from("kyc_verifications").select("*"),
      admin.from("addresses").select("id, user_id, label, recipient_name, phone, line1, city, country, is_default"),
      admin.from("orders").select("user_id, total_minor, status"),
      admin.from("loans").select("user_id, status").in("status", ["checked_out", "overdue"]),
    ]);

  const staffIdSet = new Set((staffRows ?? []).map((s) => s.user_id));

  const kycByUser = new Map<string, CustomerKyc>();
  for (const k of kycRows ?? []) {
    kycByUser.set(k.user_id, k as CustomerKyc);
  }

  const addrByUser = new Map<string, CustomerAddress[]>();
  for (const a of addresses ?? []) {
    const list = addrByUser.get(a.user_id) ?? [];
    list.push(a as CustomerAddress);
    addrByUser.set(a.user_id, list);
  }

  const orderStatsByUser = new Map<string, { count: number; spent: number }>();
  for (const o of orders ?? []) {
    if (!o.user_id) continue;
    const prev = orderStatsByUser.get(o.user_id) ?? { count: 0, spent: 0 };
    prev.count += 1;
    if (o.status !== "cancelled") prev.spent += o.total_minor ?? 0;
    orderStatsByUser.set(o.user_id, prev);
  }

  const loanCountByUser = new Map<string, number>();
  for (const l of loans ?? []) {
    loanCountByUser.set(l.user_id, (loanCountByUser.get(l.user_id) ?? 0) + 1);
  }

  const customers: CustomerRecord[] = (profiles ?? [])
    .filter((p) => !staffIdSet.has(p.id))
    .map((p) => {
    const ord = orderStatsByUser.get(p.id) ?? { count: 0, spent: 0 };
    return {
      ...p,
      kyc: kycByUser.get(p.id) ?? null,
      addresses: addrByUser.get(p.id) ?? [],
      order_count: ord.count,
      total_spent_minor: ord.spent,
      active_loan_count: loanCountByUser.get(p.id) ?? 0,
    };
  });

  return <CustomersWorkspace customers={customers} />;
}
