"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Plus, Trash2, Eye, CheckCircle2, AlertCircle, Save, Globe } from "lucide-react";

interface OptionItem {
  id: string;
  name: string;
}

interface EditionDraft {
  id?: string;
  format: "print_hardcover" | "print_paperback" | "ebook_pdf" | "ebook_epub" | "lending_copy";
  title_suffix: string;
  sku: string;
  isbn: string;
  price_dollars: string;
  currency: string;
  on_hand: string;
  ebookAssetId?: string;
  ebookFilename?: string;
}

export function BookEditor({
  authors: initialAuthors,
  publishers: initialPublishers,
  categories,
  defaultCurrency = "PKR",
  initialBook,
}: {
  authors: OptionItem[];
  publishers: OptionItem[];
  categories: OptionItem[];
  defaultCurrency?: string;
  initialBook?: {
    id: string;
    title: string;
    subtitle: string | null;
    synopsis: string | null;
    language: string;
    publisher_id: string | null;
    publication_year: number | null;
    page_count: number | null;
    status: string;
    is_featured: boolean;
    is_staff_pick: boolean;
    staff_pick_note: string | null;
    categoryIds: string[];
    authorId: string;
    coverAssetId?: string;
    coverUrl?: string;
    editions: EditionDraft[];
  };
}) {
  const router = useRouter();
  const isEdit = Boolean(initialBook?.id);

  const [authors, setAuthors] = useState<OptionItem[]>(initialAuthors);
  const publishers = initialPublishers;
  const [newAuthorName, setNewAuthorName] = useState("");
  const [addingAuthor, setAddingAuthor] = useState(false);

  const [title, setTitle] = useState(initialBook?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialBook?.subtitle ?? "");
  const [synopsis, setSynopsis] = useState(initialBook?.synopsis ?? "");
  const [language, setLanguage] = useState(initialBook?.language ?? "en");
  const [publisherId, setPublisherId] = useState(initialBook?.publisher_id ?? "");
  const [publicationYear, setPublicationYear] = useState(
    initialBook?.publication_year ? String(initialBook.publication_year) : ""
  );
  const [pageCount, setPageCount] = useState(
    initialBook?.page_count ? String(initialBook.page_count) : ""
  );
  const [authorId, setAuthorId] = useState(initialBook?.authorId ?? "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialBook?.categoryIds ?? []
  );
  const [isFeatured, setIsFeatured] = useState(initialBook?.is_featured ?? false);
  const [isStaffPick, setIsStaffPick] = useState(initialBook?.is_staff_pick ?? false);
  const [staffPickNote, setStaffPickNote] = useState(initialBook?.staff_pick_note ?? "");

  const [coverAssetId, setCoverAssetId] = useState<string | undefined>(initialBook?.coverAssetId);
  const [coverUrl, setCoverUrl] = useState<string | undefined>(initialBook?.coverUrl);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [editions, setEditions] = useState<EditionDraft[]>(
    initialBook?.editions.length
      ? initialBook.editions
      : [
          {
            format: "print_paperback",
            title_suffix: "",
            sku: "",
            isbn: "",
            price_dollars: "1500",
            currency: defaultCurrency,
            on_hand: "10",
          },
        ]
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  async function uploadFileToR2(
    file: File,
    purpose: "book_cover" | "ebook_full",
    onDone: (assetId: string, publicUrl?: string) => void
  ) {
    setUploadError(null);
    setUploadProgress(`Preparing ${file.name}...`);
    try {
      const initRes = await fetch("/api/uploads/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          mimeType: file.type || (file.name.endsWith(".epub") ? "application/epub+zip" : "application/pdf"),
          sizeBytes: file.size,
          filename: file.name,
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) throw new Error(initJson.error || "Upload init failed");

      setUploadProgress(`Uploading ${file.name} to Cloudflare R2...`);
      const putRes = await fetch(initJson.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!putRes.ok) throw new Error("Direct upload to R2 failed");

      setUploadProgress(`Verifying ${file.name}...`);
      const compRes = await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: initJson.sessionId,
          filename: file.name,
          altText: title || file.name,
        }),
      });
      const compJson = await compRes.json();
      if (!compRes.ok) throw new Error(compJson.error || "Upload verification failed");

      setUploadProgress(null);
      onDone(compJson.asset.id, compJson.publicUrl ?? undefined);
    } catch (err) {
      setUploadProgress(null);
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    }
  }

  async function quickAddAuthor() {
    if (!newAuthorName.trim()) return;
    const res = await fetch("/api/catalog/taxonomies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "author", name: newAuthorName.trim() }),
    });
    const json = await res.json();
    if (res.ok && json.item) {
      setAuthors((prev) => [...prev, { id: json.item.id, name: json.item.name }]);
      setAuthorId(json.item.id);
      setNewAuthorName("");
      setAddingAuthor(false);
    }
  }

  function addEdition() {
    setEditions((prev) => [
      ...prev,
      {
        format: "ebook_pdf",
        title_suffix: "",
        sku: "",
        isbn: "",
        price_dollars: "950",
        currency: defaultCurrency,
        on_hand: "0",
      },
    ]);
  }

  function updateEdition(index: number, patch: Partial<EditionDraft>) {
    setEditions((prev) => prev.map((ed, i) => (i === index ? { ...ed, ...patch } : ed)));
  }

  function removeEdition(index: number) {
    setEditions((prev) => prev.filter((_, i) => i !== index));
  }

  async function saveBook(targetStatus: "draft" | "published" | "archived") {
    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload = {
      title,
      subtitle,
      synopsis,
      language,
      publisher_id: publisherId || null,
      publication_year: publicationYear ? Number(publicationYear) : null,
      page_count: pageCount ? Number(pageCount) : null,
      status: targetStatus,
      is_featured: isFeatured,
      is_staff_pick: isStaffPick,
      staff_pick_note: staffPickNote,
      categoryIds: selectedCategories,
      contributors: authorId ? [{ author_id: authorId, role: "author" }] : [],
      coverAssetId,
      editions: editions.map((ed) => ({
        id: ed.id,
        format: ed.format,
        title_suffix: ed.title_suffix,
        sku: ed.sku,
        isbn: ed.isbn,
        price_minor: Math.round((Number(ed.price_dollars) || 0) * 100),
        currency: ed.currency,
        on_hand: Number(ed.on_hand) || 0,
        ebookAssetId: ed.ebookAssetId,
      })),
    };

    try {
      const url = isEdit ? `/api/catalog/books/${initialBook!.id}` : "/api/catalog/books";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save book");

      setSuccess(
        targetStatus === "published"
          ? "Book published to storefront!"
          : targetStatus === "archived"
            ? "Book archived."
            : "Draft saved."
      );
      if (!isEdit && json.book?.id) {
        router.push(`/catalog/${json.book.id}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="clay-surface p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold">Book Details</h2>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Gardens of Herat"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A66A6]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Optional subtitle"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Synopsis</label>
              <textarea
                rows={4}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Describe the book for readers..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-zinc-700">Author</label>
                  <button
                    type="button"
                    onClick={() => setAddingAuthor(!addingAuthor)}
                    className="text-xs font-semibold text-[#0A66A6] hover:underline"
                  >
                    + Quick Add Author
                  </button>
                </div>
                {addingAuthor ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAuthorName}
                      onChange={(e) => setNewAuthorName(e.target.value)}
                      placeholder="Author name..."
                      className="clay-input flex-1 px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={quickAddAuthor}
                      className="clay-btn-primary px-3 py-2 text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <select
                    value={authorId}
                    onChange={(e) => setAuthorId(e.target.value)}
                    className="clay-input w-full px-3 py-2.5 text-sm"
                  >
                    <option value="">Select author...</option>
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Publisher</label>
                <select
                  value={publisherId}
                  onChange={(e) => setPublisherId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-sm bg-white"
                >
                  <option value="">Select publisher...</option>
                  {publishers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  placeholder="en, fa, ar..."
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Year</label>
                <input
                  type="number"
                  value={publicationYear}
                  onChange={(e) => setPublicationYear(e.target.value)}
                  placeholder="2026"
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Pages</label>
                <input
                  type="number"
                  value={pageCount}
                  onChange={(e) => setPageCount(e.target.value)}
                  placeholder="280"
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Categories</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const selected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategories((prev) =>
                          selected ? prev.filter((c) => c !== cat.id) : [...prev, cat.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                        selected
                          ? "clay-btn-primary border-[#0A66A6]"
                          : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Editions */}
          <div className="clay-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Editions & Inventory</h2>
              <button
                type="button"
                onClick={addEdition}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-medium hover:bg-zinc-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Edition
              </button>
            </div>

            <div className="space-y-4">
              {editions.map((ed, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Edition #{idx + 1}
                    </span>
                    {editions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEdition(idx)}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        aria-label="Remove edition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Format</label>
                      <select
                        value={ed.format}
                        onChange={(e) =>
                          updateEdition(idx, { format: e.target.value as EditionDraft["format"] })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                      >
                        <option value="print_paperback">Paperback</option>
                        <option value="print_hardcover">Hardcover</option>
                        <option value="ebook_pdf">eBook (PDF)</option>
                        <option value="ebook_epub">eBook (EPUB)</option>
                        <option value="lending_copy">Library Lending Copy</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Price ({ed.currency})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={ed.price_dollars}
                        onChange={(e) => updateEdition(idx, { price_dollars: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">ISBN</label>
                      <input
                        type="text"
                        value={ed.isbn}
                        onChange={(e) => updateEdition(idx, { isbn: e.target.value })}
                        placeholder="978-..."
                        className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                      />
                    </div>
                  </div>

                  {(ed.format === "print_paperback" || ed.format === "print_hardcover") && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1">
                          Initial Stock On Hand
                        </label>
                        <input
                          type="number"
                          value={ed.on_hand}
                          onChange={(e) => updateEdition(idx, { on_hand: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1">SKU</label>
                        <input
                          type="text"
                          value={ed.sku}
                          onChange={(e) => updateEdition(idx, { sku: e.target.value })}
                          placeholder="GB-..."
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {(ed.format === "ebook_pdf" || ed.format === "ebook_epub") && (
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Private Full eBook File (R2 Private — never public)
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.epub,application/pdf,application/epub+zip"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            uploadFileToR2(f, "ebook_full", (assetId) =>
                              updateEdition(idx, { ebookAssetId: assetId, ebookFilename: f.name })
                            );
                          }
                        }}
                        className="block w-full text-xs text-zinc-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#0A66A6] file:text-white file:text-xs"
                      />
                      {ed.ebookFilename && (
                        <p className="text-xs text-[#65A30D] mt-1">Attached: {ed.ebookFilename}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar: Cover & Publishing */}
        <div className="space-y-6">
          <div className="clay-surface p-5 space-y-4">
            <h2 className="font-serif text-lg font-semibold">Cover Image (2:3)</h2>
            <div className="aspect-[2/3] w-40 mx-auto rounded-xl border border-dashed border-zinc-300 bg-zinc-50 overflow-hidden flex items-center justify-center">
              {coverUrl ? (
                <img src={coverUrl} alt={title || "Cover preview"} className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-4 text-xs text-zinc-400">
                  <Upload className="w-6 h-6 mx-auto mb-1" />
                  No cover uploaded
                </div>
              )}
            </div>

            <label className="block">
              <span className="sr-only">Upload cover image</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    uploadFileToR2(f, "book_cover", (assetId, publicUrl) => {
                      setCoverAssetId(assetId);
                      if (publicUrl) setCoverUrl(publicUrl);
                    });
                  }
                }}
                className="block w-full text-xs text-zinc-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#0A66A6] file:text-white file:text-xs font-medium cursor-pointer"
              />
            </label>

            {uploadProgress && <p className="text-xs text-[#0A66A6]">{uploadProgress}</p>}
            {uploadError && <p className="text-xs text-rose-600">{uploadError}</p>}
          </div>

          <div className="clay-surface p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold">Merchandising</h2>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-zinc-300"
              />
              Featured on Home
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={isStaffPick}
                onChange={(e) => setIsStaffPick(e.target.checked)}
                className="rounded border-zinc-300"
              />
              Staff Pick
            </label>
            {isStaffPick && (
              <input
                type="text"
                value={staffPickNote}
                onChange={(e) => setStaffPickNote(e.target.value)}
                placeholder="Why Ehsan recommends this..."
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs"
              />
            )}
          </div>

          <div className="clay-surface p-5 space-y-2.5">
            <button
              type="button"
              disabled={saving || !title.trim()}
              onClick={() => saveBook("published")}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl clay-btn-primary text-sm font-medium disabled:opacity-50"
            >
              <Globe className="w-4 h-4" />
              {saving ? "Saving..." : "Publish to Storefront"}
            </button>
            <button
              type="button"
              disabled={saving || !title.trim()}
              onClick={() => saveBook("draft")}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-medium"
            >
              <Save className="w-4 h-4" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-medium text-[#0A66A6] hover:bg-zinc-100"
            >
              <Eye className="w-4 h-4" />
              {showPreview ? "Hide Storefront Preview" : "Preview Storefront Card"}
            </button>
            {isEdit && (
              <button
                type="button"
                disabled={saving}
                onClick={() => saveBook("archived")}
                className="w-full py-2 px-4 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                Archive Book
              </button>
            )}
          </div>

          {showPreview && (
            <div className="bg-[#F3F6FB] border border-zinc-300 rounded-2xl p-4 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                Mobile & Desktop Preview
              </div>
              <div className="flex gap-3">
                <div className="w-16 aspect-[2/3] rounded-lg bg-zinc-200 overflow-hidden shrink-0">
                  {coverUrl && <img src={coverUrl} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <div className="font-serif font-semibold text-sm text-[#141414] truncate">
                    {title || "Book Title"}
                  </div>
                  <div className="text-xs text-zinc-600 truncate">
                    {authors.find((a) => a.id === authorId)?.name || "Author"}
                  </div>
                  <div className="text-sm font-semibold text-[#0A66A6] mt-1">
                    {editions[0]?.currency} {editions[0]?.price_dollars || "0.00"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
