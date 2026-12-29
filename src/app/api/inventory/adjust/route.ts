import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";

const ALLOWED_MOVEMENT_TYPES = new Set(["restock", "adjustment", "damage"]);

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("inventory.write");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const editionId = String(body?.editionId ?? "");
  const delta = Math.round(Number(body?.delta ?? 0));
  const reason = String(body?.reason ?? "").trim();
  const requestedType = String(body?.movementType ?? "");

  if (!editionId || !Number.isFinite(delta) || delta === 0 || !reason) {
    return NextResponse.json(
      { error: "editionId, non-zero delta, and reason are required" },
      { status: 400 }
    );
  }

  const movementType = ALLOWED_MOVEMENT_TYPES.has(requestedType)
    ? requestedType
    : delta > 0
      ? "restock"
      : "adjustment";

  const admin = createAdminClient();
  const { data: current } = await admin
    .from("stock_levels")
    .select("on_hand, reserved")
    .eq("edition_id", editionId)
    .single();

  if (!current) {
    return NextResponse.json({ error: "Stock record not found" }, { status: 404 });
  }

  const nextOnHand = current.on_hand + delta;
  if (nextOnHand < current.reserved) {
    return NextResponse.json(
      { error: `Cannot reduce on_hand (${nextOnHand}) below reserved (${current.reserved})` },
      { status: 409 }
    );
  }

  const { error: upErr } = await admin
    .from("stock_levels")
    .update({ on_hand: nextOnHand, updated_at: new Date().toISOString() })
    .eq("edition_id", editionId);

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  await admin.from("inventory_movements").insert({
    edition_id: editionId,
    delta,
    movement_type: movementType,
    reason,
    actor_id: session.userId,
  });

  return NextResponse.json({ ok: true, on_hand: nextOnHand });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiStaff("inventory.write");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const editionId = String(body?.editionId ?? "");
  const threshold = Math.round(Number(body?.lowStockThreshold ?? -1));

  if (!editionId || !Number.isFinite(threshold) || threshold < 0) {
    return NextResponse.json(
      { error: "Valid editionId and non-negative lowStockThreshold are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error: upErr } = await admin
    .from("stock_levels")
    .update({ low_stock_threshold: threshold, updated_at: new Date().toISOString() })
    .eq("edition_id", editionId);

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  return NextResponse.json({ ok: true, low_stock_threshold: threshold });
}
