import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { normalizeSearchText, slugify } from "@/lib/format";

export async function GET(req: NextRequest) {
  const { error } = await requireApiStaff("catalog.write");
  if (error) return error;

  const admin = createAdminClient();
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "";

  let query = admin
    .from("books")
    .select(`
      *,
      editions (*, stock_levels (*)),
      book_categories (category_id),
      book_contributors (author_id, role),
      book_media (asset_id, media_role, media_assets (object_key))
    `)
    .order("updated_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (q.trim()) {
    query = query.ilike("search_text", `%${normalizeSearchText(q)}%`);
  }

  const { data, error: dbErr } = await query.limit(100);
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
  return NextResponse.json({ books: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("catalog.write");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  if (!title) {
    return NextResponse.json({ error: "Book title is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const slugBase = slugify(body?.slug || title);
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
  const status = body?.status === "published" ? "published" : "draft";

  const { data: book, error: bookErr } = await admin
    .from("books")
    .insert({
      title,
      subtitle: body?.subtitle || null,
      slug,
      synopsis: body?.synopsis || null,
      language: body?.language || "en",
      publisher_id: body?.publisher_id || null,
      publication_year: body?.publication_year ? Number(body.publication_year) : null,
      page_count: body?.page_count ? Number(body.page_count) : null,
      status,
      is_featured: Boolean(body?.is_featured),
      is_staff_pick: Boolean(body?.is_staff_pick),
      staff_pick_note: body?.staff_pick_note || null,
      published_at: status === "published" ? new Date().toISOString() : null,
      search_text: normalizeSearchText(`${title} ${body?.subtitle ?? ""} ${body?.synopsis ?? ""}`),
      created_by: session.userId,
    })
    .select("*")
    .single();

  if (bookErr) {
    return NextResponse.json({ error: bookErr.message }, { status: 400 });
  }

  if (Array.isArray(body?.categoryIds) && body.categoryIds.length > 0) {
    await admin.from("book_categories").insert(
      body.categoryIds.map((cid: string) => ({ book_id: book.id, category_id: cid }))
    );
  }

  if (Array.isArray(body?.contributors) && body.contributors.length > 0) {
    await admin.from("book_contributors").insert(
      body.contributors.map((c: { author_id: string; role?: string }, idx: number) => ({
        book_id: book.id,
        author_id: c.author_id,
        role: c.role || "author",
        sort_order: idx,
      }))
    );
  }

  if (body?.coverAssetId) {
    await admin.from("book_media").insert({
      book_id: book.id,
      asset_id: body.coverAssetId,
      media_role: "cover",
      sort_order: 0,
    });
  }

  if (Array.isArray(body?.editions)) {
    for (const ed of body.editions) {
      const { data: createdEd, error: edErr } = await admin
        .from("editions")
        .insert({
          book_id: book.id,
          format: ed.format,
          title_suffix: ed.title_suffix || null,
          sku: ed.sku || null,
          isbn: ed.isbn || null,
          price_minor: Math.max(0, Math.round(Number(ed.price_minor ?? 0))),
          compare_at_minor: ed.compare_at_minor ? Math.round(Number(ed.compare_at_minor)) : null,
          currency: ed.currency || "PKR",
          is_sellable: ed.format !== "lending_copy",
          is_lendable: ed.format === "lending_copy",
          status: status === "published" ? "published" : "draft",
        })
        .select("*")
        .single();

      if (edErr) {
        return NextResponse.json({ error: `Edition error: ${edErr.message}` }, { status: 400 });
      }

      if (ed.format === "print_hardcover" || ed.format === "print_paperback") {
        const initialStock = Math.max(0, Math.round(Number(ed.on_hand ?? 0)));
        await admin.from("stock_levels").insert({
          edition_id: createdEd.id,
          on_hand: initialStock,
          reserved: 0,
          low_stock_threshold: Math.max(0, Math.round(Number(ed.low_stock_threshold ?? 5))),
        });
        if (initialStock > 0) {
          await admin.from("inventory_movements").insert({
            edition_id: createdEd.id,
            delta: initialStock,
            movement_type: "initial",
            reason: "Initial catalog stock",
            actor_id: session.userId,
          });
        }
      }

      if (ed.ebookAssetId && (ed.format === "ebook_pdf" || ed.format === "ebook_epub")) {
        await admin.from("edition_files").insert({
          edition_id: createdEd.id,
          asset_id: ed.ebookAssetId,
          file_kind: "full_ebook",
          file_version: 1,
          is_active: true,
        });
      }
    }
  }

  return NextResponse.json({ book }, { status: 201 });
}
