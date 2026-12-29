import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { slugify } from "@/lib/format";

export async function GET() {
  const { error } = await requireApiStaff("marketing.manage");
  if (error) return error;

  const admin = createAdminClient();
  const [{ data: promotions }, { data: posts }, { data: events }, { data: reviews }] =
    await Promise.all([
      admin.from("promotions").select("*, coupons (*)").order("created_at", { ascending: false }),
      admin.from("posts").select("*").order("created_at", { ascending: false }),
      admin.from("events").select("*").order("starts_at", { ascending: true }),
      admin.from("reviews").select("*, books (title), profiles (full_name, email)").order("created_at", { ascending: false }).limit(50),
    ]);

  return NextResponse.json({
    promotions: promotions ?? [],
    posts: posts ?? [],
    events: events ?? [],
    reviews: reviews ?? [],
  });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("marketing.manage");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const kind = String(body?.kind ?? "");
  const admin = createAdminClient();

  if (kind === "promotion") {
    const { data: promo, error: pErr } = await admin
      .from("promotions")
      .insert({
        name: String(body?.name ?? "Promotion"),
        description: body?.description || null,
        discount_type: body?.discount_type || "percentage",
        discount_value: Math.max(0, Math.round(Number(body?.discount_value ?? 0))),
        min_spend_minor: Math.max(0, Math.round(Number(body?.min_spend_minor ?? 0))),
        is_active: true,
      })
      .select("*")
      .single();
    if (pErr) return NextResponse.json({ error: pErr.message }, { status: 400 });

    if (body?.couponCode) {
      await admin.from("coupons").insert({
        code: String(body.couponCode).trim().toUpperCase(),
        promotion_id: promo.id,
        max_redemptions: body?.maxRedemptions ? Number(body.maxRedemptions) : null,
        is_active: true,
      });
    }
    return NextResponse.json({ promo }, { status: 201 });
  }

  if (kind === "toggle_promotion") {
    await admin
      .from("promotions")
      .update({ is_active: Boolean(body?.isActive) })
      .eq("id", String(body?.id ?? ""));
    return NextResponse.json({ ok: true });
  }

  if (kind === "post") {
    const title = String(body?.title ?? "").trim();
    const { data, error: dbErr } = await admin
      .from("posts")
      .insert({
        title,
        slug: `${slugify(title)}-${Math.random().toString(36).slice(2, 5)}`,
        excerpt: body?.excerpt || null,
        body: String(body?.body ?? ""),
        status: "published",
        published_at: new Date().toISOString(),
        author_id: session.userId,
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ post: data }, { status: 201 });
  }

  if (kind === "event") {
    const title = String(body?.title ?? "").trim();
    const { data, error: dbErr } = await admin
      .from("events")
      .insert({
        title,
        slug: `${slugify(title)}-${Math.random().toString(36).slice(2, 5)}`,
        description: String(body?.description ?? ""),
        venue: String(body?.venue ?? "Gulzar Books"),
        starts_at: body?.starts_at || new Date().toISOString(),
        status: "published",
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ event: data }, { status: 201 });
  }

  if (kind === "moderate_review") {
    const reviewId = String(body?.reviewId ?? "");
    const status = body?.status === "approved" ? "approved" : "rejected";
    await admin.from("reviews").update({ status }).eq("id", reviewId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported marketing action" }, { status: 400 });
}
