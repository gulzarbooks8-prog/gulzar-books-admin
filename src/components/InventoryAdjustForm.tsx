"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";

export function InventoryAdjustForm({
  editionId,
  onHand,
  reserved,
}: {
  editionId: string;
  onHand: number;
  reserved: number;
}) {
  const router = useRouter();
  const [delta, setDelta] = useState("5");
  const [movementType, setMovementType] = useState<"restock" | "adjustment" | "damage">("restock");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function applyPreset(val: number) {
    setDelta(String(val));
    setMovementType(val > 0 ? "restock" : "adjustment");
    if (!reason) {
      setReason(val > 0 ? "Supplier restock" : "Shelf recount adjustment");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const numDelta = Math.round(Number(delta));
    if (!Number.isFinite(numDelta) || numDelta === 0) {
      setFeedback({ ok: false, text: "Enter a non-zero quantity" });
      return;
    }
    if (onHand + numDelta < reserved) {
      setFeedback({ ok: false, text: `Min delta is -${onHand - reserved}` });
      return;
    }
    setLoading(true);
    const res = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        editionId,
        delta: numDelta,
        movementType,
        reason: reason.trim() || "Manual stock adjustment",
      }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setFeedback({ ok: false, text: json.error || "Update failed" });
      return;
    }
    setReason("");
    setFeedback({ ok: true, text: `Updated (${json.on_hand} on hand)` });
    router.refresh();
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        {[5, 10, 25, -1].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
              Number(delta) === preset
                ? "bg-[#0A66A6] text-white"
                : "bg-slate-100 text-zinc-600 hover:bg-slate-200"
            }`}
          >
            {preset > 0 ? `+${preset}` : preset}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-wrap items-center gap-1.5">
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          className="w-16 px-2.5 py-1.5 clay-input text-xs font-mono font-semibold text-center"
          title="Quantity delta (+ to add, - to deduct)"
        />
        <select
          value={movementType}
          onChange={(e) => setMovementType(e.target.value as typeof movementType)}
          className="px-2 py-1.5 clay-input text-xs bg-white"
        >
          <option value="restock">Restock</option>
          <option value="adjustment">Adjustment</option>
          <option value="damage">Damage</option>
        </select>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (required)..."
          required
          className="w-36 px-2.5 py-1.5 clay-input text-xs"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-1.5 clay-btn-primary text-xs font-semibold disabled:opacity-50"
        >
          {loading ? "..." : "Apply"}
        </button>
      </form>

      {feedback && (
        <div
          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
            feedback.ok ? "text-emerald-700" : "text-rose-600"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <AlertCircle className="w-3 h-3" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
