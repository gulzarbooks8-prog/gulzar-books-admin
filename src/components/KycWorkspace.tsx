"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  IdCard,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { formatDateLocal } from "@/lib/format";

export interface KycSubmissionRow {
  id: string;
  user_id: string;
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
  applicant_name: string | null;
  applicant_email: string | null;
  applicant_phone: string | null;
  applicant_city: string | null;
  applicant_occupation: string | null;
  applicant_student_id: string | null;
  applicant_national_id: string | null;
}

type KycTab = "all" | "pending" | "approved" | "rejected";

export function KycWorkspace({ submissions }: { submissions: KycSubmissionRow[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<KycTab>("all");
  const [search, setSearch] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string } | null>(null);

  const stats = useMemo(
    () => ({
      total: submissions.length,
      pending: submissions.filter((s) => s.status === "pending").length,
      approved: submissions.filter((s) => s.status === "approved").length,
      rejected: submissions.filter((s) => s.status === "rejected").length,
    }),
    [submissions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (tab !== "all" && s.status !== tab) return false;
      if (!q) return true;
      return (
        (s.applicant_name ?? "").toLowerCase().includes(q) ||
        (s.applicant_email ?? "").toLowerCase().includes(q) ||
        (s.document_number ?? "").toLowerCase().includes(q) ||
        (s.institution_name ?? "").toLowerCase().includes(q) ||
        (s.applicant_city ?? "").toLowerCase().includes(q)
      );
    });
  }, [submissions, tab, search]);

  function handleRefresh() {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  }

  async function decide(kycId: string, decision: "approved" | "rejected") {
    setBusyId(kycId);
    await fetch("/api/library/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kycId,
        decision,
        reason: reasons[kycId] ?? "",
      }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Identity &amp; Borrowing Compliance
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Student &amp; Reader KYC Verifications
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Inspect uploaded ID documents and reader photos before activating 3-month borrowing cards.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 px-4 py-2.5 clay-btn-primary text-xs font-semibold self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Submissions
        </button>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            tab === "all" ? "ring-2 ring-[#0A66A6]/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <IdCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Total Submissions</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.total}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            tab === "pending" ? "ring-2 ring-amber-400/60" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Pending Review</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.pending}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("approved")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            tab === "approved" ? "ring-2 ring-[#65A30D]/40" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Approved</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.approved}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("rejected")}
          className={`clay-card p-4 text-left flex items-center gap-3.5 ${
            tab === "rejected" ? "ring-2 ring-rose-400/60" : ""
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Rejected</div>
            <div className="text-2xl font-bold text-zinc-900">{stats.rejected}</div>
          </div>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="clay-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: `All (${stats.total})` },
            { key: "pending", label: `Pending (${stats.pending})` },
            { key: "approved", label: `Approved (${stats.approved})` },
            { key: "rejected", label: `Rejected (${stats.rejected})` },
          ].map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as KycTab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? "clay-btn-primary text-white" : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reader, email, ID #, school..."
            className="w-full pl-9 pr-3.5 py-2 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
          />
        </div>
      </div>

      {/* KYC Cards with Inline Document Previews */}
      {filtered.length === 0 ? (
        <div className="clay-surface p-12 text-center">
          <ShieldCheck className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
          <div className="font-medium text-zinc-700">No KYC submissions in this view</div>
          <div className="text-xs text-zinc-500 mt-0.5">
            When students or readers submit their ID from the storefront profile page, they appear here for review.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((s) => {
            const statusTone =
              s.status === "approved"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : s.status === "rejected"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-amber-50 text-amber-800 border-amber-200";
            const frontUrl = s.front_asset_id
              ? `/api/library/kyc?assetId=${s.front_asset_id}`
              : null;
            const selfieUrl = s.selfie_asset_id
              ? `/api/library/kyc?assetId=${s.selfie_asset_id}`
              : null;

            return (
              <div key={s.id} className="clay-surface p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-serif text-lg font-semibold text-zinc-900">
                      {s.applicant_name || "Reader"}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {s.applicant_email} {s.applicant_phone ? `· ${s.applicant_phone}` : ""}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Submitted {formatDateLocal(s.submitted_at)}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize border ${statusTone}`}
                  >
                    {s.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50/80 p-3.5 text-xs">
                  <div>
                    <div className="text-zinc-400">Document</div>
                    <div className="font-semibold text-zinc-800 capitalize">
                      {s.document_type.replace(/_/g, " ")}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Document #</div>
                    <div className="font-semibold text-zinc-900 font-mono">{s.document_number}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Borrowing Term</div>
                    <div className="font-semibold text-[#0A66A6]">{s.requested_loan_days} days</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">School / University</div>
                    <div className="font-semibold text-zinc-800 flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{s.institution_name || "—"}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-400">City</div>
                    <div className="font-semibold text-zinc-800">{s.applicant_city || "—"}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">National ID</div>
                    <div className="font-semibold text-zinc-800 font-mono">
                      {s.applicant_national_id || "—"}
                    </div>
                  </div>
                </div>

                {/* Inline Document Thumbnails */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {frontUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: `${s.applicant_name || "Reader"} — ID / Student Card`,
                          url: frontUrl,
                        })
                      }
                      className="group relative rounded-2xl overflow-hidden border border-sky-200/80 bg-slate-100 text-left"
                    >
                      <img
                        src={frontUrl}
                        alt="ID Card"
                        className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="px-3 py-1.5 bg-white/95 flex items-center justify-between text-xs font-semibold text-[#0A66A6]">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5" />
                          ID / Student Card
                        </span>
                        <Eye className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 h-40 flex items-center justify-center text-xs text-zinc-400">
                      No ID card uploaded
                    </div>
                  )}

                  {selfieUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: `${s.applicant_name || "Reader"} — Reader Photo`,
                          url: selfieUrl,
                        })
                      }
                      className="group relative rounded-2xl overflow-hidden border border-rose-200/80 bg-slate-100 text-left"
                    >
                      <img
                        src={selfieUrl}
                        alt="Reader Photo"
                        className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="px-3 py-1.5 bg-white/95 flex items-center justify-between text-xs font-semibold text-[#D91B5C]">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          Reader Photo
                        </span>
                        <Eye className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 h-40 flex items-center justify-center text-xs text-zinc-400">
                      No selfie photo uploaded
                    </div>
                  )}
                </div>

                {s.rejection_reason && (
                  <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    Rejection note: {s.rejection_reason}
                  </div>
                )}

                {s.status === "pending" ? (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100">
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => decide(s.id, "approved")}
                      className="px-3.5 py-2 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                    >
                      Approve KYC
                    </button>
                    <input
                      type="text"
                      value={reasons[s.id] ?? ""}
                      onChange={(e) => setReasons({ ...reasons, [s.id]: e.target.value })}
                      placeholder="Rejection reason..."
                      className="flex-1 min-w-[160px] px-3 py-2 clay-input text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => decide(s.id, "rejected")}
                      className="px-3.5 py-2 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        s.status === "approved" ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {s.status === "approved" ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      {s.status === "approved" ? "KYC Verified & Approved" : "KYC Rejected"}
                    </span>
                    {s.reviewed_at && (
                      <span className="text-zinc-400">
                        Reviewed {formatDateLocal(s.reviewed_at)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Size Document Lightbox Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="clay-surface bg-white max-w-3xl w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-zinc-900">
                {previewDoc.title}
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 clay-pill text-xs font-semibold text-[#0A66A6]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Original
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden bg-slate-100 flex items-center justify-center max-h-[75vh]">
              <img
                src={previewDoc.url}
                alt={previewDoc.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
