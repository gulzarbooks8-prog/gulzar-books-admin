"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Globe, Library, Save } from "lucide-react";

export function SettingsForm({
  initial,
}: {
  initial: {
    store_name: string;
    support_email: string | null;
    support_phone: string | null;
    store_address: string | null;
    opening_hours: string | null;
    currency: string;
    country: string;
    timezone: string;
    checkout_enabled: boolean;
    cod_enabled: boolean;
    bank_transfer_enabled: boolean;
    card_payment_enabled: boolean;
    shipping_flat_minor: number;
    loan_days: number;
    max_loans_per_member: number;
    max_renewals: number;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setMsg({ ok: true, text: "Store settings saved successfully." });
      router.refresh();
    } else {
      setMsg({ ok: false, text: "Failed to save settings." });
    }
  }

  return (
    <form onSubmit={save} className="clay-surface p-6 space-y-6">
      {/* Section 1: Store & Localization */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A66A6]">
          <Globe className="w-4 h-4" />
          Store Identity &amp; Localization
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Store Name</label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="w-full px-3.5 py-2.5 clay-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Currency (ISO)
            </label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Country</label>
            <input
              type="text"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value.toUpperCase() })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Timezone</label>
            <input
              type="text"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="w-full px-3.5 py-2.5 clay-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Support Email
            </label>
            <input
              type="email"
              value={form.support_email ?? ""}
              onChange={(e) => setForm({ ...form, support_email: e.target.value })}
              className="w-full px-3.5 py-2.5 clay-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Flat Shipping (minor units, e.g. 25000 = Rs. 250)
            </label>
            <input
              type="number"
              value={form.shipping_flat_minor}
              onChange={(e) => setForm({ ...form, shipping_flat_minor: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Library Rules */}
      <div className="space-y-4 pt-4 border-t border-zinc-100">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#65A30D]">
          <Library className="w-4 h-4" />
          Library Lending Rules
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Default Loan Days
            </label>
            <input
              type="number"
              value={form.loan_days}
              onChange={(e) => setForm({ ...form, loan_days: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Max Loans / Member
            </label>
            <input
              type="number"
              value={form.max_loans_per_member}
              onChange={(e) => setForm({ ...form, max_loans_per_member: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Max Renewals</label>
            <input
              type="number"
              value={form.max_renewals}
              onChange={(e) => setForm({ ...form, max_renewals: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 clay-input text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Checkout & Payments */}
      <div className="space-y-3 pt-4 border-t border-zinc-100">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D91B5C]">
          <CreditCard className="w-4 h-4" />
          Checkout &amp; Payment Methods
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { key: "checkout_enabled", label: "Checkout Enabled" },
            { key: "cod_enabled", label: "Cash on Delivery" },
            { key: "bank_transfer_enabled", label: "Bank Transfer (Manual)" },
            { key: "card_payment_enabled", label: "Card Gateway" },
          ].map((opt) => (
            <label
              key={opt.key}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(form[opt.key as keyof typeof form])}
                onChange={(e) => setForm({ ...form, [opt.key]: e.target.checked })}
                className="rounded accent-[#0A66A6]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100">
        <div>
          {msg && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                msg.ok ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {msg.text}
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 clay-btn-primary text-sm font-semibold disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </form>
  );
}
