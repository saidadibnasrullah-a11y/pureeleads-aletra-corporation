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

  const isActive = (href: string) => {
    if (href === "/prospek") {
      return pathname === "/prospek" || (pathname.startsWith("/prospek/") && pathname !== "/prospek/baru");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header gradasi hijau-teal */}
      <header className="sticky top-0 z-40 bg-aletra-gradient text-white shadow-sm">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
          <Link href={homeHref} className="flex items-center gap-3 focus-visible:outline-none">
            <BrandLogo />
          </Link>

          <div className="flex items-center">
            <Link
              href="/profil"
              className="flex min-h-[40px] items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              <UserCircle className="h-4 w-4 shrink-0" />
              <span className="hidden max-w-[160px] truncate sm:inline">
                {profile.full_name}
              </span>
              <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                {getProfileRoleLabel(profile.role, profile.job_title)}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1">
        {/* Menu Samping Laptop (md ke atas) */}
        <aside className="hidden w-60 shrink-0 border-r border-border bg-white/90 px-3 py-5 md:flex md:flex-col">
          <nav aria-label="Menu Utama" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-aletra-gradient text-white shadow-sm"
                      : "text-foreground/80 hover:bg-secondary hover:text-secondary-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Konten Utama */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 md:pb-8">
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
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/40 backdrop-blur-[1px] md:hidden">
          <div className="rounded-t-2xl border-t border-border bg-white p-4 pb-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                Menu Lainnya
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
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
                      "flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium",
                      active
                        ? "border-teal-500 bg-teal-50 text-teal-900"
                        : "border-border bg-white text-foreground hover:bg-muted"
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
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-white/95 backdrop-blur-md md:hidden"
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
                  "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition-colors",
                  active ? "text-teal-700" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-teal-600")} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {isManager && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition-colors",
                managerMobileMore.some((i) => isActive(i.href))
                  ? "text-teal-700"
                  : "text-muted-foreground hover:text-foreground"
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
