import "server-only";
import { revalidateTag } from "next/cache";
import { getKstWeekDates } from "@/lib/date";
import type { Sport } from "@/lib/db/schema";
import type { ChangedMatchTarget } from "../types";

/**
 * Computes deduplicated Next.js cache tags from changed match targets
 * and invalidates `"matches-live"` immediately (`{ expire: 0 }`) while marking
 * remaining tags stale-while-revalidate (`"max"`).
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

    if (target.sport === "football") {
      tags.add(`matches-football-${target.matchDateKst}`);
      tags.add(`matches-football-${target.matchMonthKst}`);
      if (target.isCalendarChanged) {
        tags.add(`matches-football-calendar-${target.matchMonthKst}`);
      }
    } else if (target.sport === "lol") {
      tags.add(`matches-lol-${target.matchMonthKst}`);
    }
  }

  for (const sport of affectedSports) {
    tags.add(`matches-next-${sport}`);
  }

  return Array.from(tags);
};

export const revalidateChangedMatches = (
  targets: ChangedMatchTarget[],
): string[] => {
  const tags = computeRevalidationTags(targets);
  for (const tag of tags) {
    revalidateTag(tag, tag === "matches-live" ? { expire: 0 } : "max");
  }
  return tags;
};
