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
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide transition-colors",
        variant === "default" &&
          "bg-teal-100/85 text-teal-900 dark:bg-teal-500/15 dark:text-teal-300",
        variant === "outline" &&
          "bg-slate-100 text-slate-700 dark:bg-white/[0.07] dark:text-slate-200",
        variant === "danger" &&
          "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
        className
      )}
      {...props}
    />
  );
}
