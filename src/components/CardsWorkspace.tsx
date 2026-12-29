"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BookOpenCheck,
  CheckCircle2,
  CreditCard,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { formatDateLocal, formatMoney } from "@/lib/format";

export interface AdminCardItem {
  id: string;
  user_id: string;
  card_number: string;
  issued_at: string;
  expires_at: string;
  status: string;
  membership_status: string;
  membership_started_at: string | null;
  membership_expires_at: string | null;
  membership_fee_minor: number;
  member_name: string | null;
  member_father_name: string | null;
  member_email: string | null;
  member_phone: string | null;
  member_city: string | null;
  member_institution: string | null;
  member_avatar_id: string | null;
  kyc_status: string | null;
}

export interface AdminCardRequestItem {
  id: string;
  user_id: string;
  card_id: string;
  request_type: "membership_3m" | "print_card";
  fee_minor: number;
  currency: string;
  fulfillment_method: string;
  delivery_address: string | null;
  contact_phone: string | null;
  payment_status: string;
  status: string;
  created_at: string;
  member_name: string | null;
  member_email: string | null;
  card_number: string | null;
}

export interface AdminCardPlan {
  id: string;
  slug: string;
  name: string;
  duration_months: number;
  duration_days: number;
  price_minor: number;
  currency: string;
  badge: string | null;
  description: string | null;
  is_active: boolean;
}

export function CardsWorkspace({
  cards,
  requests,
  plans: initialPlans,
}: {
  cards: AdminCardItem[];
  requests: AdminCardRequestItem[];
  plans: AdminCardPlan[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"cards" | "requests" | "plans">("cards");
  const [planEdits, setPlanEdits] = useState<Record<string, { name: string; pricePkr: string; duration_days: string; badge: string; is_active: boolean }>>(() => {
    const map: Record<string, { name: string; pricePkr: string; duration_days: string; badge: string; is_active: boolean }> = {};
    for (const p of initialPlans) {
      map[p.id] = {
        name: p.name,
        pricePkr: String(Math.round(p.price_minor / 100)),
        duration_days: String(p.duration_days),
        badge: p.badge ?? "",
        is_active: p.is_active,
      };
    }
    return map;
  });
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewCard, setPreviewCard] = useState<AdminCardItem | null>(null);

  const stats = useMemo(() => {
    const now = new Date();
    const activePasses = cards.filter(
      (c) =>
        c.membership_status === "active" &&
        c.status === "active" &&
        (!c.membership_expires_at || new Date(c.membership_expires_at) > now)
    ).length;
    const expiredPasses = cards.filter(
      (c) => Boolean(c.membership_expires_at && new Date(c.membership_expires_at) <= now)
    ).length;
    const pendingReqs = requests.filter(
      (r) => r.status !== "delivered" && r.status !== "cancelled"
    ).length;
    const revenueMinor = requests
      .filter((r) => r.payment_status === "paid")
      .reduce((sum, r) => sum + (r.fee_minor ?? 0), 0);

    return {
      totalCards: cards.length,
      activePasses,
      expiredPasses,
      pendingReqs,
      revenueMinor,
    };
  }, [cards, requests]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.card_number.toLowerCase().includes(q) ||
        (c.member_name ?? "").toLowerCase().includes(q) ||
        (c.member_email ?? "").toLowerCase().includes(q) ||
        (c.member_city ?? "").toLowerCase().includes(q)
    );
  }, [cards, search]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter(
      (r) =>
        (r.card_number ?? "").toLowerCase().includes(q) ||
        (r.member_name ?? "").toLowerCase().includes(q) ||
        (r.member_email ?? "").toLowerCase().includes(q)
    );
  }, [requests, search]);

  async function cardAction(cardId: string, action: "activate_3m" | "suspend" | "reactivate") {
    setBusyId(cardId);
    setMsg(null);
    const res = await fetch("/api/library/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, action }),
    });
    const json = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: json.error || "Action failed" });
      return;
    }
    setMsg({ ok: true, text: "Library card updated successfully." });
    router.refresh();
  }

  async function requestAction(
    requestId: string,
    patch: { status?: string; paymentStatus?: string }
  ) {
    setBusyId(requestId);
    setMsg(null);
    const res = await fetch("/api/library/cards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, ...patch }),
    });
    const json = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: json.error || "Update failed" });
      return;
    }
    setMsg({ ok: true, text: "Card request updated." });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #admin-print-card,
          #admin-print-card * {
            visibility: visible !important;
          }
          #admin-print-card {
            position: fixed !important;
            inset: 0 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .admin-cr80 {
            width: 85.6mm !important;
            height: 53.98mm !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Membership &amp; Card Printing
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Library Cards Management
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Manage unified Rs. 500 3-Month Free Borrowing Cards (Printed PVC + 3-Month Pass, requires KYC), track expirations, and print CR80 cards.
        </p>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Issued Cards</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.totalCards}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Active 3-Mo Passes</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.activePasses}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <BadgeCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Open Requests</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.pendingReqs}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EC4899] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Card Revenue</div>
            <div className="text-xl font-bold text-zinc-900">
              {formatMoney(stats.revenueMinor, "PKR")}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="clay-surface p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setTab("cards")}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === "cards" ? "clay-btn-primary text-white" : "clay-pill text-zinc-600"
            }`}
          >
            All Cards ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === "requests" ? "clay-btn-primary text-white" : "clay-pill text-zinc-600"
            }`}
          >
            Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("plans")}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === "plans" ? "clay-btn-primary text-white" : "clay-pill text-zinc-600"
            }`}
          >
            Plans ({initialPlans.length})
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search card #, member, email..."
            className="w-full pl-9 pr-3.5 py-2 clay-input text-sm"
          />
        </div>
      </div>

      {msg && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs font-semibold ${
            msg.ok
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-700 border border-rose-200"
          }`}
        >
          {msg.text}
        </div>
      )}

      {tab === "cards" ? (
        <>
          {/* Mobile Stacked Cards (Zero horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {filteredCards.map((c) => {
              const kycOk = c.kyc_status === "approved";
              const isExpired = Boolean(
                c.membership_expires_at && new Date(c.membership_expires_at) <= new Date()
              );
              const passActive =
                c.membership_status === "active" && c.status === "active" && !isExpired;
              return (
                <div
                  key={`m-${c.id}`}
                  className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#141414] truncate">
                        {c.member_name || "Reader"}
                      </div>
                      <div className="text-xs font-mono font-bold text-[#0A66A6]">
                        {c.card_number}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{c.member_email}</div>
                    </div>
                    {kycOk ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        KYC OK
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold">
                        <ShieldAlert className="w-3 h-3" />
                        {c.kyc_status || "No KYC"}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold capitalize ${
                        passActive
                          ? "bg-emerald-50 text-emerald-700"
                          : isExpired
                            ? "bg-rose-100 text-rose-800"
                            : c.membership_status === "pending_payment"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isExpired ? "Expired" : c.membership_status.replace("_", " ")}
                    </span>
                    {c.membership_expires_at && (
                      <span className="text-slate-500">
                        Valid until {formatDateLocal(c.membership_expires_at)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewCard(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-[#141414]"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Card
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id || !kycOk}
                      onClick={() => cardAction(c.id, "activate_3m")}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-bold disabled:opacity-40"
                    >
                      Activate 3M Pass
                    </button>
                    {c.status === "active" && (
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => cardAction(c.id, "suspend")}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block clay-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-5 py-3.5">Member &amp; Card #</th>
                  <th className="px-4 py-3.5">KYC Status</th>
                  <th className="px-4 py-3.5">3-Month Pass (Rs. 500)</th>
                  <th className="px-4 py-3.5">Valid Until</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredCards.map((c) => {
                  const kycOk = c.kyc_status === "approved";
                  const isExpired = Boolean(
                    c.membership_expires_at && new Date(c.membership_expires_at) <= new Date()
                  );
                  const passActive =
                    c.membership_status === "active" && c.status === "active" && !isExpired;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-zinc-900">
                          {c.member_name || "Reader"}
                        </div>
                        <div className="text-xs font-mono text-[#0A66A6] font-semibold">
                          {c.card_number}
                        </div>
                        <div className="text-[11px] text-zinc-400">{c.member_email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        {kycOk ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            {c.kyc_status ? c.kyc_status : "Not Submitted"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            passActive
                              ? "bg-emerald-50 text-emerald-700"
                              : isExpired
                                ? "bg-rose-100 text-rose-800"
                                : c.membership_status === "pending_payment"
                                  ? "bg-amber-50 text-amber-800"
                                  : c.status === "suspended"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-slate-100 text-zinc-600"
                          }`}
                        >
                          {isExpired ? "Expired (Needs Renewal)" : c.membership_status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-600">
                        {c.membership_started_at && c.membership_expires_at ? (
                          <div>
                            <div>Start: {formatDateLocal(c.membership_started_at)}</div>
                            <div className={isExpired ? "text-rose-600 font-semibold" : ""}>
                              End: {formatDateLocal(c.membership_expires_at)}
                            </div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewCard(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl clay-pill text-xs font-semibold text-zinc-700"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Card
                          </button>
                          <button
                            type="button"
                            disabled={busyId === c.id || !kycOk}
                            onClick={() => cardAction(c.id, "activate_3m")}
                            title={
                              kycOk
                                ? "Activate 3-Month Free Borrowing Pass (Rs. 500)"
                                : "KYC must be approved first"
                            }
                            className="px-3 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold disabled:opacity-40"
                          >
                            Activate 3M Pass
                          </button>
                          {c.status === "active" ? (
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => cardAction(c.id, "suspend")}
                              className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                            >
                              Suspend
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </>
      ) : tab === "plans" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {initialPlans.map((p) => {
            const ed = planEdits[p.id];
            if (!ed) return null;
            return (
              <div key={p.id} className="clay-surface p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0A66A6]">
                      {p.duration_months}-Month Plan
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-zinc-900">{p.name}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      ed.is_active ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {ed.is_active ? "Active" : "Disabled"}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-zinc-600 mb-1">Plan Title</label>
                    <input
                      type="text"
                      value={ed.name}
                      onChange={(e) =>
                        setPlanEdits({
                          ...planEdits,
                          [p.id]: { ...ed, name: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 clay-input text-sm bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-zinc-600 mb-1">
                        Price (PKR / Rs.)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={ed.pricePkr}
                        onChange={(e) =>
                          setPlanEdits({
                            ...planEdits,
                            [p.id]: { ...ed, pricePkr: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 clay-input text-sm font-mono font-bold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-zinc-600 mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={ed.duration_days}
                        onChange={(e) =>
                          setPlanEdits({
                            ...planEdits,
                            [p.id]: { ...ed, duration_days: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 clay-input text-sm font-mono bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-600 mb-1">Badge Label</label>
                    <input
                      type="text"
                      value={ed.badge}
                      onChange={(e) =>
                        setPlanEdits({
                          ...planEdits,
                          [p.id]: { ...ed, badge: e.target.value },
                        })
                      }
                      placeholder="Popular / Best Value"
                      className="w-full px-3 py-2 clay-input text-sm bg-white"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 font-semibold text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ed.is_active}
                      onChange={(e) =>
                        setPlanEdits({
                          ...planEdits,
                          [p.id]: { ...ed, is_active: e.target.checked },
                        })
                      }
                      className="rounded accent-[#0A66A6]"
                    />
                    Visible to customers
                  </label>
                </div>

                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={async () => {
                    setBusyId(p.id);
                    setMsg(null);
                    const res = await fetch("/api/library/card-plans", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: p.id,
                        name: ed.name,
                        price_minor: Math.round(Number(ed.pricePkr || 0) * 100),
                        duration_days: Number(ed.duration_days || p.duration_days),
                        badge: ed.badge,
                        is_active: ed.is_active,
                      }),
                    });
                    setBusyId(null);
                    if (res.ok) {
                      setMsg({ ok: true, text: `Saved ${ed.name} (Rs. ${ed.pricePkr}).` });
                      router.refresh();
                    } else {
                      setMsg({ ok: false, text: "Failed to save plan." });
                    }
                  }}
                  className="w-full py-2.5 clay-btn-primary text-xs font-semibold disabled:opacity-50"
                >
                  {busyId === p.id ? "Saving..." : "Save Plan Settings"}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Mobile Stacked Requests (Zero horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {filteredRequests.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
                No card pass or print requests yet.
              </div>
            ) : (
              filteredRequests.map((r) => (
                <div
                  key={`mr-${r.id}`}
                  className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#141414] truncate">
                        {r.member_name || "Reader"}
                      </div>
                      <div className="text-xs font-mono font-bold text-[#0A66A6]">
                        {r.card_number}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#141414]">
                        {formatMoney(r.fee_minor, r.currency || "PKR")}
                      </div>
                      <div
                        className={`text-[10px] font-bold uppercase ${
                          r.payment_status === "paid" ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {r.payment_status}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {r.contact_phone} {r.delivery_address ? `· ${r.delivery_address}` : ""}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    {r.payment_status !== "paid" && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => requestAction(r.id, { paymentStatus: "paid" })}
                        className="px-3 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-bold"
                      >
                        Mark Paid
                      </button>
                    )}
                    {r.status !== "delivered" && r.status !== "cancelled" && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          requestAction(r.id, { status: "delivered", paymentStatus: "paid" })
                        }
                        className="flex-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Requests Table */}
          <div className="hidden md:block clay-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
                <tr>
                  <th className="px-5 py-3.5">Member &amp; Card #</th>
                  <th className="px-4 py-3.5">Request Type</th>
                  <th className="px-4 py-3.5">Fee &amp; Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-zinc-500">
                      No card pass or print requests yet.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-zinc-900">
                          {r.member_name || "Reader"}
                        </div>
                        <div className="text-xs font-mono text-[#0A66A6]">{r.card_number}</div>
                        <div className="text-[11px] text-zinc-400">
                          {r.contact_phone} {r.delivery_address ? `· ${r.delivery_address}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            r.request_type === "membership_3m"
                              ? "bg-lime-50 text-[#4D7C0F]"
                              : "bg-sky-50 text-[#0A66A6]"
                          }`}
                        >
                          {r.request_type === "membership_3m"
                            ? `3-Month Card & Print (${r.fulfillment_method})`
                            : `Library Card (${r.fulfillment_method})`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-zinc-900">
                          {formatMoney(r.fee_minor, r.currency || "PKR")}
                        </div>
                        <span
                          className={`text-[11px] font-semibold capitalize ${
                            r.payment_status === "paid" ? "text-emerald-700" : "text-amber-700"
                          }`}
                        >
                          {r.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-zinc-700 text-xs font-semibold capitalize">
                          {r.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {r.payment_status !== "paid" && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => requestAction(r.id, { paymentStatus: "paid" })}
                              className="px-2.5 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold"
                            >
                              Mark Paid
                            </button>
                          )}
                          {r.request_type === "print_card" && r.status === "requested" && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => requestAction(r.id, { status: "printing" })}
                              className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
                            >
                              Printing
                            </button>
                          )}
                          {r.request_type === "print_card" && r.status === "printing" && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => requestAction(r.id, { status: "ready" })}
                              className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
                            >
                              Ready
                            </button>
                          )}
                          {r.status !== "delivered" && r.status !== "cancelled" && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() =>
                                requestAction(r.id, { status: "delivered", paymentStatus: "paid" })
                              }
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* CR80 Card Print Modal */}
      {previewCard && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-surface bg-white w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-zinc-900">
                CR80 Library Card Preview (85.6 × 54 mm)
              </h3>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div id="admin-print-card" className="flex justify-center py-2">
              <div className="admin-cr80 relative w-full max-w-[390px] aspect-[85.6/53.98] rounded-[16px] overflow-hidden bg-gradient-to-br from-[#071D36] via-[#0A4D82] to-[#0082C8] text-white shadow-xl flex flex-col justify-between">
                <div className="h-2 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
                <div className="px-4 pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-white p-1">
                      <img src="/gulzar-mark.png" alt="Gulzar" className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <div className="font-serif text-sm font-bold">Gulzar Books</div>
                      <div className="text-[7px] tracking-[0.2em] text-sky-200 uppercase">
                        3-MONTH LIBRARY PASS
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[8px] font-bold uppercase">
                    {previewCard.membership_status === "active" ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>

                <div className="px-4 py-1 flex items-center gap-3">
                  {previewCard.member_avatar_id ? (
                    <img
                      src={`/api/library/kyc?assetId=${previewCard.member_avatar_id}`}
                      alt={previewCard.member_name || "Member"}
                      className="w-16 h-20 rounded-xl object-cover border-2 border-white/50 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-20 rounded-xl bg-white/15 border-2 border-white/40 flex items-center justify-center font-bold text-lg shrink-0">
                      {(previewCard.member_name || "G").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-serif text-sm font-bold truncate">
                      {previewCard.member_name || "Reader"}
                    </div>
                    {previewCard.member_father_name && (
                      <div className="text-[10px] text-sky-100/80 truncate">
                        S/O {previewCard.member_father_name}
                      </div>
                    )}
                    <div className="text-[10px] font-mono font-bold text-amber-300">
                      {previewCard.card_number}
                    </div>
                    <div className="text-[9px] text-sky-100/90 truncate">
                      {[previewCard.member_city, previewCard.member_institution]
                        .filter(Boolean)
                        .join(" · ") || "Gulzar Books Library"}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-2.5 pt-1 border-t border-white/15 flex items-center justify-between text-[8.5px] text-sky-100/80">
                  <span>
                    Issued: {formatDateLocal(previewCard.membership_started_at || previewCard.issued_at)}
                  </span>
                  <span>
                    Expires:{" "}
                    {previewCard.membership_expires_at
                      ? formatDateLocal(previewCard.membership_expires_at)
                      : "Pending Activation"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                className="px-4 py-2 clay-pill text-xs font-semibold text-zinc-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 clay-btn-primary text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                Print CR80 Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
