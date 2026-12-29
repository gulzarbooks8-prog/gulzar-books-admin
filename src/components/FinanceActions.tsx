"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FinanceActions({
  attemptId,
  orderId,
  status,
  maxRefundMinor,
}: {
  attemptId: string;
  orderId: string;
  status: string;
  maxRefundMinor: number;
}) {
  const router = useRouter();
  const [refundReason, setRefundReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function callFinance(payload: Record<string, unknown>) {
    setLoading(true);
    await fetch("/api/finance/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {(status === "created" || status === "processing") && (
        <>
          <button
            type="button"
            disabled={loading}
            onClick={() => callFinance({ action: "approve_payment", attemptId })}
            className="px-3 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
          >
            Confirm Collected
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => callFinance({ action: "reject_payment", attemptId })}
            className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
          >
            Reject
          </button>
        </>
      )}
      {status === "collected" && maxRefundMinor > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            callFinance({
              action: "refund",
              orderId,
              amountMinor: maxRefundMinor,
              reason: refundReason || "Staff refund",
            });
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Refund reason..."
            required
            className="w-32 px-2.5 py-1.5 clay-input text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold shadow-xs"
          >
            Full Refund
          </button>
        </form>
      )}
    </div>
  );
}
