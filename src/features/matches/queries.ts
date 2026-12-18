import "server-only";
import {
  and,
  asc,
  eq,
  gte,
  inArray,
  isNotNull,
  lte,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db/client";
import { SPORT_VALUES, leagues, matches } from "@/lib/db/schema";
import type { LeagueCode, MatchStatus, Sport } from "@/lib/db/schema";
import type {
  FeaturedMatchItem,
  FootballCalendarDaySummary,
  LeagueFilterValue,
  LiveMatchPatch,
  MatchCardItem,
  NearestMatchHint,
} from "./types";

type MatchWithLeagueRow = {
  id: string;
  sport: Sport;
  leagueCode: LeagueCode;
  leagueName: string;
  leagueLogoUrl: string | null;
  season: string;
  round: string | null;
  homeTeamId: string;
  homeTeamName: string;
  homeTeamLogo: string | null;
  awayTeamId: string;
  awayTeamName: string;
  awayTeamLogo: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  statusDetail: string | null;
  startTime: Date;
  matchDateKst: string;
  matchMonthKst: string;
  updatedAt: Date;
};

const matchCardSelect = {
  id: matches.id,
  sport: matches.sport,
  leagueCode: matches.leagueCode,
  leagueName: leagues.name,
  leagueLogoUrl: leagues.logoUrl,
  season: matches.season,
  round: matches.round,
  homeTeamId: matches.homeTeamId,
  homeTeamName: matches.homeTeamName,
  homeTeamLogo: matches.homeTeamLogo,
  awayTeamId: matches.awayTeamId,
  awayTeamName: matches.awayTeamName,
  awayTeamLogo: matches.awayTeamLogo,
  homeScore: matches.homeScore,
  awayScore: matches.awayScore,
  status: matches.status,
  statusDetail: matches.statusDetail,
  startTime: matches.startTime,
  matchDateKst: matches.matchDateKst,
  matchMonthKst: matches.matchMonthKst,
  updatedAt: matches.updatedAt,
};

const toMatchCardItem = (row: MatchWithLeagueRow): MatchCardItem => ({
  id: row.id,
  sport: row.sport,
  leagueCode: row.leagueCode,
  leagueName: row.leagueName,
  leagueLogoUrl: row.leagueLogoUrl,
  season: row.season,
  round: row.round,
  homeTeamId: row.homeTeamId,
  homeTeamName: row.homeTeamName,
  homeTeamLogo: row.homeTeamLogo,
  awayTeamId: row.awayTeamId,
  awayTeamName: row.awayTeamName,
  awayTeamLogo: row.awayTeamLogo,
  homeScore: row.homeScore,
  awayScore: row.awayScore,
  status: row.status,
  statusDetail: row.statusDetail,
  startTimeIso: row.startTime.toISOString(),
  matchDateKst: row.matchDateKst,
  matchMonthKst: row.matchMonthKst,
  updatedAtIso: row.updatedAt.toISOString(),
});

/**
 * Fetches cached weekly matches across all sports, plus any ongoing LIVE matches
 * that may have started before the first date in `weekDates` (e.g. crossing KST midnight).
 */
export async function getWeekMatches(
  weekDates: string[],
): Promise<MatchCardItem[]> {
  "use cache";
  cacheTag("matches-week", ...weekDates.map((d) => `matches-${d}`));
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });

  const db = getDb();
  const whereClause =
    weekDates.length === 0
      ? eq(matches.status, "LIVE")
      : or(
          and(
            inArray(matches.sport, [...SPORT_VALUES]),
            inArray(matches.matchDateKst, weekDates),
          ),
          eq(matches.status, "LIVE"),
        );

  const rows = await db
    .select(matchCardSelect)
    .from(matches)
    .innerJoin(leagues, eq(matches.leagueCode, leagues.code))
    .where(whereClause)
    .orderBy(asc(matches.startTime), asc(leagues.priority));

  return rows.map(toMatchCardItem);
}

/**
 * Fetches cached football matches for a single KST date (`YYYY-MM-DD`).
 */
export async function getFootballDayMatches(
  dateKst: string,
  todayKst: string,
): Promise<MatchCardItem[]> {
  "use cache";
  cacheTag(`matches-football-${dateKst}`);
  if (dateKst < todayKst) {
    cacheLife("days");
  } else {
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  }

  const db = getDb();
  const rows = await db
    .select(matchCardSelect)
    .from(matches)
    .innerJoin(leagues, eq(matches.leagueCode, leagues.code))
    .where(
      and(eq(matches.sport, "football"), eq(matches.matchDateKst, dateKst)),
    )
    .orderBy(asc(matches.startTime), asc(leagues.priority));

  return rows.map(toMatchCardItem);
}

/**
 * Aggregates non-canceled football match counts and live flags per KST date for a month (`YYYY-MM`).
 */
export async function getFootballMonthCalendar(
  monthKst: string,
  todayMonthKst: string,
  leagueCode?: LeagueCode,
): Promise<Record<string, FootballCalendarDaySummary>> {
  "use cache";
  cacheTag(`matches-football-calendar-${monthKst}`);
  if (monthKst < todayMonthKst) {
    cacheLife("days");
  } else {
    cacheLife("hours");
  }

  const db = getDb();
  const conditions = [
    eq(matches.sport, "football"),
    eq(matches.matchMonthKst, monthKst),
    ne(matches.status, "CANCELED"),
  ];

  if (leagueCode) {
    conditions.push(eq(matches.leagueCode, leagueCode));
  }

  const rows = await db
    .select({
      matchDateKst: matches.matchDateKst,
      count: sql<number>`count(*)::int`,
      hasLive: sql<boolean>`bool_or(${matches.status} = 'LIVE')`,
    })
    .from(matches)
    .where(and(...conditions))
    .groupBy(matches.matchDateKst);

  const summaryByDate: Record<string, FootballCalendarDaySummary> = {};

  for (const row of rows) {
    summaryByDate[row.matchDateKst] = {
      date: row.matchDateKst,
      count: row.count,
      hasLive: row.hasLive,
    };
  }

  return summaryByDate;
}

/**
 * Fetches cached matches for a sport and KST month (`YYYY-MM`).
 */
export async function getSportMonthMatches(
  sport: Sport,
  monthKst: string,
  todayMonthKst: string,
): Promise<MatchCardItem[]> {
  "use cache";
  cacheTag(`matches-${sport}-${monthKst}`);
  if (monthKst < todayMonthKst) {
    cacheLife("days");
  } else {
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  }

  const db = getDb();
  const rows = await db
    .select(matchCardSelect)
    .from(matches)
    .innerJoin(leagues, eq(matches.leagueCode, leagues.code))
    .where(and(eq(matches.sport, sport), eq(matches.matchMonthKst, monthKst)))
    .orderBy(asc(matches.startTime), asc(leagues.priority));

  return rows.map(toMatchCardItem);
}

/**
 * Fetches cached LoL matches for a KST month (`YYYY-MM`).
 */
export async function getLolMonthMatches(
  monthKst: string,
  todayMonthKst: string,
): Promise<MatchCardItem[]> {
  return getSportMonthMatches("lol", monthKst, todayMonthKst);
}

/**
 * Computes nearest upcoming (or latest past) non-canceled match hints per league and overall
 * for a sport in a single aggregated query.
 */
export async function getSportNearestMatchHints(
  sport: Sport,
  referenceDateKst: string,
): Promise<Partial<Record<LeagueFilterValue, NearestMatchHint>>> {
  "use cache";
  cacheTag(`matches-next-${sport}`);
  cacheLife("hours");

  const db = getDb();
  const rows = await db
    .select({
      leagueCode: matches.leagueCode,
      nextDate: sql<string | null>`(min(${matches.matchDateKst}) filter (where ${matches.matchDateKst} > ${referenceDateKst}))::text`,
      latestDate: sql<string | null>`(max(${matches.matchDateKst}) filter (where ${matches.matchDateKst} < ${referenceDateKst}))::text`,
    })
    .from(matches)
    .where(and(eq(matches.sport, sport), ne(matches.status, "CANCELED")))
    .groupBy(matches.leagueCode);

  const hints: Partial<Record<LeagueFilterValue, NearestMatchHint>> = {};
  let overallNextDate: string | null = null;
  let overallLatestDate: string | null = null;

  for (const row of rows) {
    if (row.nextDate) {
      hints[row.leagueCode] = {
        direction: "next",
        matchDateKst: row.nextDate,
        matchMonthKst: row.nextDate.slice(0, 7),
      };
      if (overallNextDate === null || row.nextDate < overallNextDate) {
        overallNextDate = row.nextDate;
      }
    } else if (row.latestDate) {
      hints[row.leagueCode] = {
        direction: "latest",
        matchDateKst: row.latestDate,
        matchMonthKst: row.latestDate.slice(0, 7),
      };
    }

    if (
      row.latestDate &&
      (overallLatestDate === null || row.latestDate > overallLatestDate)
    ) {
      overallLatestDate = row.latestDate;
    }
  }

  if (overallNextDate) {
    hints.all = {
      direction: "next",
      matchDateKst: overallNextDate,
      matchMonthKst: overallNextDate.slice(0, 7),
    };
  } else if (overallLatestDate) {
    hints.all = {
      direction: "latest",
      matchDateKst: overallLatestDate,
      matchMonthKst: overallLatestDate.slice(0, 7),
    };
  }

  return hints;
}

/**
 * Finds the nearest upcoming non-canceled match after `referenceDateKst`,
 * falling back to the most recent past match when none exist ahead.
 */
export async function getNearestMatchHint(
  sport: Sport,
  referenceDateKst: string,
  leagueCode?: LeagueCode,
): Promise<NearestMatchHint | null> {
  const hints = await getSportNearestMatchHints(sport, referenceDateKst);
  return hints[leagueCode ?? "all"] ?? null;
}

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const TWENTY_MINUTES_MS = 20 * 60 * 1000;

/**
 * Cached global live snapshot query returning score/status patches for currently LIVE,
 * imminent/recently started SCHEDULED, or recently updated matches.
 */
export async function getActiveLiveMatchPatches(): Promise<LiveMatchPatch[]> {
  "use cache";
  cacheTag("matches-live");
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  const nowMs = Date.now();
  const sixHoursAgo = new Date(nowMs - SIX_HOURS_MS);
  const fifteenMinutesAhead = new Date(nowMs + FIFTEEN_MINUTES_MS);
  const twentyMinutesAgo = new Date(nowMs - TWENTY_MINUTES_MS);

  const db = getDb();
  const rows = await db
    .select({
      id: matches.id,
      homeScore: matches.homeScore,
      awayScore: matches.awayScore,
      status: matches.status,
      statusDetail: matches.statusDetail,
      updatedAt: matches.updatedAt,
    })
    .from(matches)
    .where(
      or(
        eq(matches.status, "LIVE"),
        and(
          eq(matches.status, "SCHEDULED"),
          gte(matches.startTime, sixHoursAgo),
          lte(matches.startTime, fifteenMinutesAhead),
        ),
        gte(matches.updatedAt, twentyMinutesAgo),
      ),
    )
    .orderBy(asc(matches.startTime))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    homeScore: row.homeScore,
    awayScore: row.awayScore,
    status: row.status,
    statusDetail: row.statusDetail,
    updatedAtIso: row.updatedAt.toISOString(),
  }));
}

/**
 * Fetches cached AI-curated featured matches ordered by featured rank and kickoff time.
 * Intentionally includes finished featured matches until the next daily batch clears them.
 */
export async function getFeaturedMatches(): Promise<FeaturedMatchItem[]> {
  "use cache";
  cacheTag("matches-featured");
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });

  const db = getDb();
  const rows = await db
    .select({
      ...matchCardSelect,
      featuredRank: matches.featuredRank,
      featuredReason: matches.featuredReason,
      featuredUpdatedAt: matches.featuredUpdatedAt,
    })
    .from(matches)
    .innerJoin(leagues, eq(matches.leagueCode, leagues.code))
    .where(and(eq(matches.isFeatured, true), isNotNull(matches.featuredReason)))
    .orderBy(asc(matches.featuredRank), asc(matches.startTime));

  const items: FeaturedMatchItem[] = [];
  for (const row of rows) {
    const trimmedReason = row.featuredReason?.trim() ?? "";
    if (!trimmedReason) continue;

    items.push({
      ...toMatchCardItem(row),
      featuredRank: row.featuredRank ?? 99,
      featuredReason: trimmedReason,
      featuredUpdatedAtIso: row.featuredUpdatedAt
        ? row.featuredUpdatedAt.toISOString()
        : null,
    });
  }

  return items;
}
