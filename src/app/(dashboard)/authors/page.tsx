"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  Check,
  FolderKanban,
  Globe,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";

type TaxKind = "author" | "publisher" | "category" | "collection";
type FilterTab = "all" | TaxKind;

interface TaxItem {
  id: string;
  name?: string;
  title?: string;
  slug: string;
  bio?: string | null;
  description?: string | null;
  website?: string | null;
  is_active?: boolean;
  book_count?: number;
}

const KIND_META: Record<
  TaxKind,
  {
    label: string;
    plural: string;
    badge: string;
    iconBg: string;
    accent: string;
    Icon: typeof Users;
  }
> = {
  author: {
    label: "Author",
    plural: "Authors",
    badge: "bg-sky-50 text-[#0A66A6] border-sky-200/80",
    iconBg: "from-[#0095D9] to-[#0A66A6]",
    accent: "text-[#0A66A6]",
    Icon: Users,
  },
  publisher: {
    label: "Publisher",
    plural: "Publishers",
    badge: "bg-rose-50 text-[#D91B5C] border-rose-200/80",
    iconBg: "from-[#EC4899] to-[#D91B5C]",
    accent: "text-[#D91B5C]",
    Icon: Building2,
  },
  category: {
    label: "Category",
    plural: "Categories",
    badge: "bg-lime-50 text-[#4D7C0F] border-lime-200/80",
    iconBg: "from-[#84CC16] to-[#65A30D]",
    accent: "text-[#65A30D]",
    Icon: FolderKanban,
  },
  collection: {
    label: "Collection",
    plural: "Collections",
    badge: "bg-orange-50 text-[#EA580C] border-orange-200/80",
    iconBg: "from-[#FB923C] to-[#F15A24]",
    accent: "text-[#F15A24]",
    Icon: Layers,
  },
};

export default function AuthorsAndTaxonomiesPage() {
  const [authors, setAuthors] = useState<TaxItem[]>([]);
  const [publishers, setPublishers] = useState<TaxItem[]>([]);
  const [categories, setCategories] = useState<TaxItem[]>([]);
  const [collections, setCollections] = useState<TaxItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");

  // Create form state
  const [kind, setKind] = useState<TaxKind>("author");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Edit modal state
  const [editing, setEditing] = useState<{
    kind: TaxKind;
    item: TaxItem;
    name: string;
    notes: string;
    website: string;
    isActive: boolean;
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const res = await fetch("/api/catalog/taxonomies");
      if (res.ok) {
        const json = await res.json();
        setAuthors(json.authors ?? []);
        setPublishers(json.publishers ?? []);
        setCategories(json.categories ?? []);
        setCollections(json.collections ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setMsg(null);
    setSubmitting(true);
    const res = await fetch("/api/catalog/taxonomies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name: name.trim(),
        bio: notes.trim(),
        description: notes.trim(),
        website: website.trim(),
        is_active: isActive,
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Failed to add item" });
      return;
    }
    setName("");
    setNotes("");
    setWebsite("");
    setIsActive(true);
    setMsg({
      type: "ok",
      text: `Added ${KIND_META[kind].label}: ${json.item?.name || json.item?.title}`,
    });
    loadAll();
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSavingEdit(true);
    const res = await fetch("/api/catalog/taxonomies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing.item.id,
        kind: editing.kind,
        name: editing.name.trim(),
        bio: editing.notes.trim(),
        description: editing.notes.trim(),
        website: editing.website.trim(),
        is_active: editing.isActive,
      }),
    });
    const json = await res.json();
    setSavingEdit(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Failed to update item" });
      return;
    }
    setEditing(null);
    setMsg({ type: "ok", text: `Updated ${KIND_META[editing.kind].label} successfully.` });
    loadAll();
  }

  async function handleDelete(itemKind: TaxKind, item: TaxItem) {
    const label = item.name || item.title || "this item";
    if (!window.confirm(`Delete ${KIND_META[itemKind].label.toLowerCase()} "${label}"?`)) return;
    setMsg(null);
    const res = await fetch("/api/catalog/taxonomies", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, kind: itemKind }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Cannot delete item (it may be linked to books)." });
      return;
    }
    setMsg({ type: "ok", text: `Removed "${label}".` });
    loadAll();
  }

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filterList = (items: TaxItem[]) =>
      items.filter((it) => {
        if (!q) return true;
        const label = (it.name || it.title || "").toLowerCase();
        const extra = (it.bio || it.description || it.website || it.slug || "").toLowerCase();
        return label.includes(q) || extra.includes(q);
      });

    const allGroups: Array<{ kind: TaxKind; items: TaxItem[] }> = [
      { kind: "author", items: filterList(authors) },
      { kind: "publisher", items: filterList(publishers) },
      { kind: "category", items: filterList(categories) },
      { kind: "collection", items: filterList(collections) },
    ];

    return activeTab === "all" ? allGroups : allGroups.filter((g) => g.kind === activeTab);
  }, [authors, publishers, categories, collections, activeTab, search]);

  const counts: Record<TaxKind, number> = {
    author: authors.length,
    publisher: publishers.length,
    category: categories.length,
    collection: collections.length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
            <Sparkles className="w-3.5 h-3.5" />
            Catalog Architecture
          </span>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
            Authors &amp; Taxonomies
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Organize authors, publishing houses, subject categories, and curated storefront collections.
          </p>
        </div>
      </div>

      {/* 4 Claymorphism KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(["author", "publisher", "category", "collection"] as TaxKind[]).map((k) => {
          const meta = KIND_META[k];
          const Icon = meta.Icon;
          const isSelected = activeTab === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => {
                setActiveTab(isSelected ? "all" : k);
                setKind(k);
              }}
              className={`clay-card p-4 text-left flex items-center gap-3.5 transition-all ${
                isSelected ? "ring-2 ring-[#0A66A6]/40" : ""
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${meta.iconBg} text-white flex items-center justify-center shadow-md shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-zinc-500">{meta.plural}</div>
                <div className="text-2xl font-bold text-zinc-900 leading-tight">{counts[k]}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Create Studio */}
      <form onSubmit={handleCreate} className="clay-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-zinc-900">Quick Create Entry</h2>
            <p className="text-xs text-zinc-500">
              Add a new author, publisher, category, or storefront collection.
            </p>
          </div>
          {/* Segmented Type Selector */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100/80 w-full sm:w-auto">
            {(["author", "publisher", "category", "collection"] as TaxKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold truncate transition-all ${
                  kind === k
                    ? "bg-white text-[#0A66A6] shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {KIND_META[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              {kind === "collection" ? "Collection Title *" : `${KIND_META[kind].label} Name *`}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder={
                kind === "author"
                  ? "e.g. Dr. Samira Karimi"
                  : kind === "publisher"
                    ? "e.g. Gulzar Press"
                    : kind === "category"
                      ? "e.g. Classical Literature"
                      : "e.g. Ramadan Picks"
              }
              className="w-full px-3.5 py-2.5 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
            />
          </div>

          {kind === "publisher" ? (
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                Publisher Website
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
              />
            </div>
          ) : (
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {kind === "author" ? "Short Biography" : "Description"}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  kind === "author" ? "Background, specialty, or notable works..." : "Optional summary..."
                }
                className="w-full px-3.5 py-2.5 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
              />
            </div>
          )}

          <div className="md:col-span-3 flex items-end justify-end gap-3">
            {kind === "collection" && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 pb-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded accent-[#0A66A6]"
                />
                Active
              </label>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 clay-btn-primary text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {submitting ? "Adding..." : `Add ${KIND_META[kind].label}`}
            </button>
          </div>
        </div>

        {msg && (
          <div
            className={`text-xs font-medium px-3.5 py-2 rounded-xl ${
              msg.type === "ok"
                ? "bg-lime-50 text-[#4D7C0F] border border-lime-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {msg.text}
          </div>
        )}
      </form>

      {/* Filter Tabs + Search */}
      <div className="clay-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "author", "publisher", "category", "collection"] as FilterTab[]).map((tab) => {
            const label = tab === "all" ? "All Groups" : `${KIND_META[tab].plural} (${counts[tab]})`;
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? "clay-btn-primary text-white"
                    : "clay-pill text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, slug, bio..."
            className="w-full pl-9 pr-3.5 py-2 text-sm clay-input focus:outline-none focus:ring-2 focus:ring-[#0095D9]/30"
          />
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <div className="clay-surface p-10 text-center text-sm text-zinc-500">
          Loading authors and taxonomies...
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${activeTab === "all" ? "lg:grid-cols-2" : ""} gap-6`}>
          {groups.map((group) => {
            const meta = KIND_META[group.kind];
            const Icon = meta.Icon;
            return (
              <div key={group.kind} className="clay-surface p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl bg-gradient-to-br ${meta.iconBg} text-white flex items-center justify-center`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-zinc-900">
                        {meta.plural}
                      </h2>
                      <p className="text-xs text-zinc-500">{group.items.length} entries shown</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setKind(group.kind)}
                    className="text-xs font-semibold text-[#0A66A6] hover:underline"
                  >
                    + New {meta.label}
                  </button>
                </div>

                {group.items.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    No {meta.plural.toLowerCase()} match your filter yet.
                  </div>
                ) : (
                  <ul className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {group.items.map((it) => {
                      const displayName = it.name || it.title || "Untitled";
                      const subtext = it.bio || it.description || it.website;
                      return (
                        <li
                          key={it.id}
                          className="rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200/70 px-4 py-3 transition-all flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-zinc-900 truncate">
                                {displayName}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badge}`}
                              >
                                <BookOpen className="w-3 h-3" />
                                {it.book_count ?? 0} {it.book_count === 1 ? "book" : "books"}
                              </span>
                              {group.kind === "collection" && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                    it.is_active !== false
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-zinc-100 text-zinc-500"
                                  }`}
                                >
                                  {it.is_active !== false ? "Active" : "Hidden"}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                              /{it.slug}
                            </div>
                            {subtext && (
                              <p className="text-xs text-zinc-600 mt-1 line-clamp-2 flex items-center gap-1">
                                {it.website && <Globe className="w-3 h-3 text-zinc-400 shrink-0" />}
                                <span>{subtext}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Edit"
                              onClick={() =>
                                setEditing({
                                  kind: group.kind,
                                  item: it,
                                  name: displayName,
                                  notes: it.bio || it.description || "",
                                  website: it.website || "",
                                  isActive: it.is_active !== false,
                                })
                              }
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-[#0A66A6] hover:bg-sky-50 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => handleDelete(group.kind, it)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="clay-surface w-full max-w-md p-6 space-y-4 bg-white"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-zinc-900">
                Edit {KIND_META[editing.kind].label}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Name *</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm clay-input"
              />
            </div>

            {editing.kind === "publisher" ? (
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">Website</label>
                <input
                  type="url"
                  value={editing.website}
                  onChange={(e) => setEditing({ ...editing, website: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 text-sm clay-input"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  {editing.kind === "author" ? "Biography" : "Description"}
                </label>
                <textarea
                  rows={3}
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm clay-input"
                />
              </div>
            )}

            {editing.kind === "collection" && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  className="rounded accent-[#0A66A6]"
                />
                Visible on storefront
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl clay-pill text-xs font-semibold text-zinc-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 clay-btn-primary text-xs font-semibold disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
