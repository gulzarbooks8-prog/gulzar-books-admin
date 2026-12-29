import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("support.manage");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const ticketId = String(body?.ticketId ?? "");
  const messageBody = String(body?.body ?? "").trim();
  const isInternalNote = Boolean(body?.isInternalNote);
  const nextStatus = body?.status ? String(body.status) : isInternalNote ? undefined : "waiting_customer";

  if (!ticketId || !messageBody) {
    return NextResponse.json({ error: "ticketId and body are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: msgErr } = await admin.from("ticket_messages").insert({
    ticket_id: ticketId,
    sender_id: session.userId,
    is_staff: true,
    is_internal_note: isInternalNote,
    body: messageBody,
  });
  if (msgErr) return NextResponse.json({ error: msgErr.message }, { status: 400 });

  if (nextStatus) {
    await admin.from("tickets").update({ status: nextStatus, assigned_to: session.userId }).eq("id", ticketId);
  }

  if (!isInternalNote) {
    const { data: ticket } = await admin
      .from("tickets")
      .select("reference, subject, profiles!tickets_user_id_fkey (email)")
      .eq("id", ticketId)
      .single();
    const prof = ticket?.profiles as unknown as { email: string | null } | null;
    await sendTransactionalEmail({
      to: prof?.email,
      subject: `Gulzar Books Support — Reply on ${ticket?.reference || "Ticket"}`,
      heading: `New Staff Reply: ${ticket?.subject || "Support Ticket"}`,
      bodyHtml: `<p>${messageBody.replace(/\n/g, "<br/>")}</p>`,
      ctaLabel: "View Support Ticket",
      ctaUrl: "/account/support",
    });
  }

  return NextResponse.json({ ok: true });
}
