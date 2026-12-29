"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Boxes,
  ShoppingBag,
  Landmark,
  Library,
  Megaphone,
  Image as ImageIcon,
  LifeBuoy,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  PlusCircle,
  ExternalLink,
  ShieldCheck,
  UserCog,
  CreditCard,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard, gradient: "linear-gradient(135deg, #00AEEF, #0A66A6)" },
  { href: "/catalog", label: "Catalog", shortLabel: "Catalog", icon: BookOpen, gradient: "linear-gradient(135deg, #0095D9, #0A66A6)" },
  { href: "/authors", label: "Authors & Taxonomies", shortLabel: "Authors", icon: Users, gradient: "linear-gradient(135deg, #38BDF8, #0284C7)" },
  { href: "/inventory", label: "Inventory", shortLabel: "Inventory", icon: Boxes, gradient: "linear-gradient(135deg, #FBB03B, #D97706)" },
  { href: "/orders", label: "Orders", shortLabel: "Orders", icon: ShoppingBag, gradient: "linear-gradient(135deg, #0EA5E9, #1D4ED8)" },
  { href: "/finance", label: "Finance", shortLabel: "Finance", icon: Landmark, gradient: "linear-gradient(135deg, #84CC16, #4D7C0F)" },
  { href: "/library", label: "Lending Desk", shortLabel: "Lending", icon: Library, gradient: "linear-gradient(135deg, #65A30D, #4D7C0F)" },
  { href: "/cards", label: "Library Cards", shortLabel: "Cards", icon: CreditCard, gradient: "linear-gradient(135deg, #06B6D4, #0A66A6)" },
  { href: "/kyc", label: "KYC Verifications", shortLabel: "KYC", icon: ShieldCheck, gradient: "linear-gradient(135deg, #F43F5E, #D91B5C)" },
  { href: "/customers", label: "Customers", shortLabel: "Customers", icon: Users, gradient: "linear-gradient(135deg, #EC4899, #D91B5C)" },
  { href: "/marketing", label: "Marketing & Content", shortLabel: "Marketing", icon: Megaphone, gradient: "linear-gradient(135deg, #FB923C, #F15A24)" },
  { href: "/media", label: "Media Library", shortLabel: "Media", icon: ImageIcon, gradient: "linear-gradient(135deg, #F59E0B, #F15A24)" },
  { href: "/support", label: "Support", shortLabel: "Support", icon: LifeBuoy, gradient: "linear-gradient(135deg, #0095D9, #0A66A6)" },
  { href: "/reports", label: "Reports", shortLabel: "Reports", icon: BarChart3, gradient: "linear-gradient(135deg, #84CC16, #65A30D)" },
  { href: "/staff", label: "Admin Team", shortLabel: "Team", icon: UserCog, gradient: "linear-gradient(135deg, #E11D48, #9F1239)" },
  { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings, gradient: "linear-gradient(135deg, #64748B, #334155)" },
];

export function AdminShell({
  staffName,
  roleId,
  children,
}: {
  staffName: string;
  roleId: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] lg:bg-transparent flex flex-col lg:flex-row lg:p-5 gap-0 lg:gap-6 overflow-x-hidden">
      {/* Mobile Top App Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="h-1 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-8 mix-blend-multiply" />
            <div className="leading-none">
              <div className="font-serif font-bold text-base text-[#141414]">Gulzar Admin</div>
              <div className="text-[9px] font-bold uppercase tracking-wider text-[#0A66A6]">
                {roleId.replace("_", " ")}
              </div>
            </div>
          </div>
          <Link
            href="/catalog/new"
            className="clay-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Add Book
          </Link>
        </div>
      </header>

      {/* Mobile Native App Bottom Sheet Launcher */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-full rounded-t-[28px] bg-white shadow-[0_-18px_48px_rgba(15,23,42,0.22)] max-h-[86vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0">
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#141414] truncate">{staffName}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#D91B5C]">
                  {roleId.replace("_", " ")}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-[#0A66A6]"
                >
                  <ExternalLink className="w-3 h-3" />
                  Store
                </a>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-3 gap-3 bg-[#F4F7FB]/60">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-2xl py-3 px-2 text-center border-0 outline-none transition active:scale-95 ${
                      active
                        ? "bg-sky-50 shadow-[6px_8px_18px_rgba(10,102,166,0.16),-4px_-4px_12px_rgba(255,255,255,0.95),inset_2px_2px_4px_rgba(255,255,255,0.95)]"
                        : "bg-white shadow-[6px_8px_16px_rgba(15,23,42,0.06),-4px_-4px_10px_rgba(255,255,255,0.95),inset_2px_2px_4px_rgba(255,255,255,0.95)]"
                    }`}
                  >
                    <span
                      style={{
                        width: 48,
                        height: 48,
                        minWidth: 48,
                        minHeight: 48,
                        background: item.gradient,
                        boxShadow:
                          "0 8px 16px rgba(15,23,42,0.16), inset 2px 2px 4px rgba(255,255,255,0.45), inset -2px -3px 6px rgba(0,0,0,0.18)",
                      }}
                      className="shrink-0 rounded-[16px] text-white flex items-center justify-center"
                    >
                      <Icon className="w-5 h-5" strokeWidth={2.2} />
                    </span>
                    <span
                      className={`text-[11px] font-bold leading-tight truncate w-full ${
                        active ? "text-[#0A66A6]" : "text-[#141414]"
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#D91B5C]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Fixed Clay Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:top-4 lg:bottom-4 lg:left-4 lg:w-68 lg:z-30 clay-surface flex-col overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
        <div className="p-5 border-b border-zinc-100/80 flex items-center justify-between gap-3">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
            <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-9 mix-blend-multiply" />
            <div className="leading-none">
              <div className="font-serif text-xl font-semibold text-[#141414]">Gulzar</div>
              <div className="text-[9px] font-semibold tracking-[0.22em] text-[#0A66A6] uppercase mt-0.5">
                ADMIN DESK
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="lg:hidden clay-pill p-1.5 text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <Link
            href="/catalog/new"
            onClick={() => setMobileOpen(false)}
            className="clay-btn-primary w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium"
          >
            <PlusCircle className="w-4 h-4" />
            Add Book
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-sky-50 to-white text-[#0A66A6] shadow-[4px_4px_10px_rgba(10,102,166,0.1),-3px_-3px_8px_rgba(255,255,255,0.9),inset_1px_1px_2px_rgba(255,255,255,0.9)]"
                    : "text-zinc-700 hover:bg-white/80 hover:text-[#0A66A6]"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#0095D9]" : "text-zinc-500"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-sky-50/70 to-rose-50/50 border border-white shadow-inner">
          <div className="text-xs font-semibold text-[#141414] truncate">{staffName}</div>
          <div className="text-[11px] uppercase tracking-wider text-[#D91B5C] font-semibold mt-0.5">
            {roleId.replace("_", " ")}
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="clay-pill mt-3 w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-zinc-700 hover:text-[#D91B5C]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
          <a
            href={process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3000"}
            target="_blank"
            rel="noreferrer"
            className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold text-[#0A66A6] hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            Open Storefront
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-3.5 pt-4 pb-24 sm:p-5 sm:pb-24 lg:p-4 lg:pb-4 lg:pl-76 max-w-7xl w-full mx-auto">
        {children}
      </main>

      {/* Mobile Native-App Bottom Navigation Bar */}
      <nav
        aria-label="Admin Mobile Navigation"
        className="lg:hidden fixed bottom-2 inset-x-2 z-40 rounded-2xl bg-white/95 backdrop-blur-lg border border-zinc-200/80 shadow-[0_-6px_28px_rgba(10,102,166,0.14)] grid grid-cols-5 h-16 px-1"
      >
        {[
          { href: "/", label: "Home", Icon: LayoutDashboard, exact: true },
          { href: "/catalog", label: "Catalog", Icon: BookOpen },
          { href: "/orders", label: "Orders", Icon: ShoppingBag },
          { href: "/cards", label: "Cards", Icon: CreditCard },
        ].map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active ? "text-[#0A66A6]" : "text-zinc-500"
              }`}
            >
              <div className={`p-1.5 rounded-xl transition ${active ? "bg-sky-100/80 text-[#0A66A6]" : ""}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
            mobileOpen ? "text-[#0A66A6]" : "text-zinc-500"
          }`}
        >
          <div className={`p-1.5 rounded-xl ${mobileOpen ? "bg-sky-100/80 text-[#0A66A6]" : ""}`}>
            <Menu className="w-5 h-5" />
          </div>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
