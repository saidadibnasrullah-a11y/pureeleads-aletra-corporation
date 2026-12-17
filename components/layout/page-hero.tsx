import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function PageHero({
  icon,
  title,
  description,
  badge,
  backHref,
  backLabel,
  actions,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  badge?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-aletra-header p-5 text-white shadow-lg shadow-teal-950/15 sm:px-6 sm:py-5",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-emerald-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl"
      />

      <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-2">
          {backHref && backLabel && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
          )}

          <div className="flex items-start gap-3.5 sm:items-center">
            {icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/25 via-teal-400/20 to-cyan-400/25 text-emerald-100 shadow-inner ring-1 ring-white/25 backdrop-blur-md">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {title}
                </h1>
                {badge && (
                  <span className="inline-flex items-center rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-100 backdrop-blur-sm">
                    {badge}
                  </span>
                )}
              </div>
              {description && (
                <p className="mt-0.5 text-xs leading-relaxed text-teal-100/80 sm:text-sm">
                  {description}
                </p>
              )}
            </div>
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
