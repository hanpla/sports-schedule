"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { getTeamMonogram } from "../utils";

export type TeamEmblemProps = {
  name: string;
  logoUrl: string | null;
  size?: number;
  className?: string;
};

/** Team crest image with an automatic 2-3 character monogram fallback when missing or broken. */
export function TeamEmblem({
  name,
  logoUrl,
  size = 24,
  className,
}: TeamEmblemProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const shouldShowImage = logoUrl !== null && failedLogoUrl !== logoUrl;

  const handleError = (): void => {
    if (logoUrl) {
      setFailedLogoUrl(logoUrl);
    }
  };

  if (!shouldShowImage) {
    return (
      <span
        aria-hidden="true"
        style={{ width: size, height: size }}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center rounded-full border border-border bg-surface-subtle text-[10px] font-semibold tracking-tight text-foreground",
          className,
        )}
      >
        {getTeamMonogram(name)}
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface",
        className,
      )}
    >
      <Image
        src={logoUrl}
        alt=""
        width={size}
        height={size}
        unoptimized
        onError={handleError}
        className="size-full object-contain"
      />
    </span>
  );
}
