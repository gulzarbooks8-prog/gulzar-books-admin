"use client";

import { useEffect, useState } from "react";
import { formatDateLocal } from "@/lib/format";
import { Tag, Newspaper, Calendar, Star, CheckCircle2, XCircle, Power } from "lucide-react";

interface PromoRow {
  id: string;
  name: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  is_active: boolean;
  coupons: Array<{ code: string; redemptions_count: number }>;
}

interface PostRow {
  id: string;
  title: string;
  published_at: string;
  status: string;
}

interface EventRow {
  id: string;
  title: string;
  venue: string;
  starts_at: string;
}

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  books: { title: string } | null;
  profiles: { full_name: string; email: string } | null;
}

export default function AdminMarketingPage() {
  const [tab, setTab] = useState<"promotions" | "content" | "reviews">("promotions");
  const [promotions, setPromotions] = useState<PromoRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  const [promoName, setPromoName] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed" | "b2g1">("b2g1");
  const [discountValue, setDiscountValue] = useState("0");
  const [couponCode, setCouponCode] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postExcerpt, setPostExcerpt] = useState("");
  const [postBody, setPostBody] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventVenue, setEventVenue] = useState("Gulzar Books Main Hall");
  const [eventDate, setEventDate] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function loadAll() {
    const res = await fetch("/api/marketing");
    if (res.ok) {
      const json = await res.json();
      setPromotions(json.promotions ?? []);
      setPosts(json.posts ?? []);
      setEvents(json.events ?? []);
      setReviews(json.reviews ?? []);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function submit(payload: Record<string, unknown>, label: string) {
    setMsg(null);
    const res = await fetch("/api/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Failed");
      return;
    }
    setMsg(`${label} updated!`);
    loadAll();
  }

  const pendingReviews = reviews.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141414]">Marketing &amp; Content Hub</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Manage campaigns, Buy 2 Get 1 Free offers, coupons, news, store events, and reader review moderation.
          </p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setTab("promotions")}
            className={`shrink-0 clay-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === "promotions" ? "bg-sky-50 text-[#0A66A6]" : "text-zinc-600"
            }`}
          >
            <Tag className="w-3.5 h-3.5" /> Promotions ({promotions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("content")}
            className={`shrink-0 clay-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === "content" ? "bg-lime-50 text-[#4D7C0F]" : "text-zinc-600"
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" /> News &amp; Events ({posts.length + events.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("reviews")}
            className={`shrink-0 clay-pill px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === "reviews" ? "bg-rose-50 text-[#D91B5C]" : "text-zinc-600"
            }`}
          >
            <Star className="w-3.5 h-3.5" /> Reviews ({pendingReviews})
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-lime-50 border border-lime-200 text-[#4D7C0F] text-sm font-medium">
          {msg}
        </div>
      )}

      {tab === "promotions" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                {
                  kind: "promotion",
                  name: promoName,
                  description: promoDesc,
                  discount_type: discountType,
                  discount_value: Number(discountValue) || 0,
                  couponCode: couponCode || undefined,
                },
                "Promotion"
              );
              setPromoName("");
              setPromoDesc("");
              setCouponCode("");
            }}
            className="xl:col-span-5 clay-surface p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold">Create Promotion / Coupon</h2>
            <input
              type="text"
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              placeholder="Campaign name (e.g. Winter Buy 2 Get 1 Free)"
              required
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
              placeholder="Short customer-facing description"
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as typeof discountType)}
                className="clay-input px-3 py-2.5 text-sm w-full"
              >
                <option value="b2g1">Buy 2 Get 1 Free</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (cents)</option>
              </select>
              <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="Value"
                className="clay-input px-3.5 py-2.5 text-sm w-full"
              />
            </div>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Optional Coupon Code (e.g. GULZAR10)"
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="clay-btn-primary w-full sm:w-auto px-5 py-2.5 text-sm font-semibold">
              Launch Promotion
            </button>
          </form>

          <div className="xl:col-span-7 clay-surface p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold">Active &amp; Past Campaigns</h2>
            {promotions.length === 0 ? (
              <p className="text-sm text-zinc-500">No promotions created yet.</p>
            ) : (
              <div className="space-y-3">
                {promotions.map((p) => (
                  <div key={p.id} className="clay-card p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#141414]">{p.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-50 text-[#0A66A6]">
                          {p.discount_type}
                        </span>
                      </div>
                      {p.coupons?.[0] && (
                        <div className="text-xs font-mono text-[#D91B5C] mt-0.5">
                          Code: {p.coupons[0].code} ({p.coupons[0].redemptions_count} used)
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => submit({ kind: "toggle_promotion", id: p.id, isActive: !p.is_active }, "Promotion status")}
                      className={`clay-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                        p.is_active ? "text-[#65A30D] bg-lime-50" : "text-zinc-500"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {p.is_active ? "Active" : "Paused"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit({ kind: "post", title: postTitle, excerpt: postExcerpt, body: postBody }, "News article");
                setPostTitle("");
                setPostExcerpt("");
                setPostBody("");
              }}
              className="clay-surface p-6 space-y-4"
            >
              <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#65A30D]" /> Publish News Article
              </h2>
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Article title"
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={postExcerpt}
                onChange={(e) => setPostExcerpt(e.target.value)}
                placeholder="Short summary (optional)"
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder="Write article content..."
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
              <button type="submit" className="clay-btn-primary px-5 py-2.5 text-sm font-semibold">
                Publish News
              </button>
            </form>

            <div className="clay-surface p-5 space-y-3">
              <h3 className="font-serif text-lg font-semibold">Published Articles ({posts.length})</h3>
              {posts.map((p) => (
                <div key={p.id} className="clay-card p-3 flex justify-between text-sm">
                  <span className="font-medium">{p.title}</span>
                  <span className="text-xs text-zinc-400">{formatDateLocal(p.published_at)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(
                  {
                    kind: "event",
                    title: eventTitle,
                    venue: eventVenue,
                    starts_at: eventDate ? new Date(eventDate).toISOString() : new Date().toISOString(),
                    description: eventTitle,
                  },
                  "Event"
                );
                setEventTitle("");
              }}
              className="clay-surface p-6 space-y-4"
            >
              <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#F15A24]" /> Publish Store Event
              </h2>
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Event title (e.g. Author Reading Night)"
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={eventVenue}
                  onChange={(e) => setEventVenue(e.target.value)}
                  placeholder="Venue"
                  required
                  className="clay-input px-3.5 py-2.5 text-sm"
                />
                <input
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="clay-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <button type="submit" className="clay-btn-primary px-5 py-2.5 text-sm font-semibold">
                Publish Event
              </button>
            </form>

            <div className="clay-surface p-5 space-y-3">
              <h3 className="font-serif text-lg font-semibold">Scheduled Events ({events.length})</h3>
              {events.map((ev) => (
                <div key={ev.id} className="clay-card p-3 flex justify-between text-sm">
                  <span className="font-medium">{ev.title}</span>
                  <span className="text-xs text-zinc-400">{ev.venue} · {formatDateLocal(ev.starts_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="clay-surface p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">Customer Review Moderation</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-zinc-500">No reader reviews submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="clay-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#141414]">{r.books?.title}</span>
                      <span className="text-xs text-amber-500 font-bold">{r.rating} ★</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize bg-zinc-100">
                        {r.status}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500">
                      By {r.profiles?.full_name || r.profiles?.email || "Reader"}
                    </div>
                    {r.title && <div className="text-sm font-medium">{r.title}</div>}
                    {r.body && <p className="text-xs text-zinc-600">{r.body}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => submit({ kind: "moderate_review", reviewId: r.id, status: "approved" }, "Review")}
                      className="clay-pill inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#65A30D] bg-lime-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => submit({ kind: "moderate_review", reviewId: r.id, status: "rejected" }, "Review")}
                      className="clay-pill inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#D91B5C] bg-rose-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
