import "server-only";
import { z } from "zod";
import { PANDASCORE_LEAGUE_ID_MAP } from "@/features/matches/constants";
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

const PANDASCORE_API_BASE_URL = "https://api.pandascore.co";
const PANDASCORE_LEAGUE_IDS = ["293", "300", "5262", "297"] as const;
const PER_PAGE = 100;
const MAX_SEASON_PAGES = 10;
const MAX_RANGE_PAGES = 3;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_RATE_LIMIT_RETRIES = 2;
const MIN_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 20_000;
const QUALIFIER_REGEX = /qualifier/i;

const pandaOpponentDetailsSchema = z.object({
  id: z.union([z.number(), z.string()]).nullable().optional(),
  name: z.string().nullable().optional(),
  acronym: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
});

const pandaOpponentSlotSchema = z.object({
  type: z.string().nullable().optional(),
  opponent: pandaOpponentDetailsSchema.nullable().optional(),
});

const pandaResultSchema = z.object({
  team_id: z.union([z.number(), z.string()]).nullable().optional(),
  score: z.number().nullable().optional(),
});

const pandaMatchSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().nullable().optional(),
  status: z.string(),
  begin_at: z.string().nullable().optional(),
  scheduled_at: z.string().nullable().optional(),
  number_of_games: z.number().nullable().optional(),
  league: z
    .object({
      id: z.union([z.number(), z.string()]),
      name: z.string().nullable().optional(),
      image_url: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  serie: z
    .object({
      id: z.union([z.number(), z.string()]).optional(),
      name: z.string().nullable().optional(),
      full_name: z.string().nullable().optional(),
      year: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  tournament: z
    .object({
      id: z.union([z.number(), z.string()]).optional(),
      name: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  opponents: z.array(pandaOpponentSlotSchema).nullable().optional(),
  results: z.array(pandaResultSchema).nullable().optional(),
});

const pandaMatchesResponseSchema = z.array(pandaMatchSchema);

type PandaMatchPayload = z.infer<typeof pandaMatchSchema>;
type PandaOpponentDetails = z.infer<typeof pandaOpponentDetailsSchema>;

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

const fetchPandaJson = async (path: string): Promise<unknown> => {
  const { PANDA_TOKEN } = getServerEnv();
  const url = `${PANDASCORE_API_BASE_URL}${path}`;

  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${PANDA_TOKEN}`,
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
          `PandaScore API failed (${response.status}) for ${path}`,
        );
      }

      return await response.json();
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(
          `PandaScore API timed out after ${REQUEST_TIMEOUT_MS}ms for ${path}`,
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error(`PandaScore API exceeded retry limit for ${path}`);
};

const mapPandaStatus = (rawStatus: string): MatchStatus | null => {
  switch (rawStatus) {
    case "not_started":
      return "SCHEDULED";
    case "running":
      return "LIVE";
    case "finished":
      return "FINISHED";
    case "postponed":
      return "POSTPONED";
    case "canceled":
      return "CANCELED";
    default:
      return null;
  }
};

const isQualifierMatch = (match: PandaMatchPayload): boolean => {
  const candidates = [
    match.serie?.full_name,
    match.serie?.name,
    match.tournament?.name,
    match.name,
  ];
  return candidates.some((value) =>
    value ? QUALIFIER_REGEX.test(value) : false,
  );
};

const normalizeOpponent = (
  opponent: PandaOpponentDetails | null | undefined,
): { id: string; name: string; logo: string | null } => {
  const displayName = opponent?.name?.trim() || opponent?.acronym?.trim();
  if (opponent?.id == null || !displayName) {
    return {
      id: "tbd",
      name: "TBD",
      logo: null,
    };
  }

  return {
    id: String(opponent.id),
    name: displayName,
    logo: opponent.image_url?.trim() || null,
  };
};

const buildScoreLookup = (
  results: PandaMatchPayload["results"],
): Map<string, number | null> => {
  const map = new Map<string, number | null>();
  if (!results) {
    return map;
  }

  for (const item of results) {
    if (item.team_id != null) {
      map.set(String(item.team_id), item.score ?? null);
    }
  }
  return map;
};

const resolveLolStatusDetail = (
  status: MatchStatus,
  numberOfGames: number | null | undefined,
  homeScore: number | null,
  awayScore: number | null,
): string | null => {
  if (numberOfGames == null || numberOfGames <= 0) {
    return null;
  }

  if (status === "LIVE" && numberOfGames > 1) {
    const currentSet = Math.min(
      (homeScore ?? 0) + (awayScore ?? 0) + 1,
      numberOfGames,
    );
    return `${currentSet}세트`;
  }

  return `Bo${numberOfGames}`;
};

const normalizePandaMatch = (
  match: PandaMatchPayload,
  fallbackLeagueCode?: LeagueCode,
): NormalizedMatchInput | null => {
  if (isQualifierMatch(match)) {
    return null;
  }

  const leagueId =
    match.league?.id != null ? String(match.league.id) : undefined;
  const leagueCode = leagueId
    ? PANDASCORE_LEAGUE_ID_MAP[leagueId]
    : fallbackLeagueCode;
  if (!leagueCode) {
    return null;
  }

  const timeCandidate = match.begin_at ?? match.scheduled_at;
  if (!timeCandidate) {
    return null;
  }

  const startTime = new Date(timeCandidate);
  if (Number.isNaN(startTime.getTime())) {
    return null;
  }

  const status = mapPandaStatus(match.status);
  if (!status) {
    return null;
  }

  const homeTeam = normalizeOpponent(match.opponents?.[0]?.opponent);
  const awayTeam = normalizeOpponent(match.opponents?.[1]?.opponent);

  const shouldHideScores =
    status === "SCHEDULED" ||
    status === "POSTPONED" ||
    status === "CANCELED";

  const scoreLookup = buildScoreLookup(match.results);
  const homeScore =
    shouldHideScores || homeTeam.id === "tbd"
      ? null
      : (scoreLookup.get(homeTeam.id) ?? null);
  const awayScore =
    shouldHideScores || awayTeam.id === "tbd"
      ? null
      : (scoreLookup.get(awayTeam.id) ?? null);

  const round =
    match.tournament?.name?.trim() || match.serie?.name?.trim() || null;

  const season =
    match.serie?.year != null
      ? String(match.serie.year)
      : String(getKstYearMonth(startTime).year);

  return {
    provider: "pandascore",
    sport: "lol",
    externalId: String(match.id),
    leagueCode,
    season,
    round,
    homeTeamId: homeTeam.id,
    homeTeamName: homeTeam.name,
    homeTeamLogo: homeTeam.logo,
    awayTeamId: awayTeam.id,
    awayTeamName: awayTeam.name,
    awayTeamLogo: awayTeam.logo,
    homeScore,
    awayScore,
    status,
    statusDetail: resolveLolStatusDetail(
      status,
      match.number_of_games,
      homeScore,
      awayScore,
    ),
    startTime,
    matchDateKst: getKstDateString(startTime),
    matchMonthKst: getKstMonthString(startTime),
  };
};

const collectPandaLogoUpdate = (
  logoMap: Map<LeagueCode, string>,
  match: PandaMatchPayload,
  fallbackLeagueCode?: LeagueCode,
): void => {
  const leagueId =
    match.league?.id != null ? String(match.league.id) : undefined;
  const leagueCode = leagueId
    ? PANDASCORE_LEAGUE_ID_MAP[leagueId]
    : fallbackLeagueCode;
  if (!leagueCode) {
    return;
  }

  const imageUrl = match.league?.image_url?.trim();
  if (imageUrl) {
    logoMap.set(leagueCode, imageUrl);
  }
};

const toLogoUpdates = (logoMap: Map<LeagueCode, string>): LeagueLogoUpdate[] => {
  return Array.from(logoMap.entries()).map(([code, logoUrl]) => ({
    code,
    logoUrl,
  }));
};

/**
 * Fetches full-year LoL matches for LCK, MSI, EWC, and Worlds from PandaScore.
 */
export const fetchLolSeasonMatches = async (
  year: number = getKstYearMonth().year,
): Promise<AdapterFetchResult> => {
  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();
  const rangeStart = new Date(`${year}-01-01T00:00:00+09:00`).toISOString();
  const rangeEnd = new Date(`${year}-12-31T23:59:59+09:00`).toISOString();

  for (const leagueId of PANDASCORE_LEAGUE_IDS) {
    const fallbackLeagueCode = PANDASCORE_LEAGUE_ID_MAP[leagueId];

    for (let page = 1; page <= MAX_SEASON_PAGES; page += 1) {
      const path =
        `/lol/matches?filter[league_id]=${leagueId}` +
        `&range[scheduled_at]=${encodeURIComponent(rangeStart)},${encodeURIComponent(rangeEnd)}` +
        `&sort=scheduled_at&per_page=${PER_PAGE}&page=${page}`;

      const raw = await fetchPandaJson(path);
      const parsed = pandaMatchesResponseSchema.parse(raw);

      for (const rawMatch of parsed) {
        collectPandaLogoUpdate(logoMap, rawMatch, fallbackLeagueCode);
        const normalized = normalizePandaMatch(rawMatch, fallbackLeagueCode);
        if (normalized) {
          matches.push(normalized);
        }
      }

      if (parsed.length < PER_PAGE) {
        break;
      }
    }
  }

  return {
    matches,
    leagueLogos: toLogoUpdates(logoMap),
  };
};

/**
 * Fetches LoL matches across LCK, MSI, EWC, and Worlds within [fromIso, toIso].
 */
export const fetchLolRangeMatches = async (
  fromIso: string,
  toIso: string,
): Promise<AdapterFetchResult> => {
  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();
  const leagueFilter = PANDASCORE_LEAGUE_IDS.join(",");

  for (let page = 1; page <= MAX_RANGE_PAGES; page += 1) {
    const path =
      `/lol/matches?filter[league_id]=${leagueFilter}` +
      `&range[scheduled_at]=${encodeURIComponent(fromIso)},${encodeURIComponent(toIso)}` +
      `&sort=scheduled_at&per_page=${PER_PAGE}&page=${page}`;

    const raw = await fetchPandaJson(path);
    const parsed = pandaMatchesResponseSchema.parse(raw);

    for (const rawMatch of parsed) {
      collectPandaLogoUpdate(logoMap, rawMatch);
      const normalized = normalizePandaMatch(rawMatch);
      if (normalized) {
        matches.push(normalized);
      }
    }

    if (parsed.length < PER_PAGE) {
      break;
    }
  }

  return {
    matches,
    leagueLogos: toLogoUpdates(logoMap),
  };
};

/**
 * Fetches currently running LoL matches across LCK, MSI, EWC, and Worlds.
 */
export const fetchLolRunningMatches = async (): Promise<AdapterFetchResult> => {
  const leagueFilter = PANDASCORE_LEAGUE_IDS.join(",");
  const path = `/lol/matches/running?filter[league_id]=${leagueFilter}&per_page=${PER_PAGE}`;

  const raw = await fetchPandaJson(path);
  const parsed = pandaMatchesResponseSchema.parse(raw);

  const matches: NormalizedMatchInput[] = [];
  const logoMap = new Map<LeagueCode, string>();

  for (const rawMatch of parsed) {
    collectPandaLogoUpdate(logoMap, rawMatch);
    const normalized = normalizePandaMatch(rawMatch);
    if (normalized) {
      matches.push(normalized);
    }
  }

  return {
    matches,
    leagueLogos: toLogoUpdates(logoMap),
  };
};
