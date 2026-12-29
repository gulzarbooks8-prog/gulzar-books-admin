import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("library.manage");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const action = String(body?.action ?? "");
  const admin = createAdminClient();

  if (action === "add_copy") {
    const editionId = String(body?.editionId ?? "");
    const barcode = String(body?.barcode ?? "").trim();
    const location = String(body?.location ?? "Main Desk").trim();
    if (!editionId || !barcode) {
      return NextResponse.json({ error: "editionId and barcode are required" }, { status: 400 });
    }
    const { data, error: insErr } = await admin
      .from("library_copies")
      .insert({ edition_id: editionId, barcode, location, status: "available", condition: "good" })
      .select("*")
      .single();
    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 400 });
    return NextResponse.json({ copy: data }, { status: 201 });
  }

  if (action === "checkout") {
    const copyId = String(body?.copyId ?? "");
    const userId = String(body?.userId ?? "");
    const reservationId = body?.reservationId ? String(body.reservationId) : null;
    const { data: loanId, error: rpcErr } = await admin.rpc("checkout_library_copy", {
      p_copy_id: copyId,
      p_user_id: userId,
      p_staff_id: session.userId,
      p_reservation_id: reservationId,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    return NextResponse.json({ loanId });
  }

  if (action === "return") {
    const loanId = String(body?.loanId ?? "");
    const condition = String(body?.condition ?? "good");
    const { error: rpcErr } = await admin.rpc("return_library_copy", {
      p_loan_id: loanId,
      p_staff_id: session.userId,
      p_condition: condition,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (action === "renew") {
    const loanId = String(body?.loanId ?? "");
    const { data: newDue, error: rpcErr } = await admin.rpc("renew_library_loan", {
      p_loan_id: loanId,
      p_actor_id: session.userId,
    });
    if (rpcErr) return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    return NextResponse.json({ newDue });
  }

  return NextResponse.json({ error: "Unsupported library action" }, { status: 400 });
}
