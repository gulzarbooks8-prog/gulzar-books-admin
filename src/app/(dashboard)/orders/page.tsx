import { connection } from "next/server";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  XCircle,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import { OrderActions } from "@/components/OrderActions";

const STATUS_TABS = [
  { key: "", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ref?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("orders")
    .select("*, order_items (*), shipments (*), pickups (*), profiles (full_name, email, phone)")
    .order("created_at", { ascending: false });

  if (sp.status) query = query.eq("status", sp.status);
  if (sp.ref) query = query.ilike("reference", `%${sp.ref}%`);

  const [{ data: orders }, { data: allStats }] = await Promise.all([
    query.limit(50),
    admin.from("orders").select("status, total_minor"),
  ]);

  const rows = allStats ?? [];
  const totalCount = rows.length;
  const activeCount = rows.filter((r) => r.status === "pending" || r.status === "confirmed").length;
  const completedCount = rows.filter((r) => r.status === "completed").length;
  const cancelledCount = rows.filter((r) => r.status === "cancelled").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Order Operations
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Orders &amp; Fulfillment
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Inspect customer orders, dispatch shipments with tracking, verify store pickups, and manage cancellations.
          </p>
        </div>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Total Orders</div>
            <div className="text-2xl font-bold text-zinc-900">{totalCount}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">In Progress</div>
            <div className="text-2xl font-bold text-zinc-900">{activeCount}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Completed</div>
            <div className="text-2xl font-bold text-zinc-900">{completedCount}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Cancelled</div>
            <div className="text-2xl font-bold text-zinc-900">{cancelledCount}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="clay-surface p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = (sp.status ?? "") === tab.key;
            const href = tab.key ? `/orders?status=${tab.key}` : "/orders";
            return (
              <Link
                key={tab.key || "all"}
                href={href}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? "clay-btn-primary text-white" : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form className="flex flex-wrap items-center gap-2">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="ref"
              defaultValue={sp.ref ?? ""}
              placeholder="Search order ref (ORD-...)..."
              className="w-60 pl-9 pr-3.5 py-2 clay-input text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
            />
          </div>
          <button type="submit" className="px-4 py-2 clay-btn-primary text-xs font-semibold">
            Search
          </button>
        </form>
      </div>

      {/* Orders Table */}
      <div className="clay-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Order &amp; Customer</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Fulfillment</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(orders ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Package className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                    <div className="font-medium text-zinc-700">No matching orders found</div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      Real customer orders placed on the storefront will appear here.
                    </div>
                  </td>
                </tr>
              ) : (
                (orders ?? []).map((o) => {
                  const prof = o.profiles as unknown as {
                    full_name: string | null;
                    email: string | null;
                    phone: string | null;
                  } | null;
                  const statusTone =
                    o.status === "completed"
                      ? "bg-emerald-50 text-emerald-700"
                      : o.status === "cancelled"
                        ? "bg-rose-50 text-rose-700"
                        : o.status === "confirmed"
                          ? "bg-sky-50 text-[#0A66A6]"
                          : "bg-amber-50 text-amber-800";

                  return (
                    <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0A66A6]">{o.reference}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${statusTone}`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-700 font-medium mt-0.5">
                          {prof?.full_name || prof?.email || "Customer"}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {formatDateLocal(o.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <ul className="text-xs space-y-0.5 text-zinc-700">
                          {(
                            o.order_items as Array<{
                              id: string;
                              title_snapshot: string;
                              quantity: number;
                            }>
                          ).map((it) => (
                            <li key={it.id} className="font-medium">
                              {it.quantity}× {it.title_snapshot}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-zinc-700 capitalize text-xs font-medium">
                          {o.fulfillment_method.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            o.payment_status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {o.payment_status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-zinc-900 whitespace-nowrap">
                        {formatMoney(o.total_minor, o.currency || "PKR")}
                      </td>
                      <td className="px-5 py-3.5">
                        <OrderActions
                          orderId={o.id}
                          fulfillmentMethod={o.fulfillment_method}
                          status={o.status}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
