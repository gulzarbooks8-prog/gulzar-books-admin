import { connection } from "next/server";
import {
  Banknote,
  CheckCircle2,
  Clock,
  FileText,
  Receipt,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney, formatDateLocal } from "@/lib/format";
import { FinanceActions } from "@/components/FinanceActions";
import { BankAccountsManager, type BankAccountRow } from "@/components/BankAccountsManager";

export default async function AdminFinancePage() {
  await connection();
  const admin = createAdminClient();
  const [{ data: attempts }, { data: refunds }, { data: banks }] = await Promise.all([
    admin
      .from("payment_attempts")
      .select("*, orders (reference, currency, total_minor)")
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("refunds")
      .select("*, orders (reference)")
      .order("created_at", { ascending: false })
      .limit(30),
    admin
      .from("bank_accounts")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
  ]);

  const attemptRows = attempts ?? [];
  const refundRows = refunds ?? [];

  const collectedMinor = attemptRows
    .filter((a) => a.status === "collected")
    .reduce((sum, a) => sum + (a.amount_minor ?? 0), 0);
  const pendingMinor = attemptRows
    .filter((a) => a.status === "created" || a.status === "processing")
    .reduce((sum, a) => sum + (a.amount_minor ?? 0), 0);
  const refundedMinor = refundRows.reduce((sum, r) => sum + (r.amount_minor ?? 0), 0);
  const netMinor = Math.max(0, collectedMinor - refundedMinor);

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Treasury &amp; Ledger
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Finance &amp; Reconciliation
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Verify manual bank transfers, record cash collections, and process audited customer refunds in PKR.
        </p>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Gross Collected</div>
            <div className="text-xl font-bold text-zinc-900">{formatMoney(collectedMinor, "PKR")}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Pending Review</div>
            <div className="text-xl font-bold text-zinc-900">{formatMoney(pendingMinor, "PKR")}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Settled Refunds</div>
            <div className="text-xl font-bold text-[#D91B5C]">{formatMoney(refundedMinor, "PKR")}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Net Collections</div>
            <div className="text-xl font-bold text-[#0A66A6]">{formatMoney(netMinor, "PKR")}</div>
          </div>
        </div>
      </div>

      {/* Bank Accounts Configuration */}
      <BankAccountsManager initialBanks={(banks ?? []) as BankAccountRow[]} />

      {/* Payment Attempts */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#0A66A6]" />
            <h2 className="font-serif text-lg font-semibold text-zinc-900">
              Payment Attempts ({attemptRows.length})
            </h2>
          </div>
        </div>
        {/* Mobile Payment Attempts */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {attemptRows.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No payment attempts recorded yet.
            </div>
          ) : (
            attemptRows.map((p) => {
              const ord = p.orders as unknown as { reference: string; total_minor: number } | null;
              const statusTone =
                p.status === "collected"
                  ? "bg-emerald-50 text-emerald-700"
                  : p.status === "failed" || p.status === "rejected"
                    ? "bg-rose-50 text-rose-700"
                    : "bg-amber-50 text-amber-800";
              return (
                <div key={`mp-${p.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#0A66A6] truncate">
                        {ord?.reference ?? p.order_id}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatDateLocal(p.created_at)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#141414]">
                        {formatMoney(p.amount_minor, p.currency || "PKR")}
                      </div>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${statusTone}`}
                      >
                        {p.status.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-lg bg-white text-slate-700 capitalize font-semibold">
                      {p.method.replace(/_/g, " ")}
                    </span>
                    {p.evidence_asset_id && (
                      <a
                        href={`/api/finance/evidence?assetId=${p.evidence_asset_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-[#0A66A6] text-xs font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Receipt
                      </a>
                    )}
                  </div>
                  <FinanceActions
                    attemptId={p.id}
                    orderId={p.order_id}
                    status={p.status}
                    maxRefundMinor={p.amount_minor}
                  />
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Order</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Receipt</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {attemptRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No payment attempts recorded yet.
                  </td>
                </tr>
              ) : (
                attemptRows.map((p) => {
                  const ord = p.orders as unknown as { reference: string; total_minor: number } | null;
                  const statusTone =
                    p.status === "collected"
                      ? "bg-emerald-50 text-emerald-700"
                      : p.status === "failed" || p.status === "rejected"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-50 text-amber-800";
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#0A66A6]">
                          {ord?.reference ?? p.order_id}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {formatDateLocal(p.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-zinc-700 capitalize text-xs font-medium">
                          {p.method.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-zinc-900">
                        {formatMoney(p.amount_minor, p.currency || "PKR")}
                      </td>
                      <td className="px-4 py-3.5">
                        {p.evidence_asset_id ? (
                          <a
                            href={`/api/finance/evidence?assetId=${p.evidence_asset_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-[#0A66A6] text-xs font-semibold hover:bg-sky-100"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            View Receipt
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-400">No file</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${statusTone}`}
                        >
                          {p.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <FinanceActions
                          attemptId={p.id}
                          orderId={p.order_id}
                          status={p.status}
                          maxRefundMinor={p.amount_minor}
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

      {/* Settled Refunds */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#D91B5C]" />
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Settled Refunds ({refundRows.length})
          </h2>
        </div>
        {/* Mobile Settled Refunds */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {refundRows.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No refunds issued.</div>
          ) : (
            refundRows.map((r) => (
              <div key={`mr-${r.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-[#D91B5C]">{r.reference}</span>
                  <span className="font-bold text-sm text-[#141414]">
                    {formatMoney(r.amount_minor, r.currency || "PKR")}
                  </span>
                </div>
                <div className="text-xs text-[#0A66A6] font-semibold">
                  {(r.orders as unknown as { reference: string } | null)?.reference}
                </div>
                <div className="text-[11px] text-slate-500">{r.reason}</div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Refund Ref</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-5 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {refundRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-zinc-500">
                    No refunds issued.
                  </td>
                </tr>
              ) : (
                refundRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-semibold text-[#D91B5C]">{r.reference}</td>
                    <td className="px-4 py-3 font-medium text-[#0A66A6]">
                      {(r.orders as unknown as { reference: string } | null)?.reference}
                    </td>
                    <td className="px-4 py-3 font-bold text-zinc-900">
                      {formatMoney(r.amount_minor, r.currency || "PKR")}
                    </td>
                    <td className="px-5 py-3 text-zinc-600">{r.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
