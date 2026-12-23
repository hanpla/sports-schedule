import "server-only";
import { z } from "zod";
import {
  getKstDateString,
  getKstMonthString,
  getKstYearMonth,
  isValidDateString,
} from "@/lib/date";
import type { LeagueCode, MatchStatus } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env";
import type {
  AdapterFetchResult,
  NormalizedMatchInput,
  NormalizedStandingInput,
  StandingsFetchResult,
} from "../../types";
import { fetchJsonWithRetry, toLogoUpdates } from "../fetch-json";

const FOOTBALL_API_BASE_URL = "https://api.football-data.org/v4";
const FOOTBALL_COMPETITION_CODES = ["PL", "PD", "BL1", "CL"] as const;
type FootballCompetitionCode = (typeof FOOTBALL_COMPETITION_CODES)[number];

export const FOOTBALL_LEAGUE_CODES = [
  "epl",
  "laliga",
  "bundesliga",
  "ucl",
] as const;

const FOOTBALL_COMPETITION_CODE_MAP: Record<string, LeagueCode> = {
  PL: "epl",
  PD: "laliga",
  BL1: "bundesliga",
  CL: "ucl",
};

const FOOTBALL_LEAGUE_TO_COMPETITION_MAP: Partial<
  Record<LeagueCode, FootballCompetitionCode>
> = {
  epl: "PL",
  laliga: "PD",
  bundesliga: "BL1",
  ucl: "CL",
};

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

const standingTableRowSchema = z.object({
  position: z.number(),
  team: footballTeamSchema,
  playedGames: z.number(),
  won: z.number(),
  draw: z.number(),
  lost: z.number(),
  points: z.number(),
  goalsFor: z.number(),
  goalsAgainst: z.number(),
  goalDifference: z.number(),
});

const standingGroupSchema = z.object({
  stage: z.string(),
  type: z.string(),
  group: z.string().nullable().optional(),
  table: z.array(standingTableRowSchema),
});

const competitionStandingsResponseSchema = z.object({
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
      currentMatchday: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  standings: z.array(standingGroupSchema),
});

type FootballMatchPayload = z.infer<typeof footballMatchSchema>;
type FootballTeamPayload = z.infer<typeof footballTeamSchema>;

const fetchFootballJson = async (path: string): Promise<unknown> => {
  const { FOOTBALL_TOKEN } = getServerEnv();
  return fetchJsonWithRetry({
    url: `${FOOTBALL_API_BASE_URL}${path}`,
    headers: {
      "X-Auth-Token": FOOTBALL_TOKEN,
    },
    providerLabel: "football-data API",
    pathLabel: path,
  });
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

/**
 * Concurrently fetches full season fixtures for PL, PD, BL1, and CL (4 parallel API calls).
 */
export const fetchFootballSeasonMatches = async (): Promise<AdapterFetchResult> => {
  const competitionResults = await Promise.all(
    FOOTBALL_COMPETITION_CODES.map(async (competitionCode) => {
      const leagueCode = FOOTBALL_COMPETITION_CODE_MAP[competitionCode];
      if (!leagueCode) {
        return null;
      }

      const raw = await fetchFootballJson(
        `/competitions/${competitionCode}/matches`,
      );
      const parsed = competitionMatchesResponseSchema.parse(raw);
      return { leagueCode, parsed };
    }),
  );

  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();

  for (const result of competitionResults) {
    if (!result) {
      continue;
    }

    collectLogoUpdate(
      logoMap,
      result.leagueCode,
      result.parsed.competition?.emblem,
    );

    for (const rawMatch of result.parsed.matches) {
      const normalized = normalizeFootballMatch(rawMatch, result.leagueCode);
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

const normalizeOptionalDateString = (
  value: string | null | undefined,
): string | null => {
  const candidate = value?.trim().slice(0, 10);
  return candidate && isValidDateString(candidate) ? candidate : null;
};

/**
 * Fetches current season TOTAL standings for a single football league (PL, PD, BL1, or CL).
 */
export const fetchFootballLeagueStandings = async (
  leagueCode: LeagueCode,
): Promise<StandingsFetchResult> => {
  const competitionCode = FOOTBALL_LEAGUE_TO_COMPETITION_MAP[leagueCode];
  if (!competitionCode) {
    throw new Error(
      `Unsupported football league code for standings: ${leagueCode}`,
    );
  }

  const raw = await fetchFootballJson(
    `/competitions/${competitionCode}/standings`,
  );
  const parsed = competitionStandingsResponseSchema.parse(raw);

  const logoMap = new Map<LeagueCode, string>();
  collectLogoUpdate(logoMap, leagueCode, parsed.competition?.emblem);

  const season = resolveSeasonLabel(parsed.season?.startDate, new Date());
  const seasonStartDate = normalizeOptionalDateString(parsed.season?.startDate);
  const seasonEndDate = normalizeOptionalDateString(parsed.season?.endDate);
  const currentMatchday = parsed.season?.currentMatchday ?? null;

  const standings: NormalizedStandingInput[] = [];

  for (const entry of parsed.standings) {
    if (entry.type !== "TOTAL") {
      continue;
    }

    const stage = entry.stage.trim() || "REGULAR_SEASON";

    for (const row of entry.table) {
      const team = normalizeFootballTeam(row.team);
      if (team.id === "tbd") {
        continue;
      }

      standings.push({
        leagueCode,
        season,
        seasonStartDate,
        seasonEndDate,
        currentMatchday,
        stage,
        position: row.position,
        teamId: team.id,
        teamName: team.name,
        teamLogo: team.logo,
        playedGames: row.playedGames,
        won: row.won,
        draw: row.draw,
        lost: row.lost,
        points: row.points,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
      });
    }
  }

  return {
    standings,
    leagueLogos: toLogoUpdates(logoMap),
  };
};
