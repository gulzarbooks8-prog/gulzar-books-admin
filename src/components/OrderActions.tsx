"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function OrderActions({
  orderId,
  fulfillmentMethod,
  status,
}: {
  orderId: string;
  fulfillmentMethod: string;
  status: string;
}) {
  const router = useRouter();
  const [tracking, setTracking] = useState("");
  const [loading, setLoading] = useState(false);

  async function runAction(action: string, extra?: Record<string, unknown>) {
    setLoading(true);
    await fetch(`/api/orders/${orderId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    setLoading(false);
    router.refresh();
  }

  if (status === "cancelled" || status === "completed") {
    return (
      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-zinc-500">
        Closed
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {fulfillmentMethod === "pickup" ? (
        <>
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("pickup_ready")}
            className="px-2.5 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
          >
            Mark Ready
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("pickup_collect")}
            className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
          >
            Verify Pickup
          </button>
        </>
      ) : fulfillmentMethod !== "digital_only" ? (
        <>
          <input
            type="text"
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            placeholder="Tracking #"
            className="w-24 px-2.5 py-1.5 clay-input text-xs"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("ship", { trackingNumber: tracking })}
            className="px-2.5 py-1.5 clay-btn-primary text-xs font-semibold"
          >
            Ship
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runAction("deliver")}
            className="px-2.5 py-1.5 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs"
          >
            Delivered
          </button>
        </>
      ) : null}
      <button
        type="button"
        disabled={loading}
        onClick={() => runAction("cancel", { reason: "Cancelled by staff" })}
        className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
      >
        Cancel
      </button>
    </div>
  );
}
