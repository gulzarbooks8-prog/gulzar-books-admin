"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send } from "lucide-react";

export function SupportReplyForm({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [loading, setLoading] = useState(false);

  async function send(status?: string) {
    if (!body.trim()) return;
    setLoading(true);
    await fetch("/api/support/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, body, isInternalNote, status }),
    });
    setBody("");
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="space-y-3 pt-2">
      <textarea
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a reply to the reader or an internal staff note..."
        className="w-full px-3.5 py-2.5 clay-input text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs font-medium text-zinc-600 cursor-pointer">
          <input
            type="checkbox"
            checked={isInternalNote}
            onChange={(e) => setIsInternalNote(e.target.checked)}
            className="rounded accent-[#0A66A6]"
          />
          Internal staff note (hidden from customer)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => send()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 clay-btn-primary text-xs font-semibold disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Send Reply
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => send("resolved")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#65A30D] text-white text-xs font-semibold shadow-xs disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Send &amp; Resolve
          </button>
        </div>
      </div>
    </div>
  );
}
