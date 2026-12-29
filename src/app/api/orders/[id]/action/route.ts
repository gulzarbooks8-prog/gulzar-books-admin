import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireApiStaff("orders.fulfill");
  if (error || !session) return error!;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const action = String(body?.action ?? "");
  const admin = createAdminClient();

  const { data: order } = await admin.from("orders").select("*").eq("id", id).single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (action === "ship") {
    const carrier = String(body?.carrier ?? "Standard Post");
    const tracking = String(body?.trackingNumber ?? "");
    await admin
      .from("shipments")
      .update({
        carrier,
        tracking_number: tracking,
        status: "shipped",
        shipped_at: new Date().toISOString(),
      })
      .eq("order_id", id);

    await admin.from("business_events").insert({
      entity_type: "order",
      entity_id: id,
      user_id: order.user_id,
      actor_id: session.userId,
      action: "shipment.shipped",
      title: `Order shipped via ${carrier}`,
      new_state: "shipped",
      reference: tracking || order.reference,
      visibility: "customer",
    });
    await sendTransactionalEmail({
      to: order.guest_email,
      subject: `Gulzar Books — Order ${order.reference} Shipped`,
      heading: `Your Order ${order.reference} Has Shipped`,
      bodyHtml: `<p>Your order has been dispatched via <strong>${carrier}</strong>.${tracking ? ` Tracking #: <strong>${tracking}</strong>` : ""}</p>`,
      ctaLabel: "View Order",
      ctaUrl: `/account/orders/${id}`,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "deliver") {
    await admin
      .from("shipments")
      .update({ status: "delivered", delivered_at: new Date().toISOString() })
      .eq("order_id", id);
    await admin.from("orders").update({ status: "completed" }).eq("id", id);
    await admin.from("business_events").insert({
      entity_type: "order",
      entity_id: id,
      user_id: order.user_id,
      actor_id: session.userId,
      action: "shipment.delivered",
      title: "Order delivered",
      new_state: "delivered",
      reference: order.reference,
      visibility: "customer",
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "pickup_ready") {
    await admin
      .from("pickups")
      .update({ status: "ready", ready_at: new Date().toISOString() })
      .eq("order_id", id);
    await admin.from("business_events").insert({
      entity_type: "order",
      entity_id: id,
      user_id: order.user_id,
      actor_id: session.userId,
      action: "pickup.ready",
      title: "Order ready for store pickup",
      new_state: "ready",
      reference: order.reference,
      visibility: "customer",
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "pickup_collect") {
    await admin
      .from("pickups")
      .update({
        status: "collected",
        collected_at: new Date().toISOString(),
        verified_by: session.userId,
      })
      .eq("order_id", id);
    await admin.from("orders").update({ status: "completed" }).eq("id", id);
    await admin.from("business_events").insert({
      entity_type: "order",
      entity_id: id,
      user_id: order.user_id,
      actor_id: session.userId,
      action: "pickup.collected",
      title: "Order collected at store",
      new_state: "collected",
      reference: order.reference,
      visibility: "customer",
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "cancel") {
    if (order.status === "completed" || order.status === "cancelled") {
      return NextResponse.json({ error: "Order cannot be cancelled in current state" }, { status: 409 });
    }
    const { data: holds } = await admin
      .from("stock_holds")
      .select("*")
      .eq("order_id", id)
      .eq("status", "active");

    for (const h of holds ?? []) {
      await admin.from("stock_holds").update({ status: "released" }).eq("id", h.id);
      const { data: sl } = await admin.from("stock_levels").select("reserved").eq("edition_id", h.edition_id).single();
      if (sl) {
        await admin
          .from("stock_levels")
          .update({ reserved: Math.max(0, sl.reserved - h.quantity) })
          .eq("edition_id", h.edition_id);
      }
      await admin.from("inventory_movements").insert({
        edition_id: h.edition_id,
        delta: h.quantity,
        movement_type: "release",
        reason: "Order cancelled",
        reference_id: id,
        actor_id: session.userId,
      });
    }

    await admin.from("orders").update({ status: "cancelled" }).eq("id", id);
    await admin.from("business_events").insert({
      entity_type: "order",
      entity_id: id,
      user_id: order.user_id,
      actor_id: session.userId,
      action: "order.cancelled",
      title: "Order cancelled",
      previous_state: order.status,
      new_state: "cancelled",
      reason: String(body?.reason ?? "Cancelled by staff"),
      reference: order.reference,
      visibility: "customer",
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported order action" }, { status: 400 });
}
