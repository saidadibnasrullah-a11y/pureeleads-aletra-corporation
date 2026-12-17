"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Award,
  CalendarCheck,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Settings,
  Target,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { AppFooter } from "./app-footer";
import {
  getProfileRoleLabel,
  getRoleHomePath,
  isAdminRole,
  isManagerRole,
} from "@/lib/auth/roles";
import { cn } from "@/lib/utils/cn";
import type { Profile } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SALES_NAV: NavItem[] = [
  { href: "/hari-ini", label: "Hari Ini", icon: CalendarCheck },
  { href: "/prospek", label: "Prospek", icon: Users },
  { href: "/prospek/baru", label: "Tambah", icon: PlusCircle },
  { href: "/target-saya", label: "Target", icon: Target },
  { href: "/profil", label: "Profil", icon: UserCircle },
];

function getManagerNav(isAdmin: boolean): NavItem[] {
  return [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/prospek", label: "Prospek", icon: Users },
    { href: "/rapor-sales", label: "Rapor Sales", icon: Award },
    { href: "/tim", label: isAdmin ? "Tim & Akun" : "Tim Sales", icon: Users },
    { href: "/target", label: "Target", icon: Target },
    { href: "/laporan", label: "Laporan", icon: FileSpreadsheet },
    { href: "/pengaturan", label: "Pengaturan", icon: Settings },
    { href: "/profil", label: "Profil", icon: UserCircle },
  ];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isManager = isManagerRole(profile.role);
  const managerNav = getManagerNav(isAdminRole(profile.role));
  const managerMobilePrimary = managerNav.slice(0, 4);
  const managerMobileMore = managerNav.slice(4);

  const navItems = isManager ? managerNav : SALES_NAV;
  const homeHref = getRoleHomePath(profile.role);
  const roleLabel = getProfileRoleLabel(profile.role, profile.job_title);

  const isActive = (href: string) => {
    if (href === "/prospek") {
      return (
        pathname === "/prospek" ||
        (pathname.startsWith("/prospek/") && pathname !== "/prospek/baru")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header eksekutif deep slate-teal */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-aletra-header text-white shadow-md shadow-slate-950/10">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
          <Link
            href={homeHref}
            className="flex items-center gap-3 transition-opacity hover:opacity-95 focus-visible:outline-none"
          >
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/profil"
              className="flex min-h-[40px] items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1 pl-1.5 pr-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/15"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] font-bold tracking-wide text-emerald-100 ring-1 ring-white/20">
                {getInitials(profile.full_name)}
              </span>
              <span className="hidden max-w-[160px] truncate font-semibold sm:inline">
                {profile.full_name}
              </span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-50">
                {roleLabel}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1">
        {/* Menu Samping Desktop (md ke atas) */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white/95 px-3.5 py-6 md:flex md:flex-col md:justify-between">
          <div>
            <p className="mb-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Menu Utama
            </p>
            <nav aria-label="Menu Utama" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                      active
                        ? "bg-aletra-gradient font-semibold text-white shadow-sm shadow-teal-950/15"
                        : "text-slate-600 hover:bg-slate-100/85 hover:text-slate-950"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active
                          ? "text-emerald-200"
                          : "text-slate-400 group-hover:text-teal-700"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
              <span className="text-xs font-bold tracking-tight text-slate-800">
                Dealer Aletra Puri
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Sistem pemantauan prospek &amp; kinerja cabang real-time.
            </p>
          </div>
        </aside>

        {/* Konten Utama */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 pb-24 sm:px-7 sm:py-7 md:pb-10">
            {children}
          </main>
          <AppFooter className="hidden md:block" />
        </div>
      </div>

      {/* Footer di HP (di atas bottom nav) */}
      <div className="pb-16 md:hidden">
        <AppFooter />
      </div>

      {/* Menu Bawah Lainnya untuk Admin/SPV di HP */}
      {isManager && moreOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/45 backdrop-blur-sm md:hidden">
          <div className="rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-7 shadow-2xl">
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-sm font-bold tracking-tight text-foreground">
                Menu Lainnya
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {managerMobileMore.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "border-teal-600 bg-teal-50/90 font-semibold text-teal-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-teal-700" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Navigasi Bawah HP (< md) */}
      <nav
        aria-label="Navigasi Bawah"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 shadow-[0_-4px_16px_rgba(15,23,42,0.05)] backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {(isManager ? managerMobilePrimary : SALES_NAV).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors",
                  active
                    ? "font-semibold text-teal-800"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-teal-700")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {isManager && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors",
                managerMobileMore.some((i) => isActive(i.href))
                  ? "font-semibold text-teal-800"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Menu className="h-5 w-5" />
              <span>Lainnya</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
