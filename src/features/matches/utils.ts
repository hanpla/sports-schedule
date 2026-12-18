import { getKstWeekdayLabel } from "@/lib/date";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import { LEAGUES_BY_SPORT } from "@/lib/sports";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
  LiveMatchPatch,
  MatchCardItem,
  NearestMatchHint,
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

export const getSingleSearchParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

export const buildFootballHref = (
  date: string,
  league: LeagueFilterValue,
): string => `/football?date=${date}&league=${league}`;

/**
 * Aggregates non-canceled football match counts and live flags per KST date from loaded matches.
 */
export const buildFootballCalendarByDate = (
  matches: readonly MatchCardItem[],
  selectedLeague: LeagueFilterValue,
): Record<string, FootballCalendarDaySummary> => {
  const summaryByDate: Record<string, FootballCalendarDaySummary> = {};

  for (const match of matches) {
    if (match.status === "CANCELED") {
      continue;
    }
    if (selectedLeague !== "all" && match.leagueCode !== selectedLeague) {
      continue;
    }

    const existing = summaryByDate[match.matchDateKst];
    if (existing) {
      existing.count += 1;
      if (match.status === "LIVE") {
        existing.hasLive = true;
      }
    } else {
      summaryByDate[match.matchDateKst] = {
        date: match.matchDateKst,
        count: 1,
        hasLive: match.status === "LIVE",
      };
    }
  }

  return summaryByDate;
};

/**
 * Finds the nearest upcoming (or latest past) non-canceled match hint within loaded matches.
 */
export const findNearestMatchHintInMatches = (
  matches: readonly MatchCardItem[],
  referenceDateKst: string,
  selectedLeague: LeagueFilterValue,
): NearestMatchHint | null => {
  let nextDate: string | null = null;
  let latestDate: string | null = null;

  for (const match of matches) {
    if (match.status === "CANCELED") {
      continue;
    }
    if (selectedLeague !== "all" && match.leagueCode !== selectedLeague) {
      continue;
    }

    const { matchDateKst } = match;
    if (matchDateKst > referenceDateKst) {
      if (nextDate === null || matchDateKst < nextDate) {
        nextDate = matchDateKst;
      }
    } else if (matchDateKst < referenceDateKst) {
      if (latestDate === null || matchDateKst > latestDate) {
        latestDate = matchDateKst;
      }
    }
  }

  if (nextDate) {
    return {
      direction: "next",
      matchDateKst: nextDate,
      matchMonthKst: nextDate.slice(0, 7),
    };
  }

  if (latestDate) {
    return {
      direction: "latest",
      matchDateKst: latestDate,
      matchMonthKst: latestDate.slice(0, 7),
    };
  }

  return null;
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

/**
 * Formats a YYYY-MM-DD KST date string into compact `MM/DD (요일)` display text.
 */
export const formatCompactKstDate = (matchDateKst: string): string => {
  const monthDay = `${matchDateKst.slice(5, 7)}/${matchDateKst.slice(8, 10)}`;
  const weekday = getKstWeekdayLabel(matchDateKst);
  return `${monthDay} (${weekday})`;
};

/**
 * Returns the typography tone class for a team's score cell based on match outcome.
 */
export const getScoreToneClass = (
  isTeamWinner: boolean,
  isOpponentWinner: boolean,
): string => {
  if (isTeamWinner) {
    return "font-bold text-foreground";
  }
  if (isOpponentWinner) {
    return "font-normal text-muted-foreground";
  }
  return "font-semibold text-foreground";
};

export type MatchDisplayState = {
  isLive: boolean;
  isFinished: boolean;
  isPostponed: boolean;
  isCanceled: boolean;
  hasNumericScore: boolean;
  isHomeWinner: boolean;
  isAwayWinner: boolean;
  isHomeTbd: boolean;
  isAwayTbd: boolean;
  homeNameClass: string;
  awayNameClass: string;
};

const getTeamNameClass = (
  isWinner: boolean,
  isFinished: boolean,
  isOpponentWinner: boolean,
): string => {
  if (isWinner) {
    return "font-bold text-foreground";
  }
  if (isFinished && isOpponentWinner) {
    return "font-normal text-muted-foreground";
  }
  return "font-medium text-foreground";
};

/**
 * Derives shared match status, winner, TBD, and team name typography flags for scoreboard UIs.
 */
export const getMatchDisplayState = (
  match: Pick<
    MatchCardItem,
    "status" | "homeScore" | "awayScore" | "homeTeamId" | "awayTeamId"
  >,
): MatchDisplayState => {
  const isLive = match.status === "LIVE";
  const isFinished = match.status === "FINISHED";
  const isPostponed = match.status === "POSTPONED";
  const isCanceled = match.status === "CANCELED";
  const hasNumericScore =
    (isLive || isFinished) &&
    match.homeScore !== null &&
    match.awayScore !== null;

  const homeScore = match.homeScore ?? 0;
  const awayScore = match.awayScore ?? 0;
  const isHomeWinner = isFinished && hasNumericScore && homeScore > awayScore;
  const isAwayWinner = isFinished && hasNumericScore && awayScore > homeScore;

  const isHomeTbd = match.homeTeamId.toLowerCase() === "tbd";
  const isAwayTbd = match.awayTeamId.toLowerCase() === "tbd";

  return {
    isLive,
    isFinished,
    isPostponed,
    isCanceled,
    hasNumericScore,
    isHomeWinner,
    isAwayWinner,
    isHomeTbd,
    isAwayTbd,
    homeNameClass: getTeamNameClass(isHomeWinner, isFinished, isAwayWinner),
    awayNameClass: getTeamNameClass(isAwayWinner, isFinished, isHomeWinner),
  };
};
