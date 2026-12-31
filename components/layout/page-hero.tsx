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
        "relative overflow-hidden rounded-2xl bg-aletra-header p-4 text-white shadow-lg shadow-teal-900/15 dark:border dark:border-white/[0.08] dark:shadow-black/40 sm:px-6 sm:py-5",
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

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          {backHref && backLabel && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
          )}

          <div className="flex items-start gap-3 sm:items-center sm:gap-3.5">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm ring-1 ring-white/30 backdrop-blur-md sm:h-11 sm:w-11 sm:rounded-2xl">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold leading-snug tracking-tight text-white sm:text-2xl">
                  {title}
                </h1>
                {badge && (
                  <span className="inline-flex items-center rounded-full border border-white/35 bg-white/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-sm">
                    {badge}
                  </span>
                )}
              </div>
              {description && (
                <p className="mt-0.5 text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
                  {description}
                </p>
              )}
            </div>
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
