"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  History,
  Layers,
  PackageCheck,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { formatEditionLabel, formatMoney } from "@/lib/format";
import { InventoryAdjustForm } from "@/components/InventoryAdjustForm";

export interface StockRowItem {
  edition_id: string;
  on_hand: number;
  reserved: number;
  low_stock_threshold: number;
  updated_at: string;
  book_id: string | null;
  book_title: string;
  cover_url: string | null;
  format: string;
  sku: string | null;
  isbn: string | null;
  price_minor: number;
  currency: string;
}

export interface MovementRowItem {
  id: string;
  movement_type: string;
  delta: number;
  reason: string | null;
  created_at: string;
  book_title: string;
  format: string;
  sku: string | null;
  actor_name: string | null;
}

type StockFilter = "all" | "healthy" | "low" | "out";

export function InventoryWorkspace({
  stock,
  movements,
}: {
  stock: StockRowItem[];
  movements: MovementRowItem[];
}) {
  const [filter, setFilter] = useState<StockFilter>("all");
  const [search, setSearch] = useState("");

  const stats = useMemo(() => {
    let totalOnHand = 0;
    let totalReserved = 0;
    let lowCount = 0;
    let outCount = 0;

    for (const row of stock) {
      totalOnHand += row.on_hand;
      totalReserved += row.reserved;
      const available = row.on_hand - row.reserved;
      if (available <= 0) outCount++;
      else if (available <= row.low_stock_threshold) lowCount++;
    }

    return {
      totalSkus: stock.length,
      totalOnHand,
      totalReserved,
      alertCount: lowCount + outCount,
      lowCount,
      outCount,
      healthyCount: stock.length - lowCount - outCount,
    };
  }, [stock]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stock.filter((row) => {
      const available = row.on_hand - row.reserved;
      if (filter === "out" && available > 0) return false;
      if (filter === "low" && (available <= 0 || available > row.low_stock_threshold)) return false;
      if (filter === "healthy" && available <= row.low_stock_threshold) return false;

      if (!q) return true;
      return (
        row.book_title.toLowerCase().includes(q) ||
        row.format.toLowerCase().includes(q) ||
        (row.sku ?? "").toLowerCase().includes(q) ||
        (row.isbn ?? "").toLowerCase().includes(q)
      );
    });
  }, [stock, filter, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Warehouse &amp; Stock Control
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Inventory Management
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Monitor on-hand, reserved, and available print stock, and record audited restocks or adjustments.
          </p>
        </div>
        <Link
          href="/catalog/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 clay-btn-primary text-sm font-semibold self-start sm:self-auto"
        >
          <Layers className="w-4 h-4" />
          Add New Edition
        </Link>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            filter === "all" ? "ring-2 ring-[#0A66A6]/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Print SKUs</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.totalSkus}</div>
          </div>
        </button>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Units On Hand</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.totalOnHand}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Reserved in Orders</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.totalReserved}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFilter(filter === "low" ? "all" : "low")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            filter === "low" || filter === "out" ? "ring-2 ring-amber-400/60" : ""
          }`}
        >
          <div
            className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-md shrink-0 ${
              stats.alertCount > 0
                ? "bg-gradient-to-br from-[#F43F5E] to-[#D91B5C]"
                : "bg-gradient-to-br from-emerald-400 to-teal-600"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Low / Out Alerts</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.alertCount}</div>
          </div>
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="clay-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: `All Editions (${stats.totalSkus})` },
            { key: "healthy", label: `Healthy (${stats.healthyCount})` },
            { key: "low", label: `Low Stock (${stats.lowCount})` },
            { key: "out", label: `Out of Stock (${stats.outCount})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key as StockFilter)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? "clay-btn-primary text-white" : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search book, SKU, ISBN..."
            className="w-full pl-9 pr-3.5 py-2 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
          />
        </div>
      </div>

      {/* Mobile Stacked Stock Cards (Zero horizontal scroll) */}
      <div className="md:hidden space-y-3">
        {filteredStock.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            No editions match the selected filter.
          </div>
        ) : (
          filteredStock.map((row) => {
            const available = row.on_hand - row.reserved;
            const isOut = available <= 0;
            const isLow = available > 0 && available <= row.low_stock_threshold;
            return (
              <div
                key={`m-${row.edition_id}`}
                className="rounded-2xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-3"
              >
                <div className="flex items-start gap-3">
                  {row.cover_url ? (
                    <img
                      src={row.cover_url}
                      alt={row.book_title}
                      className="w-11 h-15 rounded-xl object-cover shadow-xs shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="w-11 h-15 rounded-xl bg-sky-50 flex items-center justify-center text-[10px] font-bold text-[#0A66A6] shrink-0">
                      BOOK
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-[#141414] line-clamp-1">
                      {row.book_title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                        {formatEditionLabel(row.format)}
                      </span>
                      <span className="font-bold text-[#0A66A6]">
                        {formatMoney(row.price_minor, row.currency || "PKR")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">On Hand</div>
                    <div className="font-bold text-[#141414]">{row.on_hand}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Reserved</div>
                    <div className="font-bold text-slate-600">{row.reserved}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Available</div>
                    <div
                      className={`font-bold ${
                        isOut ? "text-rose-600" : isLow ? "text-amber-600" : "text-emerald-700"
                      }`}
                    >
                      {available}
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <InventoryAdjustForm
                    editionId={row.edition_id}
                    onHand={row.on_hand}
                    reserved={row.reserved}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Stock Table */}
      <div className="hidden md:block clay-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Book &amp; Edition</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">On Hand</th>
                <th className="px-4 py-3.5">Reserved</th>
                <th className="px-4 py-3.5">Available</th>
                <th className="px-5 py-3.5">Quick Adjust &amp; Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredStock.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No editions match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredStock.map((row) => {
                  const available = row.on_hand - row.reserved;
                  const isOut = available <= 0;
                  const isLow = available > 0 && available <= row.low_stock_threshold;
                  return (
                    <tr key={row.edition_id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {row.cover_url ? (
                            <img
                              src={row.cover_url}
                              alt={row.book_title}
                              className="w-10 h-14 rounded-lg object-cover shadow-xs shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div className="w-10 h-14 rounded-lg bg-gradient-to-br from-sky-100 to-slate-200 flex items-center justify-center text-[10px] font-bold text-[#0A66A6] shrink-0">
                              BOOK
                            </div>
                          )}
                          <div className="min-w-0">
                            {row.book_id ? (
                              <Link
                                href={`/catalog/${row.book_id}`}
                                className="font-semibold text-zinc-900 hover:text-[#0A66A6] transition-colors line-clamp-1"
                              >
                                {row.book_title}
                              </Link>
                            ) : (
                              <div className="font-semibold text-zinc-900">{row.book_title}</div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-zinc-500">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-zinc-700 font-medium">
                                {formatEditionLabel(row.format)}
                              </span>
                              {row.sku && <span className="font-mono text-[11px]">SKU: {row.sku}</span>}
                              {row.isbn && <span className="font-mono text-[11px]">ISBN: {row.isbn}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-semibold text-zinc-800 whitespace-nowrap">
                        {formatMoney(row.price_minor, row.currency || "PKR")}
                      </td>

                      <td className="px-4 py-3.5 font-bold text-zinc-900">{row.on_hand}</td>

                      <td className="px-4 py-3.5 text-zinc-600">{row.reserved}</td>

                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isOut
                                ? "bg-rose-100 text-rose-800"
                                : isLow
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isOut ? (
                              <XCircle className="w-3.5 h-3.5" />
                            ) : isLow ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {available}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            (min {row.low_stock_threshold})
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <InventoryAdjustForm
                          editionId={row.edition_id}
                          onHand={row.on_hand}
                          reserved={row.reserved}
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

      {/* Recent Movement Ledger */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#0A66A6]" />
            <h2 className="font-serif text-lg font-semibold text-zinc-900">
              Recent Movement Ledger
            </h2>
          </div>
          <span className="text-xs text-zinc-500">Last {movements.length} audited entries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Book &amp; Edition</th>
                <th className="px-4 py-3">Movement</th>
                <th className="px-4 py-3">Delta</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Staff / Actor</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-zinc-500">
                    No inventory adjustments recorded yet. Use the Quick Adjust controls above to log restocks or counts.
                  </td>
                </tr>
              ) : (
                movements.map((m) => {
                  const positive = m.delta > 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-medium text-zinc-900">{m.book_title}</div>
                        <div className="text-xs text-zinc-500">
                          {formatEditionLabel(m.format)}
                          {m.sku ? ` · ${m.sku}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            m.movement_type === "restock" || m.movement_type === "return_restock"
                              ? "bg-emerald-50 text-emerald-700"
                              : m.movement_type === "damage"
                                ? "bg-rose-50 text-rose-700"
                                : m.movement_type === "sale"
                                  ? "bg-sky-50 text-[#0A66A6]"
                                  : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {m.movement_type.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-0.5 font-mono font-bold ${
                            positive ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {positive ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {positive ? `+${m.delta}` : m.delta}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-600">{m.reason ?? "—"}</td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{m.actor_name ?? "System"}</td>
                      <td className="px-5 py-3 text-xs text-zinc-500 whitespace-nowrap">
                        {new Date(m.created_at).toLocaleString()}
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
