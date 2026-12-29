import { connection } from "next/server";
import {
  BookMarked,
  BookmarkCheck,
  Library,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDateLocal, formatMoney } from "@/lib/format";
import {
  AddLibraryCopyForm,
  LoanRowActions,
  ReservationCheckoutButton,
  KycReviewActions,
  CardRequestActions,
} from "@/components/LibraryDeskActions";

export default async function AdminLibraryPage() {
  await connection();
  const admin = createAdminClient();
  const [
    { data: lendingEds },
    { data: copies },
    { data: reservations },
    { data: loans },
    { data: kycRows },
    { data: cardRequests },
  ] = await Promise.all([
    admin.from("editions").select("id, books (title)").eq("is_lendable", true),
    admin.from("library_copies").select("*, editions (books (title))").order("created_at", { ascending: false }),
    admin
      .from("reservations")
      .select("*, profiles (full_name, email), editions (books (title))")
      .in("status", ["queued", "ready_for_pickup"])
      .order("created_at", { ascending: true }),
    admin
      .from("loans")
      .select("*, profiles (full_name, email), library_copies (barcode, editions (books (title)))")
      .in("status", ["checked_out", "overdue"])
      .order("due_at", { ascending: true }),
    admin
      .from("kyc_verifications")
      .select("*, profiles!kyc_verifications_user_id_fkey (full_name, email, phone)")
      .order("submitted_at", { ascending: false })
      .limit(30),
    admin
      .from("library_card_requests")
      .select(
        "*, profiles!library_card_requests_user_id_fkey (full_name, email), library_cards (card_number)"
      )
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const edOptions = (lendingEds ?? []).map((e) => ({
    id: e.id,
    label: (e.books as unknown as { title: string } | null)?.title ?? e.id,
  }));

  const pendingKycCount = (kycRows ?? []).filter((k) => k.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Circulation &amp; Borrowing
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Lending Desk
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Register barcoded copies, verify student &amp; reader KYC, fulfill reservations, and manage active loans.
        </p>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <Library className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Barcoded Copies</div>
            <div className="text-2xl font-bold text-zinc-900">{(copies ?? []).length}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Pending KYC</div>
            <div className="text-2xl font-bold text-zinc-900">{pendingKycCount}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <BookmarkCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Reservations</div>
            <div className="text-2xl font-bold text-zinc-900">{(reservations ?? []).length}</div>
          </div>
        </div>

        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Active Loans</div>
            <div className="text-2xl font-bold text-zinc-900">{(loans ?? []).length}</div>
          </div>
        </div>
      </div>

      <div className="clay-surface p-5 sm:p-6">
        <h2 className="font-serif text-lg font-semibold text-zinc-900 mb-3">
          Register Lending Copy
        </h2>
        <AddLibraryCopyForm lendingEditions={edOptions} />
      </div>

      {/* Student & Reader KYC Verification Queue */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Student &amp; Reader Lending KYC ({(kycRows ?? []).length})
          </h2>
        </div>
        {/* Mobile KYC Cards */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {(kycRows ?? []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No KYC submissions yet.</div>
          ) : (
            (kycRows ?? []).map((k) => {
              const prof = k.profiles as unknown as { full_name: string; email: string } | null;
              const statusTone =
                k.status === "approved"
                  ? "bg-emerald-50 text-emerald-700"
                  : k.status === "rejected"
                    ? "bg-rose-50 text-rose-700"
                    : "bg-amber-50 text-amber-800";
              return (
                <div key={`mk-${k.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#141414] truncate">{prof?.full_name || "Reader"}</div>
                      <div className="text-[11px] text-slate-500 truncate">{prof?.email}</div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${statusTone}`}>{k.status}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {k.document_type.replace("_", " ")} · {k.document_number} · {k.requested_loan_days} days
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {k.front_asset_id && (
                      <a href={`/api/library/kyc?assetId=${k.front_asset_id}`} target="_blank" className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0A66A6] text-xs font-semibold">View ID</a>
                    )}
                    {k.selfie_asset_id && (
                      <a href={`/api/library/kyc?assetId=${k.selfie_asset_id}`} target="_blank" className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#D91B5C] text-xs font-semibold">View Photo</a>
                    )}
                  </div>
                  {k.status === "pending" && <KycReviewActions kycId={k.id} />}
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Applicant</th>
                <th className="px-4 py-3.5">Document &amp; Term</th>
                <th className="px-4 py-3.5">Files</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(kycRows ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-zinc-500">
                    No KYC submissions yet.
                  </td>
                </tr>
              ) : (
                (kycRows ?? []).map((k) => {
                  const prof = k.profiles as unknown as {
                    full_name: string;
                    email: string;
                    phone: string;
                  } | null;
                  const statusTone =
                    k.status === "approved"
                      ? "bg-emerald-50 text-emerald-700"
                      : k.status === "rejected"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-50 text-amber-800";
                  return (
                    <tr key={k.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-zinc-900">
                          {prof?.full_name || "Reader"}
                        </div>
                        <div className="text-xs text-zinc-500">{prof?.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="capitalize font-semibold text-zinc-800">
                          {k.document_type.replace("_", " ")} · {k.document_number}
                        </div>
                        <div className="text-zinc-500">
                          {k.institution_name || "—"} · {k.requested_loan_days} days
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs space-x-2">
                        {k.front_asset_id && (
                          <a
                            href={`/api/library/kyc?assetId=${k.front_asset_id}`}
                            target="_blank"
                            className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0A66A6] font-semibold hover:underline"
                          >
                            View ID
                          </a>
                        )}
                        {k.selfie_asset_id && (
                          <a
                            href={`/api/library/kyc?assetId=${k.selfie_asset_id}`}
                            target="_blank"
                            className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#D91B5C] font-semibold hover:underline"
                          >
                            View Photo
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${statusTone}`}
                        >
                          {k.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {k.status === "pending" ? (
                          <KycReviewActions kycId={k.id} />
                        ) : (
                          <span className="text-xs font-semibold text-zinc-500 capitalize">
                            {k.status === "approved" ? "Verified" : "Closed (Rejected)"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reservations */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Active Reservations &amp; Queue ({(reservations ?? []).length})
          </h2>
        </div>
        {/* Mobile Reservations */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {(reservations ?? []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No active reservations.</div>
          ) : (
            (reservations ?? []).map((r) => (
              <div key={`mr-${r.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#141414] truncate">{(r.profiles as { full_name: string } | null)?.full_name || "Member"}</div>
                    <div className="text-xs text-slate-600 truncate">{(r.editions as { books?: { title: string } | null } | null)?.books?.title}</div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] text-[10px] font-bold capitalize">{r.status.replace(/_/g, " ")}</span>
                </div>
                {r.status === "ready_for_pickup" && r.copy_id ? (
                  <ReservationCheckoutButton copyId={r.copy_id} userId={r.user_id} reservationId={r.id} />
                ) : (
                  <div className="text-xs text-slate-500">Queue #{r.queue_position}</div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(reservations ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-zinc-500">
                    No active reservations.
                  </td>
                </tr>
              ) : (
                (reservations ?? []).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-zinc-900">
                        {(r.profiles as { full_name: string } | null)?.full_name || "Member"}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {(r.profiles as { email: string } | null)?.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {(r.editions as { books?: { title: string } | null } | null)?.books?.title}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold capitalize">
                        {r.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {r.status === "ready_for_pickup" && r.copy_id ? (
                        <ReservationCheckoutButton
                          copyId={r.copy_id}
                          userId={r.user_id}
                          reservationId={r.id}
                        />
                      ) : (
                        <span className="text-xs text-zinc-500">Queue #{r.queue_position}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Loans */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Active Loans ({(loans ?? []).length})
          </h2>
        </div>
        {/* Mobile Active Loans */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {(loans ?? []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No active loans.</div>
          ) : (
            (loans ?? []).map((l) => {
              const cp = l.library_copies as { barcode: string; editions?: { books?: { title: string } | null } | null } | null;
              return (
                <div key={`ml-${l.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
                  <div className="font-semibold text-sm text-[#141414]">{cp?.editions?.books?.title}</div>
                  <div className="text-xs text-slate-500">
                    <span className="font-mono">{cp?.barcode}</span> · {(l.profiles as { full_name: string } | null)?.full_name || "Member"} · Due {formatDateLocal(l.due_at)}
                  </div>
                  <LoanRowActions loanId={l.id} />
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Copy &amp; Book</th>
                <th className="px-4 py-3">Borrower</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(loans ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-zinc-500">
                    No active loans.
                  </td>
                </tr>
              ) : (
                (loans ?? []).map((l) => {
                  const cp = l.library_copies as {
                    barcode: string;
                    editions?: { books?: { title: string } | null } | null;
                  } | null;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-zinc-900">
                          {cp?.editions?.books?.title}
                        </div>
                        <div className="text-xs font-mono text-zinc-500">{cp?.barcode}</div>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {(l.profiles as { full_name: string } | null)?.full_name || "Member"}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {formatDateLocal(l.due_at)}
                      </td>
                      <td className="px-5 py-3">
                        <LoanRowActions loanId={l.id} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printed Library Card Requests (Rs. 250) */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            3-Month Library Card Orders ({(cardRequests ?? []).length})
          </h2>
          <span className="text-xs font-semibold text-[#0A66A6]">Rs. 500 (Printed PVC + 3-Month Pass)</span>
        </div>
        {/* Mobile Card Orders */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {(cardRequests ?? []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No printed library card requests yet.</div>
          ) : (
            (cardRequests ?? []).map((cr) => {
              const prof = cr.profiles as unknown as { full_name: string | null } | null;
              const card = cr.library_cards as unknown as { card_number: string } | null;
              return (
                <div key={`mcr-${cr.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#141414] truncate">{prof?.full_name || "Reader"}</div>
                      <div className="text-xs font-mono text-[#0A66A6]">{card?.card_number ?? "—"}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-[#141414]">{formatMoney(cr.fee_minor, cr.currency || "PKR")}</div>
                      <span className="text-[10px] font-bold uppercase text-amber-700">{cr.payment_status}</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 capitalize">{cr.fulfillment_method} · {cr.contact_phone || "—"}</div>
                  <CardRequestActions requestId={cr.id} paymentStatus={cr.payment_status} status={cr.status} />
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Member &amp; Card #</th>
                <th className="px-4 py-3">Delivery &amp; Contact</th>
                <th className="px-4 py-3">Fee &amp; Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(cardRequests ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-zinc-500">
                    No printed library card requests yet.
                  </td>
                </tr>
              ) : (
                (cardRequests ?? []).map((cr) => {
                  const prof = cr.profiles as unknown as {
                    full_name: string | null;
                    email: string | null;
                  } | null;
                  const card = cr.library_cards as unknown as { card_number: string } | null;
                  return (
                    <tr key={cr.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-zinc-900">
                          {prof?.full_name || "Reader"}
                        </div>
                        <div className="text-xs font-mono text-[#0A66A6]">
                          {card?.card_number ?? "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="capitalize font-medium text-zinc-800">
                          {cr.fulfillment_method} · {cr.contact_phone || "—"}
                        </div>
                        {cr.delivery_address && (
                          <div className="text-zinc-500">{cr.delivery_address}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-bold text-zinc-900">
                          {formatMoney(cr.fee_minor, cr.currency || "PKR")}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            cr.payment_status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {cr.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold capitalize">
                          {cr.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <CardRequestActions
                          requestId={cr.id}
                          paymentStatus={cr.payment_status}
                          status={cr.status}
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

      {/* All Lending Copies */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            All Lending Copies ({(copies ?? []).length})
          </h2>
        </div>
        {/* Mobile Lending Copies */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {(copies ?? []).length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">No physical lending copies registered yet.</div>
          ) : (
            (copies ?? []).map((c) => (
              <div key={`mc-${c.id}`} className="rounded-2xl bg-slate-50/80 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-[#0A66A6]">{c.barcode}</div>
                  <div className="text-xs font-semibold text-[#141414] truncate">{(c.editions as { books?: { title: string } | null } | null)?.books?.title}</div>
                  <div className="text-[11px] text-slate-500">{c.location}</div>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-white text-slate-700 text-[11px] font-semibold capitalize shadow-2xs">
                  {c.status.replace(/_/g, " ")}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Barcode</th>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3">Condition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(copies ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-zinc-500">
                    No physical lending copies registered yet.
                  </td>
                </tr>
              ) : (
                (copies ?? []).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0A66A6]">
                      {c.barcode}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {(c.editions as { books?: { title: string } | null } | null)?.books?.title}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{c.location}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-zinc-700 text-xs font-semibold capitalize">
                        {c.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 capitalize text-xs text-zinc-600">{c.condition}</td>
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
