import Link from "next/link";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney, formatEditionLabel } from "@/lib/format";
import { getPublicMediaUrl } from "@/lib/r2";
import { BookPlus, Search, Edit, BookOpen, CheckCircle2, FileEdit, Boxes } from "lucide-react";

export default async function CatalogListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("books")
    .select(`
      id, title, slug, status, language, updated_at,
      editions (id, format, price_minor, currency, stock_levels (on_hand, reserved)),
      book_contributors (authors (name)),
      book_categories (categories (name)),
      book_media (media_role, media_assets (object_key))
    `)
    .order("updated_at", { ascending: false });

  if (sp.status) query = query.eq("status", sp.status);
  if (sp.q) query = query.ilike("title", `%${sp.q}%`);

  const [{ data: books }, { count: totalCount }, { count: pubCount }, { count: draftCount }] =
    await Promise.all([
      query.limit(100),
      admin.from("books").select("*", { count: "exact", head: true }),
      admin.from("books").select("*", { count: "exact", head: true }).eq("status", "published"),
      admin.from("books").select("*", { count: "exact", head: true }).eq("status", "draft"),
    ]);

  const totalUnits = (books ?? []).reduce((sum, b) => {
    const eds = (b.editions as unknown as Array<{ stock_levels: { on_hand: number; reserved: number } | null }>) ?? [];
    return sum + eds.reduce((s, e) => s + (e.stock_levels ? Math.max(0, e.stock_levels.on_hand - e.stock_levels.reserved) : 0), 0);
  }, 0);

  const statuses = [
    { id: "", label: "All Books" },
    { id: "published", label: "Published" },
    { id: "draft", label: "Drafts" },
    { id: "archived", label: "Archived" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">Catalog Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage books, editions, PKR pricing, covers, and stock.
          </p>
        </div>
        <Link
          href="/catalog/new"
          className="hidden lg:inline-flex clay-btn-primary items-center gap-2 px-5 py-2.5 text-sm font-semibold self-start"
        >
          <BookPlus className="w-4 h-4" />
          Add Book
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-sky-50 text-[#0A66A6] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs text-slate-500 truncate">Total Titles</div>
            <div className="text-lg sm:text-2xl font-bold text-[#141414]">{totalCount ?? 0}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-lime-50 text-[#65A30D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs text-slate-500 truncate">Published</div>
            <div className="text-lg sm:text-2xl font-bold text-[#65A30D]">{pubCount ?? 0}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <FileEdit className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs text-slate-500 truncate">Drafts</div>
            <div className="text-lg sm:text-2xl font-bold text-amber-600">{draftCount ?? 0}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs text-slate-500 truncate">Print Units</div>
            <div className="text-lg sm:text-2xl font-bold text-[#D91B5C]">{totalUnits}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="clay-surface p-3.5 sm:p-4 space-y-2.5">
        <form className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Search book title..."
              className="clay-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <input type="hidden" name="status" value={sp.status ?? ""} />
          <button type="submit" className="clay-btn-primary px-4 py-2 text-xs sm:text-sm font-semibold shrink-0">
            Search
          </button>
        </form>
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {statuses.map((st) => (
            <Link
              key={st.id || "all"}
              href={st.id ? `/catalog?status=${st.id}` : "/catalog"}
              className={`shrink-0 clay-pill px-3.5 py-1.5 text-xs font-semibold ${
                (sp.status ?? "") === st.id ? "bg-sky-50 text-[#0A66A6]" : "text-zinc-600"
              }`}
            >
              {st.label}
            </Link>
          ))}
        </div>
      </div>

      {(!books || books.length === 0) ? (
        <div className="clay-surface p-12 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold">No books in catalog yet</h2>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Add your first book to start building the Gulzar Books catalog.
          </p>
          <Link
            href="/catalog/new"
            className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            <BookPlus className="w-4 h-4" />
            Add your first book
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Stacked Book Cards (Zero horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {books.map((b) => {
              const cover = (b.book_media as unknown as Array<{ media_role: string; media_assets?: { object_key: string } | null }> | null)?.find(
                (m) => m.media_role === "cover"
              );
              const coverUrl = cover?.media_assets?.object_key
                ? getPublicMediaUrl(cover.media_assets.object_key)
                : null;
              const authorName = (b.book_contributors as unknown as Array<{ authors?: { name: string } | null }>)?.[0]?.authors?.name;
              const catName = (b.book_categories as unknown as Array<{ categories?: { name: string } | null }>)?.[0]?.categories?.name;

              return (
                <div
                  key={`m-${b.id}`}
                  className="rounded-2xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                      {coverUrl && <img src={coverUrl} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-serif font-bold text-sm text-[#141414] line-clamp-2">
                          {b.title}
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            b.status === "published"
                              ? "bg-lime-50 text-[#4D7C0F]"
                              : b.status === "draft"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {authorName || "—"} · <span className="uppercase">{b.language}</span>
                        {catName ? ` · ${catName}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    {(b.editions as unknown as Array<{
                      id: string;
                      format: string;
                      price_minor: number;
                      currency: string;
                      stock_levels: { on_hand: number; reserved: number } | null;
                    }>).map((ed) => {
                      const stock = ed.stock_levels
                        ? Math.max(0, ed.stock_levels.on_hand - ed.stock_levels.reserved)
                        : null;
                      return (
                        <span
                          key={ed.id}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-700"
                        >
                          {formatEditionLabel(ed.format)} ·{" "}
                          <strong className="text-[#0A66A6]">{formatMoney(ed.price_minor, ed.currency)}</strong>
                          {stock !== null && ` · ${stock}`}
                        </span>
                      );
                    })}
                  </div>

                  <div className="pt-1 flex justify-end">
                    <Link
                      href={`/catalog/${b.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3.5 py-1.5 text-xs font-bold text-[#0A66A6]"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Edit Book
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block clay-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-sky-50/50 text-xs uppercase text-zinc-600">
                <tr>
                  <th className="px-5 py-3">Book &amp; Author</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Editions, Price &amp; Stock</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {books.map((b) => {
                  const cover = (b.book_media as unknown as Array<{ media_role: string; media_assets?: { object_key: string } | null }> | null)?.find(
                    (m) => m.media_role === "cover"
                  );
                  const coverUrl = cover?.media_assets?.object_key
                    ? getPublicMediaUrl(cover.media_assets.object_key)
                    : null;
                  const authorName = (b.book_contributors as unknown as Array<{ authors?: { name: string } | null }>)?.[0]?.authors?.name;
                  const catName = (b.book_categories as unknown as Array<{ categories?: { name: string } | null }>)?.[0]?.categories?.name;

                  return (
                    <tr key={b.id} className="hover:bg-zinc-50/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 aspect-[2/3] rounded-lg bg-zinc-100 overflow-hidden shrink-0 shadow-2xs">
                            {coverUrl && <img src={coverUrl} alt="" className="w-full h-full object-cover" />}
                          </div>
                          <div>
                            <div className="font-semibold text-[#141414]">{b.title}</div>
                            <div className="text-xs text-zinc-500">
                              {authorName || "—"} · <span className="uppercase">{b.language}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {catName ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-medium">
                            {catName}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            b.status === "published"
                              ? "bg-lime-50 text-[#4D7C0F]"
                              : b.status === "draft"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(b.editions as unknown as Array<{
                            id: string;
                            format: string;
                            price_minor: number;
                            currency: string;
                            stock_levels: { on_hand: number; reserved: number } | null;
                          }>).map((ed) => {
                            const stock = ed.stock_levels
                              ? Math.max(0, ed.stock_levels.on_hand - ed.stock_levels.reserved)
                              : null;
                            return (
                              <span
                                key={ed.id}
                                className="clay-pill px-2.5 py-0.5 text-xs text-zinc-700"
                              >
                                {formatEditionLabel(ed.format)} ·{" "}
                                <strong className="text-[#0A66A6]">{formatMoney(ed.price_minor, ed.currency)}</strong>
                                {stock !== null && ` · ${stock} stock`}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/catalog/${b.id}`}
                          className="clay-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0A66A6] hover:bg-sky-50"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
