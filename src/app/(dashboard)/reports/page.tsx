import { connection } from "next/server";
import {
  Banknote,
  BookOpen,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/format";

export default async function AdminReportsPage() {
  await connection();
  const admin = createAdminClient();
  const [{ data: payments }, { data: refunds }, { data: settings }, { data: loans }] =
    await Promise.all([
      admin
        .from("payment_attempts")
        .select("amount_minor, currency, status")
        .in("status", ["collected", "partially_refunded", "refunded"]),
      admin.from("refunds").select("amount_minor, currency").eq("status", "settled"),
      admin.from("store_settings").select("currency").eq("id", 1).single(),
      admin.from("loans").select("status"),
    ]);

  const primaryCurrency = settings?.currency ?? "PKR";
  const currencies = new Set<string>([primaryCurrency]);
  for (const p of payments ?? []) currencies.add(p.currency);

  const summary = Array.from(currencies).map((cur) => {
    const gross = (payments ?? [])
      .filter((p) => p.currency === cur)
      .reduce((s, p) => s + p.amount_minor, 0);
    const ref = (refunds ?? [])
      .filter((r) => r.currency === cur)
      .reduce((s, r) => s + r.amount_minor, 0);
    return { currency: cur, gross, refunds: ref, net: gross - ref };
  });

  const primaryRow = summary.find((s) => s.currency === primaryCurrency) ?? summary[0];
  const activeLoans = (loans ?? []).filter(
    (l) => l.status === "checked_out" || l.status === "overdue"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Business Intelligence
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Reports &amp; Exports
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Cash-flow net collections in {primaryCurrency}, lending circulation metrics, and formula-safe CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/reports/export?scope=orders"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 clay-btn-primary text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export Orders CSV
          </a>
          <a
            href="/api/reports/export?scope=inventory"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 clay-pill text-zinc-800 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export Inventory CSV
          </a>
        </div>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Gross Collected</div>
            <div className="text-xl font-bold text-zinc-900">
              {formatMoney(primaryRow?.gross ?? 0, primaryCurrency)}
            </div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Settled Refunds</div>
            <div className="text-xl font-bold text-[#D91B5C]">
              {formatMoney(primaryRow?.refunds ?? 0, primaryCurrency)}
            </div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Net Collections</div>
            <div className="text-xl font-bold text-[#0A66A6]">
              {formatMoney(primaryRow?.net ?? 0, primaryCurrency)}
            </div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Active Loans</div>
            <div className="text-2xl font-bold text-zinc-900">{activeLoans}</div>
          </div>
        </div>
      </div>

      {/* Collections by Currency */}
      <div className="clay-surface overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-serif text-base sm:text-lg font-semibold text-zinc-900">
            Collections by Currency
          </h2>
          <span className="text-[11px] sm:text-xs text-zinc-500">Base: {primaryCurrency}</span>
        </div>

        {/* Mobile Currency Cards */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {summary.map((row) => (
            <div key={`mr-${row.currency}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#141414]">{row.currency}</span>
                <span className="font-extrabold text-sm text-[#0A66A6]">
                  Net {formatMoney(row.net, row.currency)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1.5 border-t border-slate-200/70">
                <div>
                  <span className="text-[10px] text-slate-400 block">Gross</span>
                  <span className="font-semibold text-[#141414]">{formatMoney(row.gross, row.currency)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Refunds</span>
                  <span className="font-semibold text-[#D91B5C]">{formatMoney(row.refunds, row.currency)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Currency</th>
                <th className="px-4 py-3.5">Gross Collected</th>
                <th className="px-4 py-3.5">Settled Refunds</th>
                <th className="px-5 py-3.5">Net Collections</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {summary.map((row) => (
                <tr key={row.currency} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-bold text-zinc-900">{row.currency}</td>
                  <td className="px-4 py-3.5 font-medium">
                    {formatMoney(row.gross, row.currency)}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[#D91B5C]">
                    {formatMoney(row.refunds, row.currency)}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-[#0A66A6]">
                    {formatMoney(row.net, row.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Library & CSV Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="clay-surface p-6 space-y-2">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Library Circulation Summary
          </h2>
          <p className="text-sm text-zinc-600">
            Currently active loans:{" "}
            <span className="font-bold text-zinc-900">{activeLoans}</span> · Total historical
            loans: <span className="font-bold text-zinc-900">{(loans ?? []).length}</span>
          </p>
        </div>

        <div className="clay-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-zinc-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#65A30D]" />
              Audited CSV Downloads
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              Formula-injection protected spreadsheets ready for Excel &amp; accounting.
            </p>
          </div>
          <a
            href="/api/reports/export?scope=orders"
            className="px-4 py-2 clay-btn-primary text-xs font-semibold shrink-0"
          >
            Download Orders
          </a>
        </div>
      </div>
    </div>
  );
}
