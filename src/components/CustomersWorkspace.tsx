"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { formatDateLocal, formatMoney } from "@/lib/format";

export interface CustomerAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  city: string;
  country: string;
  is_default: boolean;
}

export interface CustomerKyc {
  id: string;
  document_type: string;
  document_number: string;
  front_asset_id: string | null;
  selfie_asset_id: string | null;
  institution_name: string | null;
  requested_loan_days: number;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface CustomerRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  is_verified: boolean;
  father_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  national_id_number: string | null;
  occupation: string | null;
  institution_name: string | null;
  student_id_number: string | null;
  city: string | null;
  address_line: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  bio: string | null;
  preferred_loan_days: number | null;
  avatar_asset_id: string | null;
  created_at: string;
  kyc: CustomerKyc | null;
  addresses: CustomerAddress[];
  order_count: number;
  total_spent_minor: number;
  active_loan_count: number;
}

type CustomerFilter = "all" | "verified" | "kyc_pending" | "kyc_approved" | "kyc_none";

export function CustomersWorkspace({ customers }: { customers: CustomerRecord[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<CustomerFilter>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CustomerRecord | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [kycBusy, setKycBusy] = useState(false);

  const stats = useMemo(() => {
    return {
      total: customers.length,
      verified: customers.filter((c) => c.is_verified).length,
      kycApproved: customers.filter((c) => c.kyc?.status === "approved").length,
      kycPending: customers.filter((c) => c.kyc?.status === "pending").length,
    };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === "verified" && !c.is_verified) return false;
      if (filter === "kyc_pending" && c.kyc?.status !== "pending") return false;
      if (filter === "kyc_approved" && c.kyc?.status !== "approved") return false;
      if (filter === "kyc_none" && c.kyc) return false;

      if (!q) return true;
      return (
        (c.full_name ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        (c.city ?? "").toLowerCase().includes(q) ||
        (c.student_id_number ?? "").toLowerCase().includes(q) ||
        (c.national_id_number ?? "").toLowerCase().includes(q) ||
        (c.kyc?.document_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, filter, search]);

  async function handleKycDecision(kycId: string, decision: "approved" | "rejected") {
    setKycBusy(true);
    const res = await fetch("/api/library/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kycId, decision, reason: rejectReason }),
    });
    setKycBusy(false);
    if (res.ok && selected?.kyc) {
      setSelected({
        ...selected,
        kyc: {
          ...selected.kyc,
          status: decision,
          rejection_reason: decision === "rejected" ? rejectReason || "Documents unclear" : null,
        },
      });
      setRejectReason("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Reader Directory &amp; KYC
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Customers &amp; Member Profiles
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Inspect full reader profiles, academic details, saved addresses, and Student/Home Borrowing KYC documents.
        </p>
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
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Total Readers</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.total}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "verified" ? "all" : "verified")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            filter === "verified" ? "ring-2 ring-[#65A30D]/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Email Verified</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.verified}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "kyc_approved" ? "all" : "kyc_approved")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            filter === "kyc_approved" ? "ring-2 ring-emerald-500/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">KYC Approved</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.kycApproved}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "kyc_pending" ? "all" : "kyc_pending")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            filter === "kyc_pending" ? "ring-2 ring-[#D91B5C]/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">KYC Pending Review</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.kycPending}</div>
          </div>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="clay-surface p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { key: "all", label: `All (${stats.total})` },
            { key: "verified", label: `Verified (${stats.verified})` },
            { key: "kyc_approved", label: `KYC OK (${stats.kycApproved})` },
            { key: "kyc_pending", label: `Pending (${stats.kycPending})` },
            { key: "kyc_none", label: "No KYC" },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key as CustomerFilter)}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? "clay-btn-primary text-white" : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, ID, city..."
            className="w-full pl-9 pr-3.5 py-2 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
          />
        </div>
      </div>

      {/* Mobile Stacked Customer Cards (Zero horizontal scroll) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            No matching readers found.
          </div>
        ) : (
          filtered.map((c) => {
            const initials = (c.full_name || c.email || "R")
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const kycStatus = c.kyc?.status;
            return (
              <div
                key={`mc-${c.id}`}
                className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-3"
              >
                <div className="flex items-center gap-3">
                  {c.avatar_asset_id ? (
                    <img
                      src={`/api/library/kyc?assetId=${c.avatar_asset_id}`}
                      alt={c.full_name || "Reader"}
                      className="w-11 h-11 rounded-full object-cover shadow-xs shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-[#141414] truncate">
                      {c.full_name || "Unnamed Reader"}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{c.email || "—"}</div>
                    {c.phone && (
                      <div className="text-[11px] text-slate-400 font-mono">{c.phone}</div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${
                      c.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {c.is_verified ? "Verified" : "Unverified"}
                  </span>
                  {kycStatus === "approved" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700">
                      KYC Approved ({c.kyc?.requested_loan_days}d)
                    </span>
                  ) : kycStatus === "pending" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800">
                      KYC Pending
                    </span>
                  ) : kycStatus === "rejected" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700">
                      KYC Rejected
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-500">
                      No KYC
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="text-slate-600">
                    <span className="font-bold text-[#141414]">{c.order_count}</span> orders ·{" "}
                    <span className="font-bold text-[#0A66A6]">
                      {formatMoney(c.total_spent_minor, "PKR")}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 clay-btn-primary text-xs font-semibold shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Profile
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Customers Table */}
      <div className="hidden md:block clay-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Reader &amp; Contact</th>
                <th className="px-4 py-3.5">Profile &amp; Location</th>
                <th className="px-4 py-3.5">Email Status</th>
                <th className="px-4 py-3.5">Lending KYC</th>
                <th className="px-4 py-3.5">Orders / Loans</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No matching readers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const initials = (c.full_name || c.email || "R")
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const kycStatus = c.kyc?.status;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {c.avatar_asset_id ? (
                            <img
                              src={`/api/library/kyc?assetId=${c.avatar_asset_id}`}
                              alt={c.full_name || "Reader"}
                              className="w-10 h-10 rounded-full object-cover shadow-xs shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs">
                              {initials}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-zinc-900 truncate">
                              {c.full_name || "Unnamed Reader"}
                            </div>
                            <div className="text-xs text-zinc-500 truncate">{c.email || "—"}</div>
                            {c.phone && (
                              <div className="text-[11px] text-zinc-400 font-mono">{c.phone}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-medium text-zinc-800 capitalize">
                          {(c.occupation || "general_reader").replace(/_/g, " ")}
                          {c.institution_name ? ` · ${c.institution_name}` : ""}
                        </div>
                        <div className="text-zinc-500 mt-0.5">
                          {c.city || "City not set"}
                          {c.national_id_number ? ` · ID: ${c.national_id_number}` : ""}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            c.is_verified
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {c.is_verified ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {c.is_verified ? "Verified" : "Unverified"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {kycStatus === "approved" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Approved ({c.kyc?.requested_loan_days}d)
                          </span>
                        ) : kycStatus === "pending" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800">
                            <Clock className="w-3.5 h-3.5" />
                            Pending Review
                          </span>
                        ) : kycStatus === "rejected" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                            <XCircle className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-zinc-500">
                            Not Submitted
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-semibold text-zinc-800">
                          {c.order_count} orders ({formatMoney(c.total_spent_minor, "PKR")})
                        </div>
                        <div className="text-zinc-500">{c.active_loan_count} active loans</div>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 clay-btn-primary text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Full Profile &amp; KYC
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Customer Profile & KYC Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="clay-surface bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6 my-8">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
              <div className="flex items-center gap-4">
                {selected.avatar_asset_id ? (
                  <img
                    src={`/api/library/kyc?assetId=${selected.avatar_asset_id}`}
                    alt={selected.full_name || "Reader"}
                    className="w-16 h-16 rounded-2xl object-cover shadow-md bg-slate-100"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white text-xl font-bold flex items-center justify-center shadow-md">
                    {(selected.full_name || selected.email || "R").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-2xl font-semibold text-zinc-900">
                      {selected.full_name || "Unnamed Reader"}
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        selected.is_verified
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {selected.is_verified ? "Email Verified" : "Unverified"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {selected.email || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {selected.phone || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> Joined {formatDateLocal(selected.created_at)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Activity Summary Strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-50 p-3.5 flex items-center gap-3">
                <ShoppingBag className="w-5 h-5 text-[#0A66A6]" />
                <div>
                  <div className="text-[11px] text-zinc-500">Orders Placed</div>
                  <div className="text-base font-bold text-zinc-900">{selected.order_count}</div>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 flex items-center gap-3">
                <BadgeCheck className="w-5 h-5 text-[#65A30D]" />
                <div>
                  <div className="text-[11px] text-zinc-500">Total Spent</div>
                  <div className="text-base font-bold text-zinc-900">
                    {formatMoney(selected.total_spent_minor, "PKR")}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5 flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[#F15A24]" />
                <div>
                  <div className="text-[11px] text-zinc-500">Active Loans</div>
                  <div className="text-base font-bold text-zinc-900">{selected.active_loan_count}</div>
                </div>
              </div>
            </div>

            {/* Personal, Academic & Contact Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A66A6] flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  Personal &amp; Academic Profile
                </h3>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-zinc-400">Father&apos;s Name</dt>
                    <dd className="font-semibold text-zinc-800">{selected.father_name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Date of Birth</dt>
                    <dd className="font-semibold text-zinc-800">{selected.date_of_birth || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Gender</dt>
                    <dd className="font-semibold text-zinc-800 capitalize">{selected.gender || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Occupation</dt>
                    <dd className="font-semibold text-zinc-800 capitalize">
                      {(selected.occupation || "general_reader").replace(/_/g, " ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">School / University</dt>
                    <dd className="font-semibold text-zinc-800">{selected.institution_name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Student ID</dt>
                    <dd className="font-semibold text-zinc-800 font-mono">
                      {selected.student_id_number || "—"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-zinc-400">National ID / Tazkira</dt>
                    <dd className="font-semibold text-zinc-800 font-mono">
                      {selected.national_id_number || "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F15A24] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  Residence &amp; Emergency Contact
                </h3>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-zinc-400">City</dt>
                    <dd className="font-semibold text-zinc-800">{selected.city || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Preferred Loan Term</dt>
                    <dd className="font-semibold text-zinc-800">
                      {selected.preferred_loan_days ?? 14} days
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-zinc-400">Home Address</dt>
                    <dd className="font-semibold text-zinc-800">{selected.address_line || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Emergency Contact</dt>
                    <dd className="font-semibold text-zinc-800">
                      {selected.emergency_contact_name || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Emergency Phone</dt>
                    <dd className="font-semibold text-zinc-800 font-mono">
                      {selected.emergency_contact_phone || "—"}
                    </dd>
                  </div>
                  {selected.bio && (
                    <div className="col-span-2">
                      <dt className="text-zinc-400">Reader Bio</dt>
                      <dd className="text-zinc-700">{selected.bio}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Lending KYC Verification Section */}
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <IdCard className="w-4 h-4 text-[#0A66A6]" />
                  Student &amp; Home Borrowing KYC Verification
                </h3>
                {selected.kyc ? (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      selected.kyc.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : selected.kyc.status === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {selected.kyc.status}
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-200 text-zinc-600">
                    Not Submitted
                  </span>
                )}
              </div>

              {!selected.kyc ? (
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <ShieldAlert className="w-4 h-4 text-zinc-400" />
                  This reader has not submitted KYC documents for home book borrowing yet.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-zinc-400">Document Type</div>
                      <div className="font-semibold text-zinc-900 capitalize">
                        {selected.kyc.document_type.replace(/_/g, " ")}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-400">Document Number</div>
                      <div className="font-semibold text-zinc-900 font-mono">
                        {selected.kyc.document_number}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-400">Institution</div>
                      <div className="font-semibold text-zinc-900">
                        {selected.kyc.institution_name || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-400">Loan Term</div>
                      <div className="font-semibold text-zinc-900">
                        {selected.kyc.requested_loan_days} days
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selected.kyc.front_asset_id && (
                      <a
                        href={`/api/library/kyc?assetId=${selected.kyc.front_asset_id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-[#0A66A6] text-xs font-semibold hover:bg-sky-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View ID / Student Card
                      </a>
                    )}
                    {selected.kyc.selfie_asset_id && (
                      <a
                        href={`/api/library/kyc?assetId=${selected.kyc.selfie_asset_id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-[#D91B5C] text-xs font-semibold hover:bg-rose-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Reader Photo
                      </a>
                    )}
                  </div>

                  {selected.kyc.rejection_reason && (
                    <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      Rejection reason: {selected.kyc.rejection_reason}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-sky-200/60">
                    <button
                      type="button"
                      disabled={kycBusy}
                      onClick={() => handleKycDecision(selected.kyc!.id, "approved")}
                      className="px-4 py-2 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs disabled:opacity-60"
                    >
                      Approve Home Borrowing
                    </button>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Rejection reason (if rejecting)..."
                      className="flex-1 min-w-[180px] px-3 py-2 clay-input text-xs bg-white"
                    />
                    <button
                      type="button"
                      disabled={kycBusy}
                      onClick={() => handleKycDecision(selected.kyc!.id, "rejected")}
                      className="px-4 py-2 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold shadow-xs disabled:opacity-60"
                    >
                      Reject KYC
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Saved Shipping Addresses */}
            {selected.addresses.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Saved Shipping Addresses ({selected.addresses.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selected.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-0.5"
                    >
                      <div className="font-semibold text-zinc-900 flex items-center justify-between">
                        <span>{addr.label}</span>
                        {addr.is_default && (
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] text-[10px]">
                            Default
                          </span>
                        )}
                      </div>
                      <div className="text-zinc-700">
                        {addr.recipient_name} · {addr.phone}
                      </div>
                      <div className="text-zinc-500">
                        {addr.line1}, {addr.city}, {addr.country}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
