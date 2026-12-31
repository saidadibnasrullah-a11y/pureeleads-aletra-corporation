"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils/cn";

export function ThemeToggle({
  variant = "header",
  showLabel = false,
  className,
}: {
  variant?: "header" | "surface" | "login";
  showLabel?: boolean;
  className?: string;
}) {
  const { theme, mounted, toggleTheme } = useTheme();
  const [pulseKey, setPulseKey] = useState(0);
  const isDark = mounted && theme === "dark";

  const handleToggle = () => {
    setPulseKey((k) => k + 1);
    toggleTheme();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      aria-label={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      aria-pressed={isDark}
      className={cn(
        "group inline-flex shrink-0 items-center gap-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80 active:scale-[0.96]",
        showLabel ? "p-1 sm:pr-3" : "p-1",
        variant === "header" &&
          "border border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
        variant === "login" &&
          "border border-slate-900/15 bg-white/60 text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/20",
        variant === "surface" &&
          "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
        className
      )}
    >
      {/* Lintasan saklar animasi Siang / Malam */}
      <span
        className={cn(
          "relative flex h-7 w-[54px] shrink-0 items-center rounded-full p-0.5 transition-all duration-500 ease-out",
          isDark
            ? "border border-teal-400/40 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]"
            : "border border-white/60 bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-200 shadow-[inset_0_2px_6px_rgba(14,116,144,0.28)]"
        )}
      >
        {/* Bintang berkelip (muncul di Mode Gelap) */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 overflow-hidden rounded-full transition-opacity duration-500",
            isDark ? "opacity-100" : "opacity-0"
          )}
        >
          <span className="animate-twinkle absolute left-2 top-1.5 h-1 w-1 rounded-full bg-amber-200 shadow-[0_0_4px_#fde68a]" />
          <span className="animate-twinkle-delay absolute left-4 top-4 h-1 w-1 rounded-full bg-cyan-200 shadow-[0_0_4px_#a5f3fc]" />
          <span className="animate-twinkle absolute left-5 top-1.5 h-0.5 w-0.5 rounded-full bg-white" />
        </span>

        {/* Awan lembut (muncul di Mode Terang) */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 overflow-hidden rounded-full transition-all duration-500",
            isDark ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
          )}
        >
          <span className="absolute right-1.5 top-2 h-2 w-4 rounded-full bg-white/85 blur-[0.3px]" />
          <span className="absolute right-3.5 top-3.5 h-1.5 w-3 rounded-full bg-white/75" />
        </span>

        {/* Bola saklar meluncur dengan efek pegas + rotasi ikon */}
        <span
          className={cn(
            "ease-spring relative z-10 flex h-5 w-5 items-center justify-center rounded-full transition-all duration-500",
            isDark
              ? "translate-x-[28px] bg-gradient-to-br from-slate-100 via-cyan-100 to-teal-200 shadow-[0_0_12px_rgba(94,234,212,0.8)]"
              : "translate-x-0 bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 shadow-[0_0_12px_rgba(251,191,36,0.85)]"
          )}
        >
          {/* Efek riak cahaya saat diklik */}
          {pulseKey > 0 && (
            <span
              key={pulseKey}
              aria-hidden="true"
              className={cn(
                "animate-toggle-ring pointer-events-none absolute inset-0 rounded-full border-2",
                isDark ? "border-teal-300" : "border-amber-300"
              )}
            />
          )}

          {/* Ikon Matahari (berputar masuk/keluar) */}
          <Sun
            className={cn(
              "absolute h-3.5 w-3.5 text-amber-950 transition-all duration-500 ease-out",
              isDark
                ? "rotate-180 scale-0 opacity-0"
                : "animate-sun-spin rotate-0 scale-100 opacity-100"
            )}
          />

          {/* Ikon Bulan (berputar masuk/keluar) */}
          <Moon
            className={cn(
              "absolute h-3.5 w-3.5 text-indigo-950 transition-all duration-500 ease-out",
              isDark
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-180 scale-0 opacity-0"
            )}
          />
        </span>
      </span>

      {showLabel && (
        <span className="hidden text-xs font-semibold tracking-wide sm:inline">
          {isDark ? "Gelap" : "Terang"}
        </span>
      )}
    </button>
  );
}
