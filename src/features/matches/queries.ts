import "server-only";
import { and, asc, desc, eq, gt, inArray, lt, ne, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db/client";
import { leagues, matches } from "@/lib/db/schema";
import type { LeagueCode, MatchStatus, Sport } from "@/lib/db/schema";
import { LEAGUE_CODES } from "./constants";
import type {
  FootballCalendarDaySummary,
  LiveMatchPatch,
  MatchCardItem,
  NearestMatchHint,
} from "./types";

type MatchWithLeagueRow = {
  id: string;
  sport: Sport;
  leagueCode: string;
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

const parseLeagueCode = (code: string): LeagueCode => {
  const matched = LEAGUE_CODES.find((item) => item === code);
  if (!matched) {
    throw new Error(`Unknown league code in database: ${code}`);
  }
  return matched;
};

const toMatchCardItem = (row: MatchWithLeagueRow): MatchCardItem => ({
  id: row.id,
  sport: row.sport,
  leagueCode: parseLeagueCode(row.leagueCode),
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
          inArray(matches.matchDateKst, weekDates),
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
      status: matches.status,
    })
    .from(matches)
    .where(and(...conditions));

  const summaryByDate: Record<string, FootballCalendarDaySummary> = {};

  for (const row of rows) {
    const existing = summaryByDate[row.matchDateKst];
    if (existing) {
      existing.count += 1;
      if (row.status === "LIVE") {
        existing.hasLive = true;
      }
    } else {
      summaryByDate[row.matchDateKst] = {
        date: row.matchDateKst,
        count: 1,
        hasLive: row.status === "LIVE",
      };
    }
  }

  return summaryByDate;
}

/**
 * Fetches cached LoL matches for a KST month (`YYYY-MM`).
 */
export async function getLolMonthMatches(
  monthKst: string,
  todayMonthKst: string,
): Promise<MatchCardItem[]> {
  "use cache";
  cacheTag(`matches-lol-${monthKst}`);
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
    .where(and(eq(matches.sport, "lol"), eq(matches.matchMonthKst, monthKst)))
    .orderBy(asc(matches.startTime), asc(leagues.priority));

  return rows.map(toMatchCardItem);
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
  "use cache";
  cacheTag(`matches-next-${sport}`);
  cacheLife("hours");

  const db = getDb();
  const baseConditions = [
    eq(matches.sport, sport),
    ne(matches.status, "CANCELED"),
  ];

  if (leagueCode) {
    baseConditions.push(eq(matches.leagueCode, leagueCode));
  }

  const nextRows = await db
    .select({
      matchDateKst: matches.matchDateKst,
      matchMonthKst: matches.matchMonthKst,
    })
    .from(matches)
    .where(and(...baseConditions, gt(matches.matchDateKst, referenceDateKst)))
    .orderBy(asc(matches.matchDateKst), asc(matches.startTime))
    .limit(1);

  const nextMatch = nextRows[0];
  if (nextMatch) {
    return {
      direction: "next",
      matchDateKst: nextMatch.matchDateKst,
      matchMonthKst: nextMatch.matchMonthKst,
    };
  }

  const latestRows = await db
    .select({
      matchDateKst: matches.matchDateKst,
      matchMonthKst: matches.matchMonthKst,
    })
    .from(matches)
    .where(and(...baseConditions, lt(matches.matchDateKst, referenceDateKst)))
    .orderBy(desc(matches.matchDateKst), desc(matches.startTime))
    .limit(1);

  const latestMatch = latestRows[0];
  if (latestMatch) {
    return {
      direction: "latest",
      matchDateKst: latestMatch.matchDateKst,
      matchMonthKst: latestMatch.matchMonthKst,
    };
  }

  return null;
}

/**
 * Uncached live query returning minimal score/status patches for tracked match UUIDs.
 */
export const getLiveMatchPatchesByIds = async (
  matchIds: string[],
): Promise<LiveMatchPatch[]> => {
  if (matchIds.length === 0) {
    return [];
  }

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
    .where(inArray(matches.id, matchIds));

  return rows.map((row) => ({
    id: row.id,
    homeScore: row.homeScore,
    awayScore: row.awayScore,
    status: row.status,
    statusDetail: row.statusDetail,
    updatedAtIso: row.updatedAt.toISOString(),
  }));
};
