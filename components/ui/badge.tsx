import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline" | "danger";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide transition-colors",
        variant === "default" &&
          "border-teal-300 bg-teal-100/90 text-teal-900 dark:border-teal-500/40 dark:bg-teal-500/20 dark:text-teal-200",
        variant === "outline" &&
          "border-slate-300 bg-slate-100/80 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200",
        variant === "danger" &&
          "border-red-300 bg-red-100 text-red-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200",
        className
      )}
      {...props}
    />
  );
}
