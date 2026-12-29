"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddLibraryCopyForm({
  lendingEditions,
}: {
  lendingEditions: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [editionId, setEditionId] = useState(lendingEditions[0]?.id ?? "");
  const [barcode, setBarcode] = useState("");
  const [location, setLocation] = useState("Main Desk");
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/library/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_copy", editionId, barcode, location }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Failed to add copy");
      return;
    }
    setBarcode("");
    setMsg("Copy registered.");
    router.refresh();
  }

  if (lendingEditions.length === 0) {
    return (
      <p className="text-xs text-zinc-500">
        Create a &ldquo;Library Lending Copy&rdquo; edition on any book first to register physical barcodes.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div className="md:col-span-4">
        <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Lending Edition</label>
        <select
          value={editionId}
          onChange={(e) => setEditionId(e.target.value)}
          className="w-full px-3.5 py-2.5 clay-input text-sm bg-white"
        >
          {lendingEditions.map((ed) => (
            <option key={ed.id} value={ed.id}>
              {ed.label}
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-3">
        <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Barcode / Copy ID *</label>
        <input
          type="text"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
          required
          placeholder="LIB-0001"
          className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
        />
      </div>
      <div className="md:col-span-3">
        <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Shelf / Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full px-3.5 py-2.5 clay-input text-sm"
        />
      </div>
      <div className="md:col-span-2 flex items-center gap-2">
        <button type="submit" className="w-full px-4 py-2.5 clay-btn-primary text-sm font-semibold">
          Register Copy
        </button>
      </div>
      {msg && <p className="md:col-span-12 text-xs text-[#65A30D] font-medium">{msg}</p>}
    </form>
  );
}

export function LoanRowActions({ loanId }: { loanId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function act(action: string, extra?: Record<string, unknown>) {
    setLoading(true);
    await fetch("/api/library/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, loanId, ...extra }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={() => act("renew")}
        className="px-2.5 py-1.5 rounded-xl clay-pill text-xs font-semibold text-zinc-700 hover:text-zinc-900"
      >
        Renew
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => act("return", { condition: "good" })}
        className="px-2.5 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
      >
        Return (Good)
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => act("return", { condition: "damaged" })}
        className="px-2.5 py-1.5 rounded-xl bg-[#F15A24] text-white text-xs font-semibold shadow-xs"
      >
        Damaged
      </button>
    </div>
  );
}

export function ReservationCheckoutButton({
  copyId,
  userId,
  reservationId,
}: {
  copyId: string;
  userId: string;
  reservationId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function checkout() {
    setLoading(true);
    await fetch("/api/library/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "checkout", copyId, userId, reservationId }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={checkout}
      className="px-3 py-1.5 clay-btn-primary text-xs font-semibold"
    >
      Check Out Copy
    </button>
  );
}

export function KycReviewActions({ kycId }: { kycId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function decide(decision: "approved" | "rejected") {
    setLoading(true);
    await fetch("/api/library/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kycId, decision, reason }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={() => decide("approved")}
        className="px-3 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
      >
        Approve KYC
      </button>
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Rejection reason..."
        className="w-32 px-2.5 py-1.5 clay-input text-xs"
      />
      <button
        type="button"
        disabled={loading}
        onClick={() => decide("rejected")}
        className="px-3 py-1.5 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold shadow-xs"
      >
        Reject
      </button>
    </div>
  );
}

export function CardRequestActions({
  requestId,
  paymentStatus,
  status,
}: {
  requestId: string;
  paymentStatus: string;
  status: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function updateReq(payload: Record<string, unknown>) {
    setLoading(true);
    await fetch("/api/library/cards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, ...payload }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {paymentStatus !== "paid" && (
        <button
          type="button"
          disabled={loading}
          onClick={() => updateReq({ paymentStatus: "paid" })}
          className="px-2.5 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
        >
          Mark Paid (Rs. 250)
        </button>
      )}
      {status === "requested" && (
        <button
          type="button"
          disabled={loading}
          onClick={() => updateReq({ status: "printing" })}
          className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
        >
          Start Printing
        </button>
      )}
      {status === "printing" && (
        <button
          type="button"
          disabled={loading}
          onClick={() => updateReq({ status: "ready" })}
          className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
        >
          Mark Ready
        </button>
      )}
      {(status === "ready" || status === "printing") && (
        <button
          type="button"
          disabled={loading}
          onClick={() => updateReq({ status: "delivered", paymentStatus: "paid" })}
          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xs"
        >
          Delivered
        </button>
      )}
    </div>
  );
}
