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
import { ThemeToggle } from "@/components/theme/theme-toggle";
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
      {/* Header cerah & tegas */}
      <header className="sticky top-0 z-40 border-b border-white/15 bg-aletra-header text-white shadow-md shadow-teal-900/15">
        <div className="flex h-14 w-full items-center justify-between gap-2 px-3.5 sm:h-16 sm:px-6">
          <Link
            href={homeHref}
            className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-95 focus-visible:outline-none"
          >
            <BrandLogo />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle variant="header" showLabel />
            <Link
              href="/profil"
              className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 py-1 pl-1 pr-2.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/25 sm:min-h-[40px] sm:gap-2.5 sm:pl-1.5 sm:pr-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/25 text-[11px] font-bold tracking-wide text-white ring-1 ring-white/35">
                {getInitials(profile.full_name)}
              </span>
              <span className="hidden max-w-[150px] truncate font-semibold sm:inline">
                {profile.full_name}
              </span>
              <span className="max-w-[92px] truncate rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white sm:max-w-none">
                {roleLabel}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1">
        {/* Menu Samping Desktop (md ke atas) */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-3.5 py-6 dark:border-slate-800 dark:bg-slate-900/90 md:flex md:flex-col md:justify-between">
          <div>
            <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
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
                      "group flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150",
                      active
                        ? "bg-aletra-gradient text-white shadow-md shadow-teal-600/20"
                        : "text-slate-700 hover:bg-teal-50/80 hover:text-teal-900 dark:text-slate-300 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active
                          ? "text-white"
                          : "text-slate-500 group-hover:text-teal-700 dark:text-slate-400 dark:group-hover:text-teal-300"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 rounded-2xl border border-teal-200/80 bg-teal-50/60 p-3.5 dark:border-teal-500/25 dark:bg-teal-500/10">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Dealer Aletra Puri
              </span>
            </div>
            <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-600 dark:text-slate-400">
              Sistem pemantauan prospek &amp; kinerja cabang real-time.
            </p>
          </div>
        </aside>

        {/* Konten Utama */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto w-full max-w-[1360px] flex-1 px-3.5 py-4 pb-24 sm:px-7 sm:py-7 md:pb-10">
            {children}
          </main>
          <AppFooter className="hidden md:block" />
        </div>
      </div>

      {/* Footer di HP (di atas bottom nav) */}
      <div className="pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:hidden">
        <AppFooter />
      </div>

      {/* Menu Bawah Lainnya untuk Admin/SPV di HP */}
      {isManager && moreOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/60 backdrop-blur-sm md:hidden">
          <div className="rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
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
                        ? "border-teal-600 bg-teal-50/90 font-semibold text-teal-950 dark:border-teal-400/60 dark:bg-teal-500/20 dark:text-teal-200"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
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
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(15,23,42,0.07)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-[0_-6px_24px_rgba(0,0,0,0.45)] md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center gap-0.5 px-1.5">
          {(isManager ? managerMobilePrimary : SALES_NAV).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-all",
                  active
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5",
                    active
                      ? "text-teal-600 dark:text-teal-300"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}

          {isManager && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-all",
                managerMobileMore.some((i) => isActive(i.href))
                  ? "bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              )}
            >
              <Menu
                className={cn(
                  "h-5 w-5",
                  managerMobileMore.some((i) => isActive(i.href))
                    ? "text-teal-600 dark:text-teal-300"
                    : "text-slate-500 dark:text-slate-400"
                )}
              />
              <span>Lainnya</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
