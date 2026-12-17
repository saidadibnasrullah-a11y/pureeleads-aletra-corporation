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
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        variant === "default" &&
          "border-teal-200 bg-teal-50 text-teal-800",
        variant === "outline" &&
          "border-border bg-white text-foreground",
        variant === "danger" &&
          "border-red-300 bg-red-50 text-red-700",
        className
      )}
      {...props}
    />
  );
}
