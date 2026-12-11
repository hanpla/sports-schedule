import type { LeagueCode, Sport } from "@/lib/db/schema";
import { LEAGUES_BY_SPORT } from "./constants";
import type {
  LeagueFilterValue,
  LiveMatchPatch,
  MatchCardItem,
} from "./types";

/** 10-minute window before scheduled kickoff for conditional live polling (FR-06). */
export const LIVE_PRE_KICKOFF_WINDOW_MS = 10 * 60 * 1000;

/** 3-hour window after scheduled kickoff keeping delayed or rolled-back SCHEDULED matches polling. */
export const LIVE_POST_KICKOFF_WINDOW_MS = 3 * 60 * 60 * 1000;

/**
 * Returns true if the match is currently LIVE or scheduled within -10m through +3h of kickoff.
 */
export const isMatchLiveOrImminent = (
  match: Pick<MatchCardItem, "status" | "startTimeIso">,
  nowMs: number = Date.now(),
): boolean => {
  if (match.status === "LIVE") {
    return true;
  }

  if (match.status !== "SCHEDULED") {
    return false;
  }

  const startMs = Date.parse(match.startTimeIso);
  if (Number.isNaN(startMs)) {
    return false;
  }

  return (
    nowMs >= startMs - LIVE_PRE_KICKOFF_WINDOW_MS &&
    nowMs <= startMs + LIVE_POST_KICKOFF_WINDOW_MS
  );
};

/**
 * Applies live score/status patches onto base matches without regressing newer RSC snapshots.
 */
export const mergeLivePatches = (
  matches: MatchCardItem[],
  patches: LiveMatchPatch[],
): MatchCardItem[] => {
  if (patches.length === 0) {
    return matches;
  }

  const patchById = new Map<string, LiveMatchPatch>();
  for (const patch of patches) {
    patchById.set(patch.id, patch);
  }

  let hasAnyChange = false;
  const next = matches.map((match) => {
    const patch = patchById.get(match.id);
    if (!patch) {
      return match;
    }

    const baseUpdatedMs = Date.parse(match.updatedAtIso);
    const patchUpdatedMs = Date.parse(patch.updatedAtIso);
    if (
      !Number.isNaN(baseUpdatedMs) &&
      !Number.isNaN(patchUpdatedMs) &&
      patchUpdatedMs < baseUpdatedMs
    ) {
      return match;
    }

    const isSame =
      match.homeScore === patch.homeScore &&
      match.awayScore === patch.awayScore &&
      match.status === patch.status &&
      match.statusDetail === patch.statusDetail &&
      match.updatedAtIso === patch.updatedAtIso;
    if (isSame) {
      return match;
    }

    hasAnyChange = true;
    return {
      ...match,
      homeScore: patch.homeScore,
      awayScore: patch.awayScore,
      status: patch.status,
      statusDetail: patch.statusDetail,
      updatedAtIso: patch.updatedAtIso,
    };
  });

  return hasAnyChange ? next : matches;
};

/**
 * Groups matches by `matchDateKst` while preserving input ordering.
 */
export const groupMatchesByDate = (
  matches: MatchCardItem[],
): Array<{ date: string; matches: MatchCardItem[] }> => {
  const grouped = new Map<string, MatchCardItem[]>();

  for (const match of matches) {
    const existing = grouped.get(match.matchDateKst);
    if (existing) {
      existing.push(match);
    } else {
      grouped.set(match.matchDateKst, [match]);
    }
  }

  return Array.from(grouped.entries()).map(([date, dateMatches]) => ({
    date,
    matches: dateMatches,
  }));
};

export type LeagueMatchGroup = {
  leagueCode: LeagueCode;
  leagueName: string;
  leagueLogoUrl: string | null;
  matches: MatchCardItem[];
};

/**
 * Groups matches by `leagueCode` while preserving order of first appearance.
 */
export const groupMatchesByLeague = (
  matches: MatchCardItem[],
): LeagueMatchGroup[] => {
  const grouped = new Map<LeagueCode, LeagueMatchGroup>();

  for (const match of matches) {
    const existing = grouped.get(match.leagueCode);
    if (existing) {
      existing.matches.push(match);
    } else {
      grouped.set(match.leagueCode, {
        leagueCode: match.leagueCode,
        leagueName: match.leagueName,
        leagueLogoUrl: match.leagueLogoUrl,
        matches: [match],
      });
    }
  }

  return Array.from(grouped.values());
};

/**
 * Returns the latest `updatedAtIso` across a list of matches, or null if empty.
 */
export const getLatestUpdatedAtIso = (
  matches: MatchCardItem[],
): string | null => {
  let latestIso: string | null = null;
  let latestMs = Number.NEGATIVE_INFINITY;

  for (const match of matches) {
    const parsedMs = Date.parse(match.updatedAtIso);
    if (!Number.isNaN(parsedMs) && parsedMs > latestMs) {
      latestMs = parsedMs;
      latestIso = match.updatedAtIso;
    }
  }

  return latestIso;
};

/**
 * Parses a raw query string league parameter into a valid filter for the given sport.
 */
export const parseLeagueFilterForSport = (
  sport: Sport,
  raw: string | undefined,
): LeagueFilterValue => {
  if (!raw || raw === "all") {
    return "all";
  }

  const matched = LEAGUES_BY_SPORT[sport].find((league) => league.code === raw);
  return matched ? matched.code : "all";
};

/**
 * Builds a concise 2-3 character monogram fallback for team emblems.
 */
export const getTeamMonogram = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed) {
    return "?";
  }

  if (trimmed.toUpperCase() === "TBD") {
    return "TBD";
  }

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const initials = parts
      .slice(0, 3)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toUpperCase();
    if (initials.length >= 2) {
      return initials;
    }
  }

  return Array.from(trimmed).slice(0, 3).join("").toUpperCase();
};
