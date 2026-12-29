import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { normalizeSearchText, slugify } from "@/lib/format";

export async function GET() {
  const { error } = await requireApiStaff();
  if (error) return error;

  const admin = createAdminClient();
  const [
    { data: authors },
    { data: publishers },
    { data: categories },
    { data: collections },
    { data: bookAuthors },
    { data: books },
    { data: bookCategories },
    { data: collectionItems },
  ] = await Promise.all([
    admin.from("authors").select("*").order("name"),
    admin.from("publishers").select("*").order("name"),
    admin.from("categories").select("*").order("sort_order"),
    admin.from("collections").select("*").order("sort_order"),
    admin.from("book_contributors").select("author_id"),
    admin.from("books").select("publisher_id"),
    admin.from("book_categories").select("category_id"),
    admin.from("collection_items").select("collection_id"),
  ]);

  const countBy = (rows: Array<Record<string, string | null>> | null, key: string) => {
    const map = new Map<string, number>();
    for (const row of rows ?? []) {
      const id = row[key];
      if (id) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  };

  const authorCounts = countBy(bookAuthors as Array<Record<string, string | null>> | null, "author_id");
  const publisherCounts = countBy(books as Array<Record<string, string | null>> | null, "publisher_id");
  const categoryCounts = countBy(bookCategories as Array<Record<string, string | null>> | null, "category_id");
  const collectionCounts = countBy(collectionItems as Array<Record<string, string | null>> | null, "collection_id");

  return NextResponse.json({
    authors: (authors ?? []).map((a) => ({ ...a, book_count: authorCounts.get(a.id) ?? 0 })),
    publishers: (publishers ?? []).map((p) => ({ ...p, book_count: publisherCounts.get(p.id) ?? 0 })),
    categories: (categories ?? []).map((c) => ({ ...c, book_count: categoryCounts.get(c.id) ?? 0 })),
    collections: (collections ?? []).map((c) => ({ ...c, book_count: collectionCounts.get(c.id) ?? 0 })),
  });
}

export async function POST(req: NextRequest) {
  const { error } = await requireApiStaff("catalog.write");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const kind = String(body?.kind ?? "");
  const name = String(body?.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const admin = createAdminClient();
  const baseSlug = slugify(body?.slug || name);
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 5)}`;

  if (kind === "author") {
    const { data, error: dbErr } = await admin
      .from("authors")
      .insert({
        name,
        slug: uniqueSlug,
        bio: body?.bio?.trim() || null,
        search_text: normalizeSearchText(name),
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: { ...data, book_count: 0 } }, { status: 201 });
  }

  if (kind === "publisher") {
    const { data, error: dbErr } = await admin
      .from("publishers")
      .insert({
        name,
        slug: uniqueSlug,
        website: body?.website?.trim() || null,
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: { ...data, book_count: 0 } }, { status: 201 });
  }

  if (kind === "category") {
    const { data, error: dbErr } = await admin
      .from("categories")
      .insert({
        name,
        slug: baseSlug,
        description: body?.description?.trim() || null,
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: { ...data, book_count: 0 } }, { status: 201 });
  }

  if (kind === "collection") {
    const { data, error: dbErr } = await admin
      .from("collections")
      .insert({
        title: name,
        slug: baseSlug,
        description: body?.description?.trim() || null,
        is_active: body?.is_active !== false,
      })
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: { ...data, book_count: 0 } }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported taxonomy kind" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireApiStaff("catalog.write");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const kind = String(body?.kind ?? "");
  const name = String(body?.name ?? "").trim();

  if (!id || !kind || !name) {
    return NextResponse.json({ error: "id, kind, and name are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  if (kind === "author") {
    const { data, error: dbErr } = await admin
      .from("authors")
      .update({
        name,
        bio: body?.bio?.trim() || null,
        search_text: normalizeSearchText(name),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: data });
  }

  if (kind === "publisher") {
    const { data, error: dbErr } = await admin
      .from("publishers")
      .update({
        name,
        website: body?.website?.trim() || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: data });
  }

  if (kind === "category") {
    const { data, error: dbErr } = await admin
      .from("categories")
      .update({
        name,
        description: body?.description?.trim() || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: data });
  }

  if (kind === "collection") {
    const { data, error: dbErr } = await admin
      .from("collections")
      .update({
        title: name,
        description: body?.description?.trim() || null,
        is_active: body?.is_active !== false,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });
    return NextResponse.json({ item: data });
  }

  return NextResponse.json({ error: "Unsupported taxonomy kind" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const { error } = await requireApiStaff("catalog.write");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const kind = String(body?.kind ?? "");

  if (!id || !kind) {
    return NextResponse.json({ error: "id and kind are required" }, { status: 400 });
  }

  const tableMap: Record<string, string> = {
    author: "authors",
    publisher: "publishers",
    category: "categories",
    collection: "collections",
  };

  const table = tableMap[kind];
  if (!table) {
    return NextResponse.json({ error: "Unsupported taxonomy kind" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: dbErr } = await admin.from(table).delete().eq("id", id);
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
