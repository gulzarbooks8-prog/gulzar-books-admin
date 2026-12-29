import { connection } from "next/server";
import {
  CheckCircle2,
  Clock,
  Inbox,
  LifeBuoy,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { formatDateLocal } from "@/lib/format";
import { SupportReplyForm } from "@/components/SupportReplyForm";

export default async function AdminSupportPage() {
  await connection();
  const admin = createAdminClient();
  const { data: tickets } = await admin
    .from("tickets")
    .select("*, profiles!tickets_user_id_fkey (full_name, email), ticket_messages (*)")
    .order("updated_at", { ascending: false })
    .limit(50);

  const list = tickets ?? [];
  const openCount = list.filter((t) => t.status === "open" || t.status === "pending_customer").length;
  const inProgressCount = list.filter((t) => t.status === "in_progress").length;
  const resolvedCount = list.filter((t) => t.status === "resolved" || t.status === "closed").length;

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Customer Care
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Support Desk
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Respond to reader inquiries, collaborate with internal staff notes, and resolve support tickets.
        </p>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Total Tickets</div>
            <div className="text-2xl font-bold text-zinc-900">{list.length}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Open / Waiting</div>
            <div className="text-2xl font-bold text-zinc-900">{openCount}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#D91B5C] text-white flex items-center justify-center shadow-md shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">In Progress</div>
            <div className="text-2xl font-bold text-zinc-900">{inProgressCount}</div>
          </div>
        </div>
        <div className="clay-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500">Resolved</div>
            <div className="text-2xl font-bold text-zinc-900">{resolvedCount}</div>
          </div>
        </div>
      </div>

      {/* Ticket Feed */}
      <div className="space-y-4">
        {list.length === 0 ? (
          <div className="clay-surface p-12 text-center">
            <MessageSquare className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
            <div className="font-medium text-zinc-700">No support tickets yet</div>
            <div className="text-xs text-zinc-500 mt-0.5">
              When customers open a support inquiry from their dashboard, it will appear here for staff reply.
            </div>
          </div>
        ) : (
          list.map((t) => {
            const prof = t.profiles as { full_name: string; email: string } | null;
            const msgs =
              (t.ticket_messages as Array<{
                id: string;
                body: string;
                is_staff: boolean;
                is_internal_note: boolean;
                created_at: string;
              }>) ?? [];
            const statusTone =
              t.status === "resolved" || t.status === "closed"
                ? "bg-emerald-50 text-emerald-700"
                : t.status === "in_progress"
                  ? "bg-sky-50 text-[#0A66A6]"
                  : "bg-amber-50 text-amber-800";
            return (
              <div key={t.id} className="clay-surface p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 text-[#0A66A6] text-xs font-mono font-bold">
                        {t.reference}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {formatDateLocal(t.created_at)}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-zinc-900 mt-1">
                      {t.subject}
                    </h2>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {prof?.full_name || "Customer"} ({prof?.email})
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${statusTone}`}
                  >
                    {t.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="space-y-2.5 border-t border-zinc-100 pt-4">
                  {msgs.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl text-sm ${
                        m.is_internal_note
                          ? "bg-amber-50/90 border border-amber-200"
                          : m.is_staff
                            ? "bg-sky-50/80 border border-sky-200/70"
                            : "bg-slate-50 border border-slate-200/70"
                      }`}
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                        {m.is_internal_note
                          ? "Internal Staff Note"
                          : m.is_staff
                            ? "Staff Reply"
                            : "Customer"}
                      </div>
                      <p className="text-zinc-800 whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>

                <SupportReplyForm ticketId={t.id} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
