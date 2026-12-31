"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const [aletraError, setAletraError] = useState(false);

  return (
    <div className="flex min-w-0 items-center gap-2 select-none sm:gap-2.5">
      {!aletraError ? (
        <Image
          src="/logo-aletra.png"
          alt="ALETRA"
          width={compact ? 94 : 114}
          height={compact ? 14 : 16}
          className={cn(
            "w-auto shrink-0 object-contain",
            compact ? "h-3 sm:h-3.5" : "h-3.5 sm:h-4"
          )}
          priority
          onError={() => setAletraError(true)}
        />
      ) : (
        <span className="shrink-0 text-sm font-extrabold tracking-[0.18em] text-white sm:text-base">
          ALETRA
        </span>
      )}

      <span
        className={cn(
          "w-px shrink-0 bg-white/35",
          compact ? "h-3.5" : "h-4 sm:h-5"
        )}
        aria-hidden="true"
      />

      {/* Logo PureeLeads — Shortmark "Puree" di layar sempit, Wordmark penuh "PureeLeads" di layar sm+ */}
      <span
        className={cn(
          "inline-flex shrink-0 items-center rounded-full border border-white/80 bg-white/95 shadow-sm transition-colors duration-200 dark:border-white/20 dark:bg-slate-950/75 dark:shadow-black/30",
          compact ? "px-2 py-1" : "px-2 py-1 sm:px-3 sm:py-1.5"
        )}
      >
        {/* Mobile (< sm): Shortmark "Puree" yang ringkas & tajam */}
        {!compact && (
          <>
            <Image
              src="/puree-shortmark-light.svg"
              alt="PureeLeads"
              width={48}
              height={14}
              unoptimized
              priority
              className="block h-3.5 w-auto shrink-0 object-contain dark:hidden sm:hidden"
            />
            <Image
              src="/puree-shortmark-dark.svg"
              alt="PureeLeads"
              width={48}
              height={14}
              unoptimized
              priority
              className="hidden h-3.5 w-auto shrink-0 object-contain dark:block sm:hidden dark:sm:hidden"
            />
          </>
        )}

        {/* Desktop & Compact: Wordmark penuh "PureeLeads" */}
        <Image
          src="/pureeleads-logo-light.svg"
          alt="PureeLeads"
          width={compact ? 88 : 108}
          height={compact ? 13 : 16}
          unoptimized
          priority
          className={cn(
            "w-auto shrink-0 object-contain",
            compact
              ? "block h-3 dark:hidden sm:h-3.5"
              : "hidden h-[16px] sm:block dark:sm:hidden"
          )}
        />
        <Image
          src="/pureeleads-logo-dark.svg"
          alt="PureeLeads"
          width={compact ? 88 : 108}
          height={compact ? 13 : 16}
          unoptimized
          priority
          className={cn(
            "w-auto shrink-0 object-contain",
            compact
              ? "hidden h-3 dark:block sm:h-3.5"
              : "hidden h-[16px] dark:sm:block"
          )}
        />
      </span>
    </div>
  );
}
