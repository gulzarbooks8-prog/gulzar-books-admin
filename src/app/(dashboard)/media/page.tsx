import Link from "next/link";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getPublicMediaUrl } from "@/lib/r2";
import { formatDateLocal } from "@/lib/format";
import { BookOpen, Users, FileText, Layers } from "lucide-react";

const BOOK_PURPOSES = ["book_cover", "book_gallery", "book_sample", "ebook_full", "author_photo", "banner", "post_cover"];
const USER_PURPOSES = ["profile_avatar", "kyc_document", "payment_evidence", "support_attachment"];
const DOC_PURPOSES = ["document", "export"];

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const tab = sp.tab || "all";

  const admin = createAdminClient();
  const { data: allAssets } = await admin
    .from("media_assets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = allAssets ?? [];
  const bookRows = rows.filter((a) => BOOK_PURPOSES.includes(a.purpose));
  const userRows = rows.filter((a) => USER_PURPOSES.includes(a.purpose));
  const docRows = rows.filter((a) => DOC_PURPOSES.includes(a.purpose));

  const visibleRows =
    tab === "books"
      ? bookRows
      : tab === "users"
        ? userRows
        : tab === "docs"
          ? docRows
          : rows;

  const tabs = [
    { id: "all", label: "All Media", count: rows.length, icon: Layers },
    { id: "books", label: "Books & Covers", count: bookRows.length, icon: BookOpen },
    { id: "users", label: "User Avatars & KYC", count: userRows.length, icon: Users },
    { id: "docs", label: "Invoices & Exports", count: docRows.length, icon: FileText },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141414]">Cloudflare R2 Media Library</h1>
        <p className="text-sm text-zinc-600 mt-1">
          Separated media buckets and asset categories across books, user uploads, and financial documents.
        </p>
      </div>

      {/* Claymorphism Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <Link
              key={t.id}
              href={t.id === "all" ? "/media" : `/media?tab=${t.id}`}
              className={`clay-pill inline-flex items-center justify-between sm:justify-start gap-2 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold transition ${
                active ? "bg-sky-50 text-[#0A66A6] ring-1 ring-[#0095D9]/30" : "text-zinc-600 hover:text-[#0A66A6]"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#141414] shrink-0">
                {t.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Mobile 2-Column Visual Media Gallery */}
      <div className="md:hidden grid grid-cols-2 gap-2.5">
        {visibleRows.length === 0 ? (
          <div className="col-span-2 rounded-2xl bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            No media assets in this tab yet.
          </div>
        ) : (
          visibleRows.map((a) => (
            <div
              key={`mm-${a.id}`}
              className="rounded-2xl bg-white p-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] space-y-2"
            >
              <div className="w-full h-28 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
                {a.visibility === "public" && a.mime_type.startsWith("image/") ? (
                  <img
                    src={getPublicMediaUrl(a.object_key)}
                    alt={a.alt_text || a.original_filename}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="px-2 py-1 rounded-lg bg-white text-[10px] font-mono font-bold text-slate-500 uppercase shadow-2xs">
                    {a.visibility}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#141414] truncate">
                  {a.original_filename}
                </div>
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] font-semibold capitalize truncate">
                    {a.purpose.replace(/_/g, " ")}
                  </span>
                  <span className="text-slate-400 shrink-0">
                    {Math.max(1, Math.round(a.size_bytes / 1024))} KB
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Media Table */}
      <div className="hidden md:block clay-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/50 text-xs uppercase text-zinc-600">
              <tr>
                <th className="px-5 py-3">Preview</th>
                <th className="px-5 py-3">File &amp; Key</th>
                <th className="px-5 py-3">Purpose / Bucket</th>
                <th className="px-5 py-3">Visibility</th>
                <th className="px-5 py-3">Size</th>
                <th className="px-5 py-3">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No media assets in this tab yet.
                  </td>
                </tr>
              ) : (
                visibleRows.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50/50">
                    <td className="px-5 py-3">
                      {a.visibility === "public" && a.mime_type.startsWith("image/") ? (
                        <img
                          src={getPublicMediaUrl(a.object_key)}
                          alt={a.alt_text || a.original_filename}
                          className="w-10 h-14 object-cover rounded-lg border border-zinc-200"
                        />
                      ) : (
                        <div className="w-10 h-14 rounded-lg bg-zinc-100 flex items-center justify-center text-[10px] font-mono text-zinc-500">
                          {a.visibility.toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#141414]">{a.original_filename}</div>
                      <div className="text-xs font-mono text-zinc-400 truncate max-w-xs">{a.object_key}</div>
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] font-semibold capitalize">
                        {a.purpose.replace(/_/g, " ")}
                      </span>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">{a.bucket}</div>
                    </td>
                    <td className="px-5 py-3 capitalize text-xs font-medium">{a.visibility}</td>
                    <td className="px-5 py-3 text-xs">{Math.max(1, Math.round(a.size_bytes / 1024))} KB</td>
                    <td className="px-5 py-3 text-xs text-zinc-500">{formatDateLocal(a.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
