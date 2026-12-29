"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowRight,
  BookOpen,
  CreditCard,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInErr) {
      setError(signInErr.message);
      setLoading(false);
      return;
    }

    const verifyRes = await fetch("/api/auth/verify-staff", { method: "POST" });
    if (!verifyRes.ok) {
      const json = await verifyRes.json().catch(() => ({}));
      setError(
        json.error ||
          "Access denied. Only authorized Gulzar Books staff accounts can sign in here."
      );
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle Decorative Clay Blobs */}
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-24 -right-24 w-96 h-96 rounded-full bg-rose-200/30 blur-3xl" />

      <div className="w-full max-w-5xl clay-surface overflow-hidden relative z-10">
        <div className="h-2 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Brand Showcase (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 p-8 sm:p-10 bg-gradient-to-br from-[#071D36] via-[#0A4D82] to-[#0082C8] text-white flex-col justify-between gap-8 relative overflow-hidden">
            <div className="absolute -right-16 -bottom-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />

            <div className="space-y-5 relative z-10">
              <div className="inline-flex items-center gap-3 bg-white/95 rounded-2xl px-4 py-2.5 shadow-lg">
                <img
                  src="/gulzar-mark.png"
                  alt="Gulzar Books"
                  className="h-10 w-10 object-contain"
                />
                <div className="leading-none">
                  <div className="font-serif text-xl font-bold text-[#141414]">Gulzar Books</div>
                  <div className="text-[9px] font-bold tracking-[0.24em] text-[#0A66A6] uppercase mt-0.5">
                    ADMIN DESK
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  Operations &amp; Library Control
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
                  Manage Your Bookstore &amp; Lending Library
                </h1>
                <p className="text-sm text-sky-100/85 leading-relaxed">
                  Control catalog editions, PKR pricing, Quetta orders, bank transfers, KYC verifications, and 3/6/12-month library cards from one secure desk.
                </p>
              </div>
            </div>

            <div className="space-y-3 relative z-10">
              {[
                {
                  Icon: BookOpen,
                  title: "Catalog, Inventory & PKR Store",
                  desc: "Publish print & digital books with real-time stock tracking.",
                },
                {
                  Icon: CreditCard,
                  title: "KYC & 3 / 6 / 12-Month Library Cards",
                  desc: "Verify student IDs and issue CR80 borrowing passes.",
                },
                {
                  Icon: Landmark,
                  title: "Bank Transfers & Order Fulfillment",
                  desc: "Inspect customer payment receipts and dispatch Quetta orders.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs p-3.5 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <item.Icon className="w-4 h-4 text-amber-300" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{item.title}</div>
                    <div className="text-[11px] text-sky-100/80 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 bg-white flex flex-col justify-center">
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-[11px] font-bold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                Authorized Staff Only
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141414]">
                Staff Sign In
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Enter your dedicated staff email and password to access Gulzar Admin Desk.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold leading-relaxed">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  Staff Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@gulzarbooks.com"
                    required
                    autoComplete="email"
                    className="clay-input w-full pl-10 pr-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    className="clay-input w-full pl-10 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095D9]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="clay-btn-primary w-full flex items-center justify-center gap-2 py-3.5 px-5 font-semibold text-sm disabled:opacity-50 mt-2"
              >
                {loading ? "Verifying Staff Access..." : "Sign In to Admin Desk"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-zinc-100 text-xs text-zinc-400 leading-relaxed">
              Staff accounts are strictly isolated from storefront customer accounts. New staff members are provisioned by the Store Owner inside <strong>Admin Team</strong>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
