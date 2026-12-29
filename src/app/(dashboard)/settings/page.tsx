import { connection } from "next/server";
import Link from "next/link";
import { CheckCircle2, Sparkles, UserCog, XCircle } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/SettingsForm";

export default async function AdminSettingsPage() {
  await connection();
  const admin = createAdminClient();
  const [{ data: settings }, { data: staff }] = await Promise.all([
    admin.from("store_settings").select("*").eq("id", 1).single(),
    admin
      .from("staff_members")
      .select("user_id, role_id, is_active, profiles!staff_members_user_id_fkey (full_name, email)")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Platform Configuration
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Store Settings &amp; Staff Access
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Configure PKR currency, country, timezone, payment methods, shipping fees, and library lending rules.
          </p>
        </div>
        <Link
          href="/staff"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 clay-btn-primary text-xs font-semibold self-start sm:self-auto"
        >
          <UserCog className="w-4 h-4" />
          Manage Admin Team
        </Link>
      </div>

      {settings && <SettingsForm initial={settings} />}

      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Active Staff Members ({(staff ?? []).length})
          </h2>
          <Link href="/staff" className="text-xs font-semibold text-[#0A66A6] hover:underline">
            + Add / Edit Staff
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Name</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(staff ?? []).map((s) => {
                const p = s.profiles as unknown as { full_name: string; email: string } | null;
                return (
                  <tr key={s.user_id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-semibold text-zinc-900">
                      {p?.full_name || "Staff"}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">{p?.email || "—"}</td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold capitalize">
                        {s.role_id.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          s.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {s.is_active ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {s.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
