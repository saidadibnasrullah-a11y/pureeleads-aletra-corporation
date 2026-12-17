"use client";

import Image from "next/image";
import { useState } from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-3 select-none">
      {!imgError ? (
        <Image
          src="/logo-aletra.png"
          alt="ALETRA"
          width={compact ? 94 : 114}
          height={compact ? 14 : 16}
          className="h-3.5 w-auto object-contain sm:h-4"
          priority
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="text-base font-extrabold tracking-[0.2em] text-white">
          ALETRA
        </span>
      )}
      <span className="h-4 w-px bg-white/20" aria-hidden="true" />
      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-teal-50 backdrop-blur-sm">
        PureEleads
      </span>
    </div>
  );
}
