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
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/catalog", label: "Catalog", icon: BookOpen },
  { href: "/authors", label: "Authors & Taxonomies", icon: Users },
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/orders", label: "Orders", icon: ShoppingBag },
  { href: "/finance", label: "Finance", icon: Landmark },
  { href: "/library", label: "Lending Desk", icon: Library },
  { href: "/cards", label: "Library Cards", icon: CreditCard },
  { href: "/kyc", label: "KYC Verifications", icon: ShieldCheck },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/marketing", label: "Marketing & Content", icon: Megaphone },
  { href: "/media", label: "Media Library", icon: ImageIcon },
  { href: "/support", label: "Support", icon: LifeBuoy },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/staff", label: "Admin Team", icon: UserCog },
  { href: "/settings", label: "Settings", icon: Settings },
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
    <div className="min-h-screen flex flex-col lg:flex-row p-2 sm:p-4 lg:p-5 gap-3 lg:gap-6 overflow-x-hidden">
      {/* Mobile Top App Bar */}
      <header className="lg:hidden sticky top-2 z-30 clay-surface px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <img src="/gulzar-mark.png" alt="Gulzar Books" className="h-7 mix-blend-multiply" />
          <div className="leading-none">
            <div className="font-serif font-semibold text-base text-[#141414]">Gulzar Admin</div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#0A66A6]">
              {roleId.replace("_", " ")}
            </div>
          </div>
        </div>
        <Link
          href="/catalog/new"
          className="clay-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Add Book
        </Link>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Clay Sidebar */}
      <aside
        className={`${
          mobileOpen ? "fixed inset-y-3 left-3 z-40 w-72 max-w-[85vw] flex bg-white" : "hidden"
        } lg:flex lg:fixed lg:top-4 lg:bottom-4 lg:left-4 lg:w-68 lg:z-30 clay-surface flex-col overflow-hidden`}
      >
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
      <main className="flex-1 min-w-0 p-2 pb-24 sm:p-4 sm:pb-24 lg:p-4 lg:pb-4 lg:pl-76 max-w-7xl w-full mx-auto">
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
