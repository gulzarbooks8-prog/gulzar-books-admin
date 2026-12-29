"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  Mail,
  Shield,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { formatDateLocal } from "@/lib/format";

export interface StaffMemberRow {
  user_id: string;
  role_id: string;
  is_active: boolean;
  created_at: string;
  full_name: string | null;
  email: string | null;
}

export interface RoleOption {
  id: string;
  name: string;
  description: string | null;
}

export function StaffManager({
  initialStaff,
  roles,
  currentUserId,
  isOwner,
}: {
  initialStaff: StaffMemberRow[];
  roles: RoleOption[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("catalog_editor");
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCreating(true);
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, password, roleId }),
    });
    const json = await res.json().catch(() => ({}));
    setCreating(false);
    if (!res.ok) {
      setMsg({ ok: false, text: json.error || "Failed to create admin account." });
      return;
    }
    setFullName("");
    setEmail("");
    setPassword("");
    setMsg({
      ok: true,
      text: `Created dedicated staff account for ${json.email} (${json.roleId}).`,
    });
    router.refresh();
  }

  async function updateStaff(userId: string, patch: { roleId?: string; isActive?: boolean }) {
    setUpdatingId(userId);
    setMsg(null);
    const res = await fetch("/api/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const json = await res.json().catch(() => ({}));
    setUpdatingId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: json.error || "Failed to update staff member." });
      return;
    }
    router.refresh();
  }

  const activeCount = initialStaff.filter((s) => s.is_active).length;
  const ownerCount = initialStaff.filter((s) => s.role_id === "owner" && s.is_active).length;

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A66A6]">
          <Sparkles className="w-3.5 h-3.5" />
          Role-Based Access Control
        </span>
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 mt-0.5">
          Admin Team &amp; Staff Accounts
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Create dedicated admin/staff accounts isolated from storefront customers and manage role permissions.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="clay-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0095D9] to-[#0A66A6] text-white flex items-center justify-center shadow-md shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs font-medium text-zinc-500 truncate">Staff</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{initialStaff.length}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] text-white flex items-center justify-center shadow-md shrink-0">
            <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs font-medium text-zinc-500 truncate">Active</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{activeCount}</div>
          </div>
        </div>
        <div className="clay-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
          <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F15A24] text-white flex items-center justify-center shadow-md shrink-0">
            <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs font-medium text-zinc-500 truncate">Owners</div>
            <div className="text-lg sm:text-2xl font-bold text-zinc-900">{ownerCount}</div>
          </div>
        </div>
      </div>

      {/* Add New Admin Form (Owner Only) */}
      <form onSubmit={handleCreate} className="clay-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold text-zinc-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#0A66A6]" />
              Add New Admin / Staff Member
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Staff accounts use dedicated emails and cannot overlap with storefront customer accounts.
            </p>
          </div>
          {!isOwner && (
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
              Owner role required to add staff
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              disabled={!isOwner}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ahmad Librarian"
              className="w-full px-3.5 py-2.5 clay-input text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Dedicated Staff Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                disabled={!isOwner}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@gulzarbooks.com"
                className="w-full pl-9 pr-3.5 py-2.5 clay-input text-sm disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Initial Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                disabled={!isOwner}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full pl-9 pr-3.5 py-2.5 clay-input text-sm disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Role *</label>
            <select
              disabled={!isOwner}
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full px-3.5 py-2.5 clay-input text-sm bg-white disabled:opacity-60"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-500">
            {roles.find((r) => r.id === roleId)?.description}
          </div>
          <button
            type="submit"
            disabled={!isOwner || creating}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 clay-btn-primary text-sm font-semibold disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            {creating ? "Creating Account..." : "Create Staff Account"}
          </button>
        </div>

        {msg && (
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-medium ${
              msg.ok
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {msg.text}
          </div>
        )}
      </form>

      {/* Staff Directory */}
      <div className="clay-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100">
          <h2 className="font-serif text-lg font-semibold text-zinc-900">
            Authorized Staff Directory ({initialStaff.length})
          </h2>
        </div>
        {/* Mobile Staff Cards */}
        <div className="md:hidden p-3.5 space-y-2.5">
          {initialStaff.map((s) => {
            const isSelf = s.user_id === currentUserId;
            return (
              <div key={`ms-${s.user_id}`} className="rounded-2xl bg-slate-50/80 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#141414] truncate">
                      {s.full_name || "Staff Member"}{" "}
                      {isSelf && (
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] text-[10px] font-bold">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{s.email || "—"}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {s.is_active ? "Active" : "Suspended"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                  {isOwner && !isSelf ? (
                    <select
                      disabled={updatingId === s.user_id}
                      value={s.role_id}
                      onChange={(e) => updateStaff(s.user_id, { roleId: e.target.value })}
                      className="px-2.5 py-1.5 clay-input text-xs bg-white font-semibold text-[#0A66A6]"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold capitalize">
                      {s.role_id.replace(/_/g, " ")}
                    </span>
                  )}

                  {isOwner && !isSelf && (
                    <button
                      type="button"
                      disabled={updatingId === s.user_id}
                      onClick={() => updateStaff(s.user_id, { isActive: !s.is_active })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        s.is_active
                          ? "bg-rose-50 text-rose-700"
                          : "bg-[#65A30D] text-white"
                      }`}
                    >
                      {s.is_active ? "Suspend" : "Reactivate"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3.5">Staff Member</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Added</th>
                <th className="px-5 py-3.5 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {initialStaff.map((s) => {
                const isSelf = s.user_id === currentUserId;
                return (
                  <tr key={s.user_id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-zinc-900">
                        {s.full_name || "Staff Member"}{" "}
                        {isSelf && (
                          <span className="ml-1 px-2 py-0.5 rounded-full bg-sky-50 text-[#0A66A6] text-[10px] font-bold">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-500">{s.email || "—"}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      {isOwner && !isSelf ? (
                        <select
                          disabled={updatingId === s.user_id}
                          value={s.role_id}
                          onChange={(e) => updateStaff(s.user_id, { roleId: e.target.value })}
                          className="px-2.5 py-1.5 clay-input text-xs bg-white font-semibold text-[#0A66A6]"
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0A66A6] text-xs font-semibold capitalize">
                          {s.role_id.replace(/_/g, " ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          s.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {s.is_active ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {s.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-500">
                      {formatDateLocal(s.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {isOwner && !isSelf ? (
                        <button
                          type="button"
                          disabled={updatingId === s.user_id}
                          onClick={() => updateStaff(s.user_id, { isActive: !s.is_active })}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                            s.is_active
                              ? "border border-rose-200 text-rose-700 hover:bg-rose-50"
                              : "bg-[#65A30D] text-white"
                          }`}
                        >
                          {s.is_active ? "Suspend" : "Reactivate"}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
