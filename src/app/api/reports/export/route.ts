import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { csvSafeCell } from "@/lib/format";
import { putObjectBuffer } from "@/lib/r2";
import { env } from "@/lib/env";

export async function GET(req: NextRequest) {
  const { error, session } = await requireApiStaff("reports.export");
  if (error || !session) return error!;

  const scope = req.nextUrl.searchParams.get("scope") || "orders";
  const admin = createAdminClient();

  let csv = "";
  if (scope === "orders") {
    const { data } = await admin
      .from("orders")
      .select("reference, status, payment_status, fulfillment_method, currency, total_minor, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    const header = ["Reference", "Status", "Payment Status", "Fulfillment", "Currency", "Total Minor", "Created At"];
    const rows = (data ?? []).map((r) => [
      r.reference,
      r.status,
      r.payment_status,
      r.fulfillment_method,
      r.currency,
      r.total_minor,
      r.created_at,
    ]);
    csv = [header, ...rows].map((row) => row.map(csvSafeCell).join(",")).join("\n");
  } else {
    const { data } = await admin
      .from("inventory_movements")
      .select("edition_id, delta, movement_type, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    const header = ["Edition ID", "Delta", "Type", "Reason", "Created At"];
    const rows = (data ?? []).map((r) => [
      r.edition_id,
      r.delta,
      r.movement_type,
      r.reason,
      r.created_at,
    ]);
    csv = [header, ...rows].map((row) => row.map(csvSafeCell).join(",")).join("\n");
  }

  // Also record export in private R2 + export_jobs
  const exportId = crypto.randomUUID();
  const key = `exports/${session.userId}/${exportId}.csv`;
  const buf = Buffer.from(csv, "utf8");
  await putObjectBuffer({
    bucket: env.r2PrivateBucket,
    key,
    body: buf,
    contentType: "text/csv",
  }).catch(() => {});

  await admin.from("export_jobs").insert({
    requested_by: session.userId,
    scope,
    status: "ready",
    expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gulzar-${scope}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
