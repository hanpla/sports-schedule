"use client";

import Image from "next/image";
import { memo, useState, type ReactNode } from "react";
import type { LeagueCode } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { LEAGUE_BY_CODE } from "../constants";
import { getTeamMonogram } from "../utils";

type EmblemImageProps = {
  logoUrl: string | null;
  size: number;
  wrapperClassName: string;
  fallback: ReactNode;
};

function EmblemImage({
  logoUrl,
  size,
  wrapperClassName,
  fallback,
}: EmblemImageProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const shouldShowImage = logoUrl !== null && failedLogoUrl !== logoUrl;

  const handleError = (): void => {
    if (logoUrl) {
      setFailedLogoUrl(logoUrl);
    }
  };

  if (!shouldShowImage) {
    return fallback;
  }

  return (
    <span style={{ width: size, height: size }} className={wrapperClassName}>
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

export type TeamEmblemProps = {
  name: string;
  logoUrl: string | null;
  size?: number;
  className?: string;
};

/** Team crest image with an automatic 2-3 character monogram fallback when missing or broken. */
export const TeamEmblem = memo(function TeamEmblem({
  name,
  logoUrl,
  size = 24,
  className,
}: TeamEmblemProps) {
  const fallback = (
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

  return (
    <EmblemImage
      logoUrl={logoUrl}
      size={size}
      wrapperClassName={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface",
        className,
      )}
      fallback={fallback}
    />
  );
});

export type LeagueEmblemProps = {
  leagueCode: LeagueCode;
  leagueName: string;
  logoUrl: string | null;
  size?: number;
  className?: string;
};

/** League emblem with a crisp scoreboard monogram badge for leagues without external logos (e.g. EWC). */
export const LeagueEmblem = memo(function LeagueEmblem({
  leagueCode,
  leagueName,
  logoUrl,
  size = 18,
  className,
}: LeagueEmblemProps) {
  const meta = LEAGUE_BY_CODE[leagueCode];
  const effectiveLogoUrl = meta.hasExternalLogo ? logoUrl : null;
  const isEwc = leagueCode === "ewc";
  const badgeLabel = isEwc
    ? "EWC"
    : Array.from(leagueName).slice(0, 3).join("").toUpperCase();

  const fallback = (
    <span
      aria-hidden="true"
      style={{ minWidth: size, height: size }}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded border border-border bg-surface-subtle px-1 text-[10px] font-bold leading-none tracking-tight",
        isEwc ? "text-lol" : "text-foreground",
        className,
      )}
    >
      {badgeLabel}
    </span>
  );

  return (
    <EmblemImage
      logoUrl={effectiveLogoUrl}
      size={size}
      wrapperClassName={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm",
        className,
      )}
      fallback={fallback}
    />
  );
});
