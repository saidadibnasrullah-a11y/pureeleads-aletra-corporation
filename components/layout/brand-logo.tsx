"use client";

import Image from "next/image";
import { useState } from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex min-w-0 items-center gap-2 select-none sm:gap-3">
      {!imgError ? (
        <Image
          src="/logo-aletra.png"
          alt="ALETRA"
          width={compact ? 94 : 114}
          height={compact ? 14 : 16}
          className="h-3.5 w-auto shrink-0 object-contain sm:h-4"
          priority
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="shrink-0 text-sm font-extrabold tracking-[0.18em] text-white sm:text-base">
          ALETRA
        </span>
      )}
      <span className="h-3.5 w-px shrink-0 bg-white/30 sm:h-4" aria-hidden="true" />
      <span className="inline-flex shrink-0 items-center rounded-full border border-white/25 bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-white backdrop-blur-sm sm:px-2.5 sm:text-[10px]">
        PureEleads
      </span>
    </div>
  );
}
