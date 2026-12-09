"use client";

import Image from "next/image";
import { useState } from "react";
import type { LeagueCode } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { LEAGUE_BY_CODE } from "../constants";

export type LeagueEmblemProps = {
  leagueCode: LeagueCode;
  leagueName: string;
  logoUrl: string | null;
  size?: number;
  className?: string;
};

/** League emblem with a crisp scoreboard monogram badge for leagues without external logos (e.g. EWC). */
export function LeagueEmblem({
  leagueCode,
  leagueName,
  logoUrl,
  size = 18,
  className,
}: LeagueEmblemProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const meta = LEAGUE_BY_CODE[leagueCode];
  const shouldShowImage =
    meta.hasExternalLogo && logoUrl !== null && failedLogoUrl !== logoUrl;

  const handleError = (): void => {
    if (logoUrl) {
      setFailedLogoUrl(logoUrl);
    }
  };

  if (!shouldShowImage) {
    const isEwc = leagueCode === "ewc";
    const badgeLabel = isEwc
      ? "EWC"
      : Array.from(leagueName).slice(0, 3).join("").toUpperCase();

    return (
      <span
        aria-hidden="true"
        style={{ minWidth: size, height: size }}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center rounded px-1 text-[10px] font-bold leading-none tracking-tight",
          isEwc
            ? "border border-border bg-surface-subtle text-lol"
            : "border border-border bg-surface-subtle text-foreground",
          className,
        )}
      >
        {badgeLabel}
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm",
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
