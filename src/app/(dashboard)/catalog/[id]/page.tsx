import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { getPublicMediaUrl } from "@/lib/r2";
import { BookEditor } from "@/components/BookEditor";
import { ArrowLeft } from "lucide-react";

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const [
    { data: book },
    { data: authors },
    { data: publishers },
    { data: categories },
    { data: settings },
  ] = await Promise.all([
    admin
      .from("books")
      .select(`
        *,
        editions (*, stock_levels (*), edition_files (*, media_assets (*))),
        book_categories (category_id),
        book_contributors (author_id, role),
        book_media (*, media_assets (*))
      `)
      .eq("id", id)
      .single(),
    admin.from("authors").select("id, name").order("name"),
    admin.from("publishers").select("id, name").order("name"),
    admin.from("categories").select("id, name").order("sort_order"),
    admin.from("store_settings").select("currency").eq("id", 1).single(),
  ]);

  if (!book) notFound();

  const cover = (book.book_media as unknown as Array<{ media_role: string; asset_id: string; media_assets?: { object_key: string } }> | null)?.find(
    (m) => m.media_role === "cover"
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/catalog" className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-semibold">Edit Book: {book.title}</h1>
          <p className="text-sm text-zinc-600">Status: <span className="capitalize font-medium">{book.status}</span></p>
        </div>
      </div>

      <BookEditor
        authors={authors ?? []}
        publishers={publishers ?? []}
        categories={categories ?? []}
        defaultCurrency={settings?.currency ?? "PKR"}
        initialBook={{
          id: book.id,
          title: book.title,
          subtitle: book.subtitle,
          synopsis: book.synopsis,
          language: book.language,
          publisher_id: book.publisher_id,
          publication_year: book.publication_year,
          page_count: book.page_count,
          status: book.status,
          is_featured: book.is_featured,
          is_staff_pick: book.is_staff_pick,
          staff_pick_note: book.staff_pick_note,
          categoryIds: (book.book_categories as Array<{ category_id: string }>).map((c) => c.category_id),
          authorId: (book.book_contributors as Array<{ author_id: string }>)[0]?.author_id ?? "",
          coverAssetId: cover?.asset_id,
          coverUrl: cover?.media_assets?.object_key
            ? getPublicMediaUrl(cover.media_assets.object_key)
            : undefined,
          editions: (book.editions as Array<{
            id: string;
            format: "print_hardcover" | "print_paperback" | "ebook_pdf" | "ebook_epub" | "lending_copy";
            title_suffix: string | null;
            sku: string | null;
            isbn: string | null;
            price_minor: number;
            currency: string;
            stock_levels: { on_hand: number } | null;
          }>).map((ed) => ({
            id: ed.id,
            format: ed.format,
            title_suffix: ed.title_suffix ?? "",
            sku: ed.sku ?? "",
            isbn: ed.isbn ?? "",
            price_dollars: (ed.price_minor / 100).toFixed(2),
            currency: ed.currency,
            on_hand: String(ed.stock_levels?.on_hand ?? 0),
          })),
        }}
      />
    </div>
  );
}
