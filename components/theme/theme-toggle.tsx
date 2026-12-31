"use client";

import { Moon, Sun } from "lucide-react";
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
  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      aria-label={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
      aria-pressed={isDark}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80 active:scale-95",
        showLabel ? "h-9 px-3 text-xs font-semibold sm:h-10 sm:px-3.5" : "h-9 w-9 sm:h-10 sm:w-10",
        variant === "header" &&
          "border border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
        variant === "login" &&
          "border border-slate-900/15 bg-white/60 text-slate-800 shadow-sm backdrop-blur-md hover:bg-white/80 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/20",
        variant === "surface" &&
          "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-amber-300" />
      ) : (
        <Moon
          className={cn(
            "h-4 w-4 shrink-0",
            variant === "login" ? "text-teal-700 dark:text-white" : ""
          )}
        />
      )}
      {showLabel && (
        <span className="hidden sm:inline">
          {isDark ? "Terang" : "Gelap"}
        </span>
      )}
    </button>
  );
}
