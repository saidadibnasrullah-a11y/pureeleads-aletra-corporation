"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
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

const SIDEBAR_STORAGE_KEY = "pureeleads-sidebar-collapsed";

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isManager = isManagerRole(profile.role);
  const managerNav = getManagerNav(isAdminRole(profile.role));
  const managerMobilePrimary = managerNav.slice(0, 4);
  const managerMobileMore = managerNav.slice(4);

  const navItems = isManager ? managerNav : SALES_NAV;
  const homeHref = getRoleHomePath(profile.role);
  const roleLabel = getProfileRoleLabel(profile.role, profile.job_title);

  // Pulihkan status lipat sidebar desktop dari localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // Abaikan jika localStorage diblokir
    }
  }, []);

  // Tutup drawer mobile saat pindah halaman
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);

  // Tutup drawer mobile dengan tombol Escape & kunci scroll background
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileSidebarOpen]);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan jika localStorage diblokir
      }
      return next;
    });
  };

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
        <div className="flex h-14 w-full items-center justify-between gap-2 px-3 sm:h-16 sm:px-5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            {/* Tombol buka Sidebar di HP (< md) */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              aria-expanded={mobileSidebarOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/25 active:scale-95 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Tombol lipat/buka Sidebar di Desktop (md+) */}
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              aria-label={
                sidebarCollapsed ? "Perlebar sidebar" : "Lipat sidebar"
              }
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? "Perlebar Sidebar" : "Lipat Sidebar"}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/25 active:scale-95 md:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4 transition-transform duration-300" />
              ) : (
                <PanelLeftClose className="h-4 w-4 transition-transform duration-300" />
              )}
            </button>

            <Link
              href={homeHref}
              className="flex min-w-0 items-center gap-2 transition-opacity hover:opacity-95 focus-visible:outline-none"
            >
              <BrandLogo />
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle variant="header" showLabel />
            <Link
              href="/profil"
              className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 py-1 pl-1 pr-2 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/25 sm:min-h-[40px] sm:gap-2.5 sm:pl-1.5 sm:pr-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/25 text-[11px] font-bold tracking-wide text-white ring-1 ring-white/35">
                {getInitials(profile.full_name)}
              </span>
              <span className="hidden max-w-[150px] truncate font-semibold sm:inline">
                {profile.full_name}
              </span>
              <span className="hidden max-w-[92px] truncate rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white sm:inline sm:max-w-none">
                {roleLabel}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1">
        {/* Sidebar Desktop Animasi (Lipat ↔ Lebar + Tooltip + Hover Slide) */}
        <aside
          aria-label="Sidebar Menu Utama"
          className={cn(
            "relative hidden shrink-0 border-r border-slate-200 bg-white/95 backdrop-blur-md transition-[width] duration-300 ease-out dark:border-slate-800 dark:bg-slate-900/95 md:sticky md:top-16 md:flex md:h-[calc(100vh-4rem)] md:flex-col md:justify-between",
            sidebarCollapsed ? "w-[78px] px-2.5 py-5" : "w-64 px-3.5 py-5"
          )}
        >
          {/* Tombol bulat animasi di tepi sidebar */}
          <button
            type="button"
            onClick={toggleDesktopSidebar}
            aria-label={sidebarCollapsed ? "Perlebar sidebar" : "Lipat sidebar"}
            title={sidebarCollapsed ? "Perlebar Sidebar" : "Lipat Sidebar"}
            className="ease-spring absolute -right-3.5 top-6 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition-all duration-300 hover:scale-110 hover:border-teal-400 hover:text-teal-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-teal-300"
          >
            <ChevronLeft
              className={cn(
                "ease-spring h-4 w-4 transition-transform duration-300",
                sidebarCollapsed && "rotate-180"
              )}
            />
          </button>

          <div
            className={cn(
              "min-h-0 flex-1",
              sidebarCollapsed ? "overflow-visible" : "overflow-y-auto pr-0.5"
            )}
          >
            <div
              className={cn(
                "mb-3 flex items-center overflow-hidden transition-all duration-300",
                sidebarCollapsed ? "justify-center px-0" : "justify-between px-3"
              )}
            >
              <p
                className={cn(
                  "whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 transition-all duration-300 dark:text-slate-400",
                  sidebarCollapsed
                    ? "w-0 opacity-0"
                    : "w-auto opacity-100"
                )}
              >
                Menu Utama
              </p>
              {sidebarCollapsed && (
                <span className="h-1 w-6 rounded-full bg-slate-200 dark:bg-slate-700" />
              )}
            </div>

            <nav aria-label="Menu Utama" className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group relative flex min-h-[44px] items-center rounded-xl text-sm font-semibold transition-all duration-200 ease-out",
                      sidebarCollapsed
                        ? "justify-center px-0"
                        : "gap-3 px-3.5 py-2.5",
                      active
                        ? "bg-aletra-gradient text-white shadow-md shadow-teal-600/25"
                        : "text-slate-700 hover:bg-teal-50/90 hover:text-teal-900 dark:text-slate-300 dark:hover:bg-teal-500/15 dark:hover:text-teal-200",
                      !active && !sidebarCollapsed && "hover:translate-x-1"
                    )}
                  >
                    {/* Indikator aktif di sisi kiri */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "ease-spring absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-white/95 transition-all duration-300",
                        active
                          ? "scale-y-100 opacity-100"
                          : "scale-y-0 opacity-0"
                      )}
                    />

                    <Icon
                      className={cn(
                        "ease-spring h-[18px] w-[18px] shrink-0 transition-transform duration-200",
                        active
                          ? "scale-105 text-white"
                          : "text-slate-500 group-hover:scale-110 group-hover:text-teal-700 dark:text-slate-400 dark:group-hover:text-teal-300"
                      )}
                    />

                    {/* Label menu dengan transisi halus saat lipat/buka */}
                    <span
                      className={cn(
                        "truncate whitespace-nowrap transition-all duration-200",
                        sidebarCollapsed
                          ? "pointer-events-none w-0 -translate-x-2 opacity-0"
                          : "flex-1 translate-x-0 opacity-100"
                      )}
                    >
                      {item.label}
                    </span>

                    {!sidebarCollapsed && !active && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-teal-600/70 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 dark:text-teal-300" />
                    )}

                    {/* Tooltip melayang saat sidebar dilipat */}
                    {sidebarCollapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg -translate-x-1 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 dark:border-slate-700 dark:bg-slate-800"
                      >
                        {item.label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Kartu info cabang di bawah sidebar */}
          <div
            className={cn(
              "mt-4 overflow-hidden rounded-2xl border border-teal-200/80 bg-teal-50/60 transition-all duration-300 dark:border-teal-500/25 dark:bg-teal-500/10",
              sidebarCollapsed ? "p-2.5" : "p-3.5"
            )}
          >
            <div
              className={cn(
                "flex items-center",
                sidebarCollapsed ? "justify-center" : "gap-2"
              )}
            >
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              {!sidebarCollapsed && (
                <span className="truncate text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Dealer Aletra Puri
                </span>
              )}
            </div>
            {!sidebarCollapsed && (
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                Sistem pemantauan prospek &amp; kinerja cabang real-time.
              </p>
            )}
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

      {/* Sidebar Drawer Animasi untuk HP (< md) */}
      <div
        aria-hidden={!mobileSidebarOpen}
        className={cn(
          "fixed inset-0 z-50 md:hidden",
          mobileSidebarOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        {/* Backdrop blur fade-in / fade-out */}
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className={cn(
            "absolute inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity duration-300",
            mobileSidebarOpen ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Panel Sidebar slide-in dari kiri */}
        <aside
          aria-label="Sidebar Menu Mobile"
          className={cn(
            "relative flex h-full w-[280px] max-w-[82vw] flex-col justify-between border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out dark:border-slate-800 dark:bg-slate-900",
            mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Header Drawer */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/15 bg-aletra-header px-4 text-white">
              <BrandLogo compact />
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Tutup sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ringkasan profil di dalam drawer */}
            <div className="border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800">
              <Link
                href="/profil"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 transition hover:bg-teal-50/70 dark:bg-slate-800/70 dark:hover:bg-teal-500/15"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-aletra-gradient text-xs font-bold text-white shadow-sm">
                  {getInitials(profile.full_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {profile.full_name}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                    {roleLabel}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            </div>

            {/* Daftar Menu dengan Staggered Entrance Animation */}
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                Menu Utama
              </p>
              <nav aria-label="Navigasi Sidebar Mobile" className="space-y-1.5">
                {navItems.map((item, idx) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileSidebarOpen(false)}
                      style={{
                        transitionDelay: mobileSidebarOpen
                          ? `${idx * 35}ms`
                          : "0ms",
                      }}
                      className={cn(
                        "group relative flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-300 ease-out",
                        mobileSidebarOpen
                          ? "translate-x-0 opacity-100"
                          : "-translate-x-4 opacity-0",
                        active
                          ? "bg-aletra-gradient text-white shadow-md shadow-teal-600/25"
                          : "text-slate-700 hover:bg-teal-50/80 hover:text-teal-900 dark:text-slate-200 dark:hover:bg-teal-500/15 dark:hover:text-teal-200"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-white/95 transition-transform duration-300",
                          active ? "scale-y-100" : "scale-y-0"
                        )}
                      />
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-white"
                            : "text-slate-500 dark:text-slate-400"
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-white/90" : "text-slate-400"
                        )}
                      />
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Footer info cabang di bawah drawer */}
          <div className="shrink-0 border-t border-slate-200/80 p-3.5 dark:border-slate-800">
            <div className="rounded-2xl border border-teal-200/80 bg-teal-50/60 p-3 dark:border-teal-500/25 dark:bg-teal-500/10">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Dealer Aletra Puri
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                Sistem pemantauan prospek &amp; kinerja cabang real-time.
              </p>
            </div>
          </div>
        </aside>
      </div>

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
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-all active:scale-95",
                  active
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-transform duration-200",
                    active
                      ? "scale-110 text-teal-600 dark:text-teal-300"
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
              onClick={() => setMobileSidebarOpen(true)}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-all active:scale-95",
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
              <span>Menu</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
