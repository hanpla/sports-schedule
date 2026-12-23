import "server-only";
import { revalidateTag } from "next/cache";
import { getKstWeekDates } from "@/lib/date";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import type { ChangedMatchTarget } from "../types";

/**
 * Computes deduplicated Next.js cache tags from changed match targets.
 */
export const computeRevalidationTags = (
  targets: ChangedMatchTarget[],
): string[] => {
  if (targets.length === 0) {
    return [];
  }

  const weekDateSet = new Set(getKstWeekDates());
  const tags = new Set<string>(["matches-live"]);
  const affectedSports = new Set<Sport>();

  for (const target of targets) {
    affectedSports.add(target.sport);

    if (target.isFeatured) {
      tags.add("matches-featured");
    }

    if (weekDateSet.has(target.matchDateKst)) {
      tags.add("matches-week");
      tags.add(`matches-${target.matchDateKst}`);
    }

    tags.add(`matches-${target.sport}-${target.matchMonthKst}`);
  }

  for (const sport of affectedSports) {
    tags.add(`matches-next-${sport}`);
  }

  return Array.from(tags);
};

/**
 * Revalidates cache tags for changed match targets.
 * Expires all tags immediately (`{ expire: 0 }`) when `shouldExpireImmediately` is true;
 * otherwise expires `"matches-live"` immediately and marks remaining tags SWR (`"max"`).
 */
export const revalidateChangedMatches = (
  targets: ChangedMatchTarget[],
  options?: { shouldExpireImmediately?: boolean },
): string[] => {
  const shouldExpireImmediately = options?.shouldExpireImmediately ?? false;
  const tags = computeRevalidationTags(targets);
  for (const tag of tags) {
    const profile =
      shouldExpireImmediately || tag === "matches-live" ? { expire: 0 } : "max";
    revalidateTag(tag, profile);
  }
  return tags;
};

/**
 * Revalidates cache tags for updated football league standings.
 */
export const revalidateFootballStandings = (
  leagueCodes: readonly LeagueCode[],
  options?: { shouldExpireImmediately?: boolean },
): string[] => {
  if (leagueCodes.length === 0) {
    return [];
  }

  const shouldExpireImmediately = options?.shouldExpireImmediately ?? false;
  const profile = shouldExpireImmediately ? { expire: 0 } : "max";
  const tags = Array.from(
    new Set([
      "standings-football",
      ...leagueCodes.map((leagueCode) => `standings-football-${leagueCode}`),
    ]),
  );

  for (const tag of tags) {
    revalidateTag(tag, profile);
  }

  return tags;
};
