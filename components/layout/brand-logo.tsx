"use client";

import Image from "next/image";
import { useState } from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-2.5 select-none">
      {!imgError ? (
        <Image
          src="/logo-aletra.png"
          alt="ALETRA"
          width={compact ? 96 : 118}
          height={compact ? 14 : 17}
          className="h-4 w-auto object-contain sm:h-[18px]"
          priority
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="text-base font-extrabold tracking-widest text-white">
          ALETRA
        </span>
      )}
      <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
        PureEleads
      </span>
    </div>
  );
}
