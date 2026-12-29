import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { normalizeSearchText } from "@/lib/format";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiStaff("catalog.write");
  if (error) return error;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { data: book, error: dbErr } = await admin
    .from("books")
    .select(`
      *,
      editions (*, stock_levels (*), edition_files (*, media_assets (*))),
      book_categories (category_id),
      book_contributors (author_id, role),
      book_media (*, media_assets (*))
    `)
    .eq("id", id)
    .single();

  if (dbErr || !book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }
  return NextResponse.json({ book });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error, session } = await requireApiStaff("catalog.write");
  if (error || !session) return error!;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const admin = createAdminClient();

  const updateFields: Record<string, unknown> = {};
  if (body?.title !== undefined) updateFields.title = String(body.title).trim();
  if (body?.subtitle !== undefined) updateFields.subtitle = body.subtitle || null;
  if (body?.synopsis !== undefined) updateFields.synopsis = body.synopsis || null;
  if (body?.language !== undefined) updateFields.language = body.language || "en";
  if (body?.publisher_id !== undefined) updateFields.publisher_id = body.publisher_id || null;
  if (body?.publication_year !== undefined) {
    updateFields.publication_year = body.publication_year ? Number(body.publication_year) : null;
  }
  if (body?.page_count !== undefined) {
    updateFields.page_count = body.page_count ? Number(body.page_count) : null;
  }
  if (body?.is_featured !== undefined) updateFields.is_featured = Boolean(body.is_featured);
  if (body?.is_staff_pick !== undefined) updateFields.is_staff_pick = Boolean(body.is_staff_pick);
  if (body?.staff_pick_note !== undefined) updateFields.staff_pick_note = body.staff_pick_note || null;

  if (body?.status) {
    updateFields.status = body.status;
    if (body.status === "published") {
      updateFields.published_at = new Date().toISOString();
    }
  }

  if (body?.title !== undefined || body?.synopsis !== undefined) {
    const { data: existing } = await admin.from("books").select("title, subtitle, synopsis").eq("id", id).single();
    const t = (updateFields.title as string) ?? existing?.title ?? "";
    const sub = (updateFields.subtitle as string) ?? existing?.subtitle ?? "";
    const syn = (updateFields.synopsis as string) ?? existing?.synopsis ?? "";
    updateFields.search_text = normalizeSearchText(`${t} ${sub} ${syn}`);
  }

  const { data: book, error: upErr } = await admin
    .from("books")
    .update(updateFields)
    .eq("id", id)
    .select("*")
    .single();

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 400 });
  }

  if (body?.status) {
    await admin
      .from("editions")
      .update({ status: body.status })
      .eq("book_id", id);
  }

  if (Array.isArray(body?.categoryIds)) {
    await admin.from("book_categories").delete().eq("book_id", id);
    if (body.categoryIds.length > 0) {
      await admin.from("book_categories").insert(
        body.categoryIds.map((cid: string) => ({ book_id: id, category_id: cid }))
      );
    }
  }

  if (Array.isArray(body?.contributors)) {
    await admin.from("book_contributors").delete().eq("book_id", id);
    if (body.contributors.length > 0) {
      await admin.from("book_contributors").insert(
        body.contributors.map((c: { author_id: string; role?: string }, idx: number) => ({
          book_id: id,
          author_id: c.author_id,
          role: c.role || "author",
          sort_order: idx,
        }))
      );
    }
  }

  if (body?.coverAssetId) {
    await admin.from("book_media").delete().eq("book_id", id).eq("media_role", "cover");
    await admin.from("book_media").insert({
      book_id: id,
      asset_id: body.coverAssetId,
      media_role: "cover",
      sort_order: 0,
    });
  }

  if (Array.isArray(body?.editions)) {
    for (const ed of body.editions) {
      if (ed.id) {
        await admin
          .from("editions")
          .update({
            format: ed.format,
            title_suffix: ed.title_suffix || null,
            sku: ed.sku || null,
            isbn: ed.isbn || null,
            price_minor: Math.max(0, Math.round(Number(ed.price_minor ?? 0))),
            compare_at_minor: ed.compare_at_minor ? Math.round(Number(ed.compare_at_minor)) : null,
            currency: ed.currency || "PKR",
            status: body?.status || ed.status || "draft",
          })
          .eq("id", ed.id);
      } else {
        const { data: createdEd } = await admin
          .from("editions")
          .insert({
            book_id: id,
            format: ed.format,
            title_suffix: ed.title_suffix || null,
            sku: ed.sku || null,
            isbn: ed.isbn || null,
            price_minor: Math.max(0, Math.round(Number(ed.price_minor ?? 0))),
            compare_at_minor: ed.compare_at_minor ? Math.round(Number(ed.compare_at_minor)) : null,
            currency: ed.currency || "PKR",
            is_sellable: ed.format !== "lending_copy",
            is_lendable: ed.format === "lending_copy",
            status: body?.status || "draft",
          })
          .select("*")
          .single();

        if (createdEd && (ed.format === "print_hardcover" || ed.format === "print_paperback")) {
          const initialStock = Math.max(0, Math.round(Number(ed.on_hand ?? 0)));
          await admin.from("stock_levels").insert({
            edition_id: createdEd.id,
            on_hand: initialStock,
            reserved: 0,
            low_stock_threshold: 5,
          });
        }
        if (createdEd && ed.ebookAssetId && (ed.format === "ebook_pdf" || ed.format === "ebook_epub")) {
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
  }

  return NextResponse.json({ book });
}
