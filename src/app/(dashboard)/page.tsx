import Link from "next/link";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import {
  BookPlus,
  ShoppingBag,
  AlertTriangle,
  Clock,
  CheckCircle2,
  LifeBuoy,
  FileCheck,
  TrendingUp,
  ArrowRight,
  BookOpen,
  Users,
  Library,
  HardDrive,
  ShieldCheck,
  Star,
  Activity,
} from "lucide-react";

export default async function AdminDashboardPage() {
  await connection();
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const [
    { count: publishedBooksCount },
    { count: draftBooksCount },
    { count: totalCustomersCount },
    { count: pendingKycCount },
    { count: approvedKycCount },
    { count: pendingOrdersCount },
    { count: totalOrdersCount },
    { count: unverifiedPaymentsCount },
    { count: readyPickupsCount },
    { count: overdueLoansCount },
    { count: activeLoansCount },
    { count: availCopiesCount },
    { count: pendingReviewsCount },
    { count: openTicketsCount },
    { data: stockRows },
    { data: payments },
    { data: refunds },
    { data: mediaRows },
    { data: settings },
    { data: recentOrders },
    { data: recentEvents },
  ] = await Promise.all([
    admin.from("books").select("*", { count: "exact", head: true }).eq("status", "published"),
    admin.from("books").select("*", { count: "exact", head: true }).eq("status", "draft"),
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin.from("kyc_verifications").select("*", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("kyc_verifications").select("*", { count: "exact", head: true }).eq("status", "approved"),
    admin.from("orders").select("*", { count: "exact", head: true }).in("status", ["pending", "review_required"]),
    admin.from("orders").select("*", { count: "exact", head: true }),
    admin.from("payment_attempts").select("*", { count: "exact", head: true }).eq("status", "processing"),
    admin.from("pickups").select("*", { count: "exact", head: true }).eq("status", "ready"),
    admin.from("loans").select("*", { count: "exact", head: true }).in("status", ["checked_out", "overdue"]).lt("due_at", nowIso),
    admin.from("loans").select("*", { count: "exact", head: true }).in("status", ["checked_out", "overdue"]),
    admin.from("library_copies").select("*", { count: "exact", head: true }).eq("status", "available"),
    admin.from("reviews").select("*", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("tickets").select("*", { count: "exact", head: true }).in("status", ["open", "waiting_staff"]),
    admin.from("stock_levels").select("edition_id, on_hand, reserved, low_stock_threshold"),
    admin.from("payment_attempts").select("amount_minor, currency, status").in("status", ["collected", "partially_refunded", "refunded"]),
    admin.from("refunds").select("amount_minor, currency, status").eq("status", "settled"),
    admin.from("media_assets").select("size_bytes").eq("status", "ready"),
    admin.from("store_settings").select("*").eq("id", 1).single(),
    admin.from("orders").select("id, reference, status, payment_status, total_minor, currency, created_at").order("created_at", { ascending: false }).limit(6),
    admin.from("business_events").select("*").order("created_at", { ascending: false }).limit(8),
  ]);

  const lowStockCount = (stockRows ?? []).filter(
    (s) => s.on_hand - s.reserved <= s.low_stock_threshold
  ).length;
  const totalStockUnits = (stockRows ?? []).reduce((s, r) => s + Math.max(0, r.on_hand - r.reserved), 0);
  const totalMediaBytes = (mediaRows ?? []).reduce((s, m) => s + Number(m.size_bytes || 0), 0);
  const totalMediaMb = (totalMediaBytes / (1024 * 1024)).toFixed(2);

  const collectedByCurrency = new Map<string, number>();
  for (const p of payments ?? []) {
    collectedByCurrency.set(p.currency, (collectedByCurrency.get(p.currency) ?? 0) + p.amount_minor);
  }
  const refundedByCurrency = new Map<string, number>();
  for (const r of refunds ?? []) {
    refundedByCurrency.set(r.currency, (refundedByCurrency.get(r.currency) ?? 0) + r.amount_minor);
  }

  const defaultCurrency = settings?.currency ?? "PKR";
  const grossDefault = collectedByCurrency.get(defaultCurrency) ?? 0;
  const refundDefault = refundedByCurrency.get(defaultCurrency) ?? 0;
  const netDefault = grossDefault - refundDefault;
  const tz = settings?.timezone ?? "UTC";

  const queues = [
    {
      label: "Orders Awaiting Action",
      count: pendingOrdersCount ?? 0,
      href: "/orders?status=pending",
      icon: ShoppingBag,
      tone: "text-[#0A66A6] bg-sky-50",
    },
    {
      label: "Unverified Payments",
      count: unverifiedPaymentsCount ?? 0,
      href: "/finance?filter=unverified",
      icon: FileCheck,
      tone: "text-[#F15A24] bg-orange-50",
    },
    {
      label: "Ready Store Pickups",
      count: readyPickupsCount ?? 0,
      href: "/orders?fulfillment=pickup",
      icon: CheckCircle2,
      tone: "text-[#65A30D] bg-lime-50",
    },
    {
      label: "Pending Student KYC",
      count: pendingKycCount ?? 0,
      href: "/library",
      icon: ShieldCheck,
      tone: "text-[#D91B5C] bg-rose-50",
    },
    {
      label: "Overdue Library Loans",
      count: overdueLoansCount ?? 0,
      href: "/library?filter=overdue",
      icon: Clock,
      tone: "text-[#D91B5C] bg-rose-50",
    },
    {
      label: "Low Stock Editions",
      count: lowStockCount,
      href: "/inventory?filter=low",
      icon: AlertTriangle,
      tone: "text-amber-700 bg-amber-50",
    },
    {
      label: "Pending Reviews",
      count: pendingReviewsCount ?? 0,
      href: "/marketing",
      icon: Star,
      tone: "text-amber-600 bg-amber-50",
    },
    {
      label: "Unanswered Tickets",
      count: openTicketsCount ?? 0,
      href: "/support?status=open",
      icon: LifeBuoy,
      tone: "text-[#0095D9] bg-sky-50",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 clay-pill px-3 py-1 text-[11px] font-semibold text-[#65A30D] mb-2">
            <span className="w-2 h-2 rounded-full bg-[#65A30D] animate-pulse" />
            Live Operations Monitor
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Operations Dashboard</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Currency: <span className="font-semibold text-[#141414]">{defaultCurrency}</span> · Timezone:{" "}
            <span className="font-semibold text-[#141414]">{tz}</span> · Updated:{" "}
            <span className="font-medium text-zinc-700">{formatDateLocal(nowIso, tz)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/catalog/new"
            className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            <BookPlus className="w-4 h-4" />
            {(publishedBooksCount ?? 0) === 0 ? "Add your first book" : "Add Book"}
          </Link>
        </div>
      </div>

      {/* Storewide Health & Catalog KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link href="/catalog" className="clay-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Catalog &amp; Stock</span>
            <BookOpen className="w-4 h-4 text-[#0095D9]" />
          </div>
          <div className="text-2xl font-bold text-[#141414]">
            {publishedBooksCount ?? 0} <span className="text-sm font-normal text-zinc-500">published</span>
          </div>
          <div className="text-xs text-zinc-600">
            {draftBooksCount ?? 0} drafts · {totalStockUnits} print units available
          </div>
        </Link>

        <Link href="/customers" className="clay-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Readers &amp; KYC</span>
            <Users className="w-4 h-4 text-[#D91B5C]" />
          </div>
          <div className="text-2xl font-bold text-[#141414]">
            {totalCustomersCount ?? 0} <span className="text-sm font-normal text-zinc-500">accounts</span>
          </div>
          <div className="text-xs text-zinc-600">
            {approvedKycCount ?? 0} approved KYC · {pendingKycCount ?? 0} pending review
          </div>
        </Link>

        <Link href="/library" className="clay-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Library Desk</span>
            <Library className="w-4 h-4 text-[#65A30D]" />
          </div>
          <div className="text-2xl font-bold text-[#141414]">
            {activeLoansCount ?? 0} <span className="text-sm font-normal text-zinc-500">active loans</span>
          </div>
          <div className="text-xs text-zinc-600">
            {availCopiesCount ?? 0} physical copies ready on shelf
          </div>
        </Link>

        <Link href="/media" className="clay-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Cloudflare R2</span>
            <HardDrive className="w-4 h-4 text-[#F15A24]" />
          </div>
          <div className="text-2xl font-bold text-[#141414]">
            {(mediaRows ?? []).length} <span className="text-sm font-normal text-zinc-500">objects</span>
          </div>
          <div className="text-xs text-zinc-600">{totalMediaMb} MB stored across buckets</div>
        </Link>
      </section>

      {/* Actionable Queues (8 live queues) */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
          Actionable Operations Queues
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {queues.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.label}
                href={q.href}
                className="group clay-card p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${q.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-zinc-600 group-hover:text-[#0A66A6]">
                      {q.label}
                    </div>
                    <div className="text-2xl font-bold text-[#141414] mt-0.5">{q.count}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#0A66A6] transition" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Financial Monitoring */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>Gross Collected ({defaultCurrency})</span>
            <TrendingUp className="w-4 h-4 text-[#65A30D]" />
          </div>
          <div className="text-2xl font-bold text-[#141414] mt-2">
            {formatMoney(grossDefault, defaultCurrency)}
          </div>
        </div>
        <div className="clay-card p-5">
          <div className="text-xs font-semibold text-zinc-500">Settled Refunds ({defaultCurrency})</div>
          <div className="text-2xl font-bold text-[#D91B5C] mt-2">
            {formatMoney(refundDefault, defaultCurrency)}
          </div>
        </div>
        <div className="clay-card p-5">
          <div className="text-xs font-semibold text-zinc-500">Net Collections ({defaultCurrency})</div>
          <div className="text-2xl font-bold text-[#0A66A6] mt-2">
            {formatMoney(netDefault, defaultCurrency)}
          </div>
        </div>
        <div className="clay-card p-5">
          <div className="text-xs font-semibold text-zinc-500">Total Order Volume</div>
          <div className="text-2xl font-bold text-[#141414] mt-2">{totalOrdersCount ?? 0}</div>
        </div>
      </section>

      {/* Recent Orders & Live Business Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 clay-surface overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#141414]">Recent Orders</h2>
            <Link href="/orders" className="text-xs font-semibold text-[#0A66A6] hover:underline">
              View all orders
            </Link>
          </div>
          {(!recentOrders || recentOrders.length === 0) ? (
            <div className="p-10 text-center text-sm text-zinc-500">
              No orders yet. Real customer orders will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-sky-50/50 text-zinc-600 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-50/60">
                      <td className="px-5 py-3 font-semibold text-[#0A66A6]">
                        <Link href={`/orders?ref=${o.reference}`} className="hover:underline">
                          {o.reference}
                        </Link>
                      </td>
                      <td className="px-5 py-3 capitalize">{o.status.replace("_", " ")}</td>
                      <td className="px-5 py-3 capitalize">{o.payment_status.replace("_", " ")}</td>
                      <td className="px-5 py-3 font-semibold">{formatMoney(o.total_minor, o.currency)}</td>
                      <td className="px-5 py-3 text-xs text-zinc-500">
                        {formatDateLocal(o.created_at, tz)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-5 clay-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0095D9]" />
              <h2 className="font-serif text-lg font-semibold text-[#141414]">Live Activity Stream</h2>
            </div>
            <span className="text-[11px] font-semibold text-zinc-400">Audit &amp; Events</span>
          </div>
          {(!recentEvents || recentEvents.length === 0) ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              No business events recorded yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {recentEvents.map((ev) => (
                <li key={ev.id} className="clay-card p-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#141414]">{ev.title}</div>
                    <div className="text-zinc-500 mt-0.5">
                      <span className="capitalize">{ev.entity_type}</span>
                      {ev.reference ? ` · ${ev.reference}` : ""}
                    </div>
                  </div>
                  <span className="text-[11px] text-zinc-400 shrink-0">
                    {formatDateLocal(ev.created_at, tz)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
