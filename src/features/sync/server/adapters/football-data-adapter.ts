import "server-only";
import { z } from "zod";
import { FOOTBALL_COMPETITION_CODE_MAP } from "@/features/matches/constants";
import {
  getKstDateString,
  getKstMonthString,
  getKstYearMonth,
} from "@/lib/date";
import type { LeagueCode, MatchStatus } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import type {
  AdapterFetchResult,
  LeagueLogoUpdate,
  NormalizedMatchInput,
} from "../../types";

const FOOTBALL_API_BASE_URL = "https://api.football-data.org/v4";
const FOOTBALL_COMPETITION_CODES = ["PL", "PD", "BL1", "CL"] as const;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_RATE_LIMIT_RETRIES = 2;
const MIN_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 20_000;

const footballTeamSchema = z.object({
  id: z.number().nullable().optional(),
  name: z.string().nullable().optional(),
  shortName: z.string().nullable().optional(),
  tla: z.string().nullable().optional(),
  crest: z.string().nullable().optional(),
});

const scorePairSchema = z.object({
  home: z.number().nullable().optional(),
  away: z.number().nullable().optional(),
});

const footballMatchSchema = z.object({
  id: z.union([z.number(), z.string()]),
  utcDate: z.string(),
  status: z.string(),
  matchday: z.number().nullable().optional(),
  stage: z.string().nullable().optional(),
  group: z.string().nullable().optional(),
  competition: z
    .object({
      code: z.string().nullable().optional(),
      emblem: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  season: z
    .object({
      id: z.number().nullable().optional(),
      startDate: z.string().nullable().optional(),
      endDate: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  homeTeam: footballTeamSchema.nullable().optional(),
  awayTeam: footballTeamSchema.nullable().optional(),
  score: z
    .object({
      duration: z.string().nullable().optional(),
      fullTime: scorePairSchema.nullable().optional(),
      halfTime: scorePairSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
});

const competitionMatchesResponseSchema = z.object({
  competition: z
    .object({
      code: z.string().nullable().optional(),
      emblem: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  matches: z.array(footballMatchSchema),
});

const rangeMatchesResponseSchema = z.object({
  matches: z.array(footballMatchSchema),
});

type FootballMatchPayload = z.infer<typeof footballMatchSchema>;
type FootballTeamPayload = z.infer<typeof footballTeamSchema>;

const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const parseRetryAfterMs = (headerValue: string | null, attempt: number): number => {
  const fallbackMs = Math.min(2_000 * (attempt + 1), MAX_RETRY_DELAY_MS);
  if (!headerValue) {
    return fallbackMs;
  }

  const numericSeconds = Number(headerValue);
  if (Number.isFinite(numericSeconds) && numericSeconds > 0) {
    return Math.min(
      Math.max(numericSeconds * 1_000, MIN_RETRY_DELAY_MS),
      MAX_RETRY_DELAY_MS,
    );
  }

  const parsedTime = Date.parse(headerValue);
  if (!Number.isNaN(parsedTime)) {
    const deltaMs = parsedTime - Date.now();
    if (deltaMs > 0) {
      return Math.min(
        Math.max(deltaMs, MIN_RETRY_DELAY_MS),
        MAX_RETRY_DELAY_MS,
      );
    }
  }

  return fallbackMs;
};

const fetchFootballJson = async (path: string): Promise<unknown> => {
  const { FOOTBALL_TOKEN } = getServerEnv();
  const url = `${FOOTBALL_API_BASE_URL}${path}`;

  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "X-Auth-Token": FOOTBALL_TOKEN,
        },
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
        const delayMs = parseRetryAfterMs(
          response.headers.get("retry-after"),
          attempt,
        );
        await sleep(delayMs);
        continue;
      }

      if (!response.ok) {
        throw new Error(
          `football-data API failed (${response.status}) for ${path}`,
        );
      }

      return await response.json();
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(
          `football-data API timed out after ${REQUEST_TIMEOUT_MS}ms for ${path}`,
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error(`football-data API exceeded retry limit for ${path}`);
};

const mapFootballStatus = (
  rawStatus: string,
  duration: string | null | undefined,
): { status: MatchStatus; statusDetail: string | null } | null => {
  switch (rawStatus) {
    case "SCHEDULED":
    case "TIMED":
      return { status: "SCHEDULED", statusDetail: null };
    case "IN_PLAY":
      return { status: "LIVE", statusDetail: "진행 중" };
    case "PAUSED":
      return { status: "LIVE", statusDetail: "HT" };
    case "FINISHED":
    case "AWARDED": {
      if (duration === "EXTRA_TIME") {
        return { status: "FINISHED", statusDetail: "연장" };
      }
      if (duration === "PENALTY_SHOOTOUT") {
        return { status: "FINISHED", statusDetail: "승부차기" };
      }
      return { status: "FINISHED", statusDetail: null };
    }
    case "POSTPONED":
    case "SUSPENDED":
      return { status: "POSTPONED", statusDetail: null };
    case "CANCELLED":
      return { status: "CANCELED", statusDetail: null };
    default:
      return null;
  }
};

const normalizeFootballRound = (
  leagueCode: LeagueCode,
  stage: string | null | undefined,
  matchday: number | null | undefined,
): string | null => {
  if (
    stage === "REGULAR_SEASON" ||
    (leagueCode !== "ucl" && matchday != null)
  ) {
    return matchday != null ? `${matchday}R` : null;
  }

  switch (stage) {
    case "LEAGUE_STAGE":
      return matchday != null ? `리그 페이즈 ${matchday}R` : "리그 페이즈";
    case "PLAYOFFS":
      return "플레이오프";
    case "LAST_16":
      return "16강";
    case "QUARTER_FINALS":
      return "8강";
    case "SEMI_FINALS":
      return "4강";
    case "FINAL":
      return "결승";
    default:
      if (matchday != null) {
        return `${matchday}R`;
      }
      return stage?.trim() || null;
  }
};

const normalizeFootballTeam = (
  team: FootballTeamPayload | null | undefined,
): { id: string; name: string; logo: string | null } => {
  const displayName = team?.shortName?.trim() || team?.name?.trim();
  if (team?.id == null || !displayName) {
    return {
      id: "tbd",
      name: "TBD",
      logo: null,
    };
  }

  return {
    id: String(team.id),
    name: displayName,
    logo: team.crest?.trim() || null,
  };
};

const resolveSeasonLabel = (
  startDate: string | null | undefined,
  startTime: Date,
): string => {
  const yearPrefix = startDate?.slice(0, 4);
  if (yearPrefix && /^\d{4}$/.test(yearPrefix)) {
    return yearPrefix;
  }
  return String(getKstYearMonth(startTime).year);
};

const normalizeFootballMatch = (
  match: FootballMatchPayload,
  fallbackLeagueCode?: LeagueCode,
): NormalizedMatchInput | null => {
  const compCode = match.competition?.code;
  const leagueCode = compCode
    ? FOOTBALL_COMPETITION_CODE_MAP[compCode]
    : fallbackLeagueCode;
  if (!leagueCode) {
    return null;
  }

  const startTime = new Date(match.utcDate);
  if (Number.isNaN(startTime.getTime())) {
    return null;
  }

  const mappedStatus = mapFootballStatus(match.status, match.score?.duration);
  if (!mappedStatus) {
    return null;
  }

  const homeTeam = normalizeFootballTeam(match.homeTeam);
  const awayTeam = normalizeFootballTeam(match.awayTeam);

  const shouldHideScores =
    mappedStatus.status === "SCHEDULED" ||
    mappedStatus.status === "POSTPONED" ||
    mappedStatus.status === "CANCELED";

  const homeScore = shouldHideScores
    ? null
    : (match.score?.fullTime?.home ?? match.score?.halfTime?.home ?? null);
  const awayScore = shouldHideScores
    ? null
    : (match.score?.fullTime?.away ?? match.score?.halfTime?.away ?? null);

  return {
    provider: "football-data",
    sport: "football",
    externalId: String(match.id),
    leagueCode,
    season: resolveSeasonLabel(match.season?.startDate, startTime),
    round: normalizeFootballRound(leagueCode, match.stage, match.matchday),
    homeTeamId: homeTeam.id,
    homeTeamName: homeTeam.name,
    homeTeamLogo: homeTeam.logo,
    awayTeamId: awayTeam.id,
    awayTeamName: awayTeam.name,
    awayTeamLogo: awayTeam.logo,
    homeScore,
    awayScore,
    status: mappedStatus.status,
    statusDetail: mappedStatus.statusDetail,
    startTime,
    matchDateKst: getKstDateString(startTime),
    matchMonthKst: getKstMonthString(startTime),
  };
};

const collectLogoUpdate = (
  logoMap: Map<LeagueCode, string>,
  leagueCode: LeagueCode,
  emblem: string | null | undefined,
): void => {
  const trimmed = emblem?.trim();
  if (trimmed) {
    logoMap.set(leagueCode, trimmed);
  }
};

const toLogoUpdates = (logoMap: Map<LeagueCode, string>): LeagueLogoUpdate[] => {
  return Array.from(logoMap.entries()).map(([code, logoUrl]) => ({
    code,
    logoUrl,
  }));
};

/**
 * Sequentially fetches full season fixtures for PL, PD, BL1, and CL (4 API calls).
 */
export const fetchFootballSeasonMatches = async (): Promise<AdapterFetchResult> => {
  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();

  for (const competitionCode of FOOTBALL_COMPETITION_CODES) {
    const leagueCode = FOOTBALL_COMPETITION_CODE_MAP[competitionCode];
    if (!leagueCode) {
      continue;
    }

    const raw = await fetchFootballJson(
      `/competitions/${competitionCode}/matches`,
    );
    const parsed = competitionMatchesResponseSchema.parse(raw);

    collectLogoUpdate(logoMap, leagueCode, parsed.competition?.emblem);

    for (const rawMatch of parsed.matches) {
      const normalized = normalizeFootballMatch(rawMatch, leagueCode);
      if (normalized) {
        matches.push(normalized);
      }
    }
  }

  return {
    matches,
    leagueLogos: toLogoUpdates(logoMap),
  };
};

/**
 * Fetches all football matches across PL, PD, BL1, and CL within [dateFrom, dateTo]
 * in a single API call.
 */
export const fetchFootballRangeMatches = async (
  dateFrom: string,
  dateTo: string,
): Promise<AdapterFetchResult> => {
  const competitionsParam = FOOTBALL_COMPETITION_CODES.join(",");
  const raw = await fetchFootballJson(
    `/matches?competitions=${competitionsParam}&dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`,
  );
  const parsed = rangeMatchesResponseSchema.parse(raw);

  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();

  for (const rawMatch of parsed.matches) {
    const compCode = rawMatch.competition?.code;
    const leagueCode = compCode
      ? FOOTBALL_COMPETITION_CODE_MAP[compCode]
      : undefined;
    if (leagueCode) {
      collectLogoUpdate(logoMap, leagueCode, rawMatch.competition?.emblem);
    }

    const normalized = normalizeFootballMatch(rawMatch, leagueCode);
    if (normalized) {
      matches.push(normalized);
    }
  }

  return {
    matches,
    leagueLogos: toLogoUpdates(logoMap),
  };
};
