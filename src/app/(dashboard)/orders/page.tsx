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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-zinc-500 truncate">Total Orders</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{totalCount}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-zinc-500 truncate">In Progress</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{activeCount}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-zinc-500 truncate">Completed</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{completedCount}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-zinc-500 truncate">Cancelled</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{cancelledCount}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="clay-surface p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((tab) => {
            const active = (sp.status ?? "") === tab.key;
            const href = tab.key ? `/orders?status=${tab.key}` : "/orders";
            return (
              <Link
                key={tab.key || "all"}
                href={href}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? "clay-btn-primary text-white" : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form className="flex items-center gap-2 w-full lg:w-auto">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="ref"
              defaultValue={sp.ref ?? ""}
              placeholder="Order ref (ORD-...)..."
              className="w-full lg:w-60 pl-9 pr-3 py-2 clay-input text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
            />
          </div>
          <button type="submit" className="px-4 py-2 clay-btn-primary text-xs font-semibold shrink-0">
            Search
          </button>
        </form>
      </div>

      {/* Mobile Stacked Orders (Zero horizontal scroll) */}
      <div className="md:hidden space-y-3">
        {(orders ?? []).length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-2.5">
            <div
              style={{ background: "linear-gradient(135deg, #00AEEF, #0A66A6)" }}
              className="w-12 h-12 rounded-[16px] text-white flex items-center justify-center mx-auto shadow-md"
            >
              <Package className="w-6 h-6" />
            </div>
            <div className="font-serif text-base font-bold text-[#141414]">
              No matching orders found
            </div>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Real customer orders placed on the storefront will appear here.
            </p>
          </div>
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
              <div
                key={`m-${o.id}`}
                className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#0A66A6]">{o.reference}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${statusTone}`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#141414] mt-0.5 truncate">
                      {prof?.full_name || prof?.email || "Customer"}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateLocal(o.created_at)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-[#141414]">
                      {formatMoney(o.total_minor, o.currency || "PKR")}
                    </div>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                        o.payment_status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {o.payment_status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-0.5 pt-2 border-t border-slate-100">
                  {(
                    o.order_items as Array<{
                      id: string;
                      title_snapshot: string;
                      quantity: number;
                    }>
                  ).map((it) => (
                    <div key={it.id} className="truncate font-medium">
                      {it.quantity}× {it.title_snapshot}
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 capitalize text-[11px] font-semibold">
                    {o.fulfillment_method.replace("_", " ")}
                  </span>
                  <OrderActions
                    orderId={o.id}
                    fulfillmentMethod={o.fulfillment_method}
                    status={o.status}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Orders Table */}
      <div className="hidden md:block clay-surface overflow-hidden">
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
