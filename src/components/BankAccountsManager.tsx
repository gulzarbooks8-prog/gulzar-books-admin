"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";

export interface BankAccountRow {
  id: string;
  bank_name: string;
  account_title: string;
  account_number: string;
  iban: string | null;
  branch_code: string | null;
  branch_name: string | null;
  swift_code: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  instructions: string | null;
  is_active: boolean;
}

const EMPTY_FORM = {
  bank_name: "",
  account_title: "",
  account_number: "",
  iban: "",
  branch_code: "",
  branch_name: "",
  swift_code: "",
  contact_email: "",
  contact_phone: "",
  instructions: "",
  is_active: true,
};

export function BankAccountsManager({
  initialBanks,
}: {
  initialBanks: BankAccountRow[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function startNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setMsg(null);
  }

  function startEdit(bank: BankAccountRow) {
    setEditingId(bank.id);
    setForm({
      bank_name: bank.bank_name,
      account_title: bank.account_title,
      account_number: bank.account_number,
      iban: bank.iban ?? "",
      branch_code: bank.branch_code ?? "",
      branch_name: bank.branch_name ?? "",
      swift_code: bank.swift_code ?? "",
      contact_email: bank.contact_email ?? "",
      contact_phone: bank.contact_phone ?? "",
      instructions: bank.instructions ?? "",
      is_active: bank.is_active,
    });
    setShowForm(true);
    setMsg(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const res = await fetch("/api/finance/banks", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setMsg({ ok: false, text: json.error || "Failed to save bank account." });
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMsg({
      ok: true,
      text: editingId ? "Bank account updated." : "Bank account added to checkout.",
    });
    router.refresh();
  }

  async function toggleActive(bank: BankAccountRow) {
    await fetch("/api/finance/banks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: bank.id, is_active: !bank.is_active }),
    });
    router.refresh();
  }

  async function handleDelete(bank: BankAccountRow) {
    if (!window.confirm(`Delete bank account "${bank.bank_name} — ${bank.account_title}"?`)) {
      return;
    }
    await fetch(`/api/finance/banks?id=${bank.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="clay-surface p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-zinc-900">
              Bank Transfer Accounts ({initialBanks.length})
            </h2>
            <p className="text-xs text-zinc-500">
              Configure bank accounts shown to customers on Checkout for manual bank transfers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 clay-btn-primary text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Bank Account
        </button>
      </div>

      {msg && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            msg.ok
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-700 border border-rose-200"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg.text}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-semibold text-zinc-900">
              {editingId ? "Edit Bank Account" : "Add New Bank Account"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-xl text-zinc-400 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Bank Name *
              </label>
              <input
                type="text"
                required
                placeholder="Habib Bank Limited"
                value={form.bank_name}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Account Holder / Title *
              </label>
              <input
                type="text"
                required
                placeholder="Hassan Raza"
                value={form.account_title}
                onChange={(e) => setForm({ ...form, account_title: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Account Number *
              </label>
              <input
                type="text"
                required
                placeholder="16497901716303"
                value={form.account_number}
                onChange={(e) => setForm({ ...form, account_number: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm font-mono bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                IBAN (International Transaction)
              </label>
              <input
                type="text"
                placeholder="PK24HABB0016497901716303"
                value={form.iban}
                onChange={(e) => setForm({ ...form, iban: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2 clay-input text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Branch Code #
              </label>
              <input
                type="text"
                placeholder="1649"
                value={form.branch_code}
                onChange={(e) => setForm({ ...form, branch_code: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Branch Name
              </label>
              <input
                type="text"
                placeholder="Complex, Jinnah Road"
                value={form.branch_name}
                onChange={(e) => setForm({ ...form, branch_name: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                SWIFT / BIC Code
              </label>
              <input
                type="text"
                placeholder="HABBPKKA649"
                value={form.swift_code}
                onChange={(e) => setForm({ ...form, swift_code: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2 clay-input text-sm font-mono bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                placeholder="beridamad@gmail.com"
                value={form.contact_email}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                placeholder="03364195550"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm font-mono bg-white"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Customer Transfer Instructions
              </label>
              <input
                type="text"
                placeholder="Transfer exact PKR amount and upload screenshot..."
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                className="w-full px-3.5 py-2 clay-input text-sm bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="rounded accent-[#0A66A6]"
              />
              Active (visible to customers at checkout)
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 clay-btn-primary text-xs font-semibold disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving ? "Saving..." : editingId ? "Update Bank Account" : "Save Bank Account"}
            </button>
          </div>
        </form>
      )}

      {/* Bank Cards Grid */}
      {initialBanks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-zinc-500">
          No bank accounts configured yet. Click &ldquo;Add Bank Account&rdquo; above.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {initialBanks.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl border p-4 space-y-3 transition-all ${
                b.is_active
                  ? "bg-white border-sky-200/80 shadow-xs"
                  : "bg-slate-50 border-slate-200 opacity-70"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-base font-bold text-[#0A66A6]">
                      {b.bank_name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-zinc-200 text-zinc-600"
                      }`}
                    >
                      {b.is_active ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-zinc-900 mt-0.5">
                    {b.account_title}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(b)}
                    className="px-2.5 py-1 rounded-lg clay-pill text-[11px] font-semibold text-zinc-600 hover:text-zinc-900"
                  >
                    {b.is_active ? "Hide" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-[#0A66A6] hover:bg-sky-50"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="min-w-0">
                  <span className="text-zinc-400 block text-[10px]">Account #</span>
                  <span className="font-mono font-bold text-zinc-900 break-all">{b.account_number}</span>
                </div>
                <div className="min-w-0">
                  <span className="text-zinc-400 block text-[10px]">Branch Code &amp; Name</span>
                  <span className="font-medium text-zinc-800">
                    {b.branch_code ? `#${b.branch_code}` : "—"}{" "}
                    {b.branch_name ? `· ${b.branch_name}` : ""}
                  </span>
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <span className="text-zinc-400 block text-[10px]">
                    IBAN (International Transaction)
                  </span>
                  <span className="font-mono font-semibold text-[#0A66A6] break-all">
                    {b.iban || "—"}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-zinc-400 block text-[10px]">SWIFT Code</span>
                  <span className="font-mono font-semibold text-zinc-800">
                    {b.swift_code || "—"}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-zinc-400 block text-[10px]">Contact</span>
                  <div className="text-zinc-700 break-all flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {b.contact_phone && (
                      <span className="inline-flex items-center gap-0.5 font-mono">
                        <Phone className="w-3 h-3 text-zinc-400" />
                        {b.contact_phone}
                      </span>
                    )}
                  </div>
                  {b.contact_email && (
                    <div className="text-[11px] text-zinc-500 truncate flex items-center gap-1">
                      <Mail className="w-3 h-3 text-zinc-400" />
                      {b.contact_email}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
