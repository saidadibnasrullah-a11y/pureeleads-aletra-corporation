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
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors",
        variant === "default" &&
          "border-teal-200/80 bg-teal-50/90 text-teal-900",
        variant === "outline" &&
          "border-slate-200/90 bg-slate-50/70 text-slate-700",
        variant === "danger" &&
          "border-red-200 bg-red-50 text-red-700",
        className
      )}
      {...props}
    />
  );
}
