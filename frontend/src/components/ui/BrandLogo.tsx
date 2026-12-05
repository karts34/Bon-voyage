"use client";

import React, { useState } from "react";
import Link from "next/link";

type BrandLogoSize = "sm" | "md" | "lg" | "hero";

interface BrandLogoProps {
  compact?: boolean;
  size?: BrandLogoSize;
  showTagline?: boolean;
  href?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "h-11 sm:h-12 w-auto",
  md: "h-20 w-auto",
  lg: "h-24 sm:h-28 w-auto",
  hero: "h-36 sm:h-44 w-auto",
};

/**
 * Displays the official BON VOYAGE brand asset (/brand/bon-voyage-logo.png)
 * preserving its original aspect ratio, or the compact icon (/brand/bon-voyage-icon.png).
 * Falls back to a temporary text wordmark only if the image fails to load.
 */
export function BrandLogo({
  compact = false,
  size = "sm",
  showTagline = false,
  href = "/",
}: BrandLogoProps) {
  const [imgMissing, setImgMissing] = useState(false);
  const src = compact ? "/brand/bon-voyage-icon.png" : "/brand/bon-voyage-logo.png";

  const imgClass = compact
    ? "h-10 w-10 rounded-md object-contain"
    : `${SIZE_CLASSES[size]} object-contain rounded-md`;

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      {!imgMissing ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="BON VOYAGE — One Journey. Every Possibility."
          onError={() => setImgMissing(true)}
          className={imgClass}
        />
      ) : (
        <span className="inline-flex flex-col leading-none">
          <span
            className="font-heading font-extrabold tracking-wider bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(120deg, #F7F8FF 15%, #69B9FF 60%, #35D5F2 100%)",
              fontSize: compact ? "1.05rem" : "1.25rem",
            }}
          >
            {compact ? "BV" : "BON VOYAGE"}
          </span>
          {showTagline && !compact && (
            <span className="text-[11px] font-medium tracking-wide text-aurora-text-muted mt-1">
              One Journey. Every Possibility.
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:rounded-sm">
      {content}
    </Link>
  );
}
