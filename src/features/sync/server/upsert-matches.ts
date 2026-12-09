import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { leagues, matches } from "@/lib/db/schema";
import type { LeagueCode, MatchStatus, Provider, Sport } from "@/lib/db/schema";
import type {
  AdapterFetchResult,
  ChangedMatchTarget,
  LeagueLogoUpdate,
  NormalizedMatchInput,
} from "../types";

const QUERY_BATCH_SIZE = 200;
const UPSERT_CHUNK_SIZE = 100;

type ExistingMatchSnapshot = {
  provider: Provider;
  sport: Sport;
  externalId: string;
  leagueCode: string;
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
};

export type UpsertMatchesSummary = {
  fetchedCount: number;
  upsertedCount: number;
  changedTargets: ChangedMatchTarget[];
};

const buildMatchKey = (
  provider: Provider,
  sport: Sport,
  externalId: string,
): string => `${provider}:${sport}:${externalId}`;

const deduplicateMatches = (
  items: NormalizedMatchInput[],
): NormalizedMatchInput[] => {
  const deduped = new Map<string, NormalizedMatchInput>();
  for (const item of items) {
    deduped.set(buildMatchKey(item.provider, item.sport, item.externalId), item);
  }
  return Array.from(deduped.values());
};

const deduplicateLogoUpdates = (
  items: LeagueLogoUpdate[],
): LeagueLogoUpdate[] => {
  const map = new Map<LeagueCode, string>();
  for (const item of items) {
    const trimmed = item.logoUrl.trim();
    if (trimmed) {
      map.set(item.code, trimmed);
    }
  }
  return Array.from(map.entries()).map(([code, logoUrl]) => ({
    code,
    logoUrl,
  }));
};

const chunkArray = <T>(items: T[], chunkSize: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
};

const hasMatchChanged = (
  existing: ExistingMatchSnapshot,
  incoming: NormalizedMatchInput,
): boolean => {
  return (
    existing.leagueCode !== incoming.leagueCode ||
    existing.season !== incoming.season ||
    existing.status !== incoming.status ||
    existing.statusDetail !== incoming.statusDetail ||
    existing.homeScore !== incoming.homeScore ||
    existing.awayScore !== incoming.awayScore ||
    existing.startTime.getTime() !== incoming.startTime.getTime() ||
    existing.matchDateKst !== incoming.matchDateKst ||
    existing.matchMonthKst !== incoming.matchMonthKst ||
    existing.round !== incoming.round ||
    existing.homeTeamId !== incoming.homeTeamId ||
    existing.awayTeamId !== incoming.awayTeamId ||
    existing.homeTeamName !== incoming.homeTeamName ||
    existing.awayTeamName !== incoming.awayTeamName ||
    existing.homeTeamLogo !== incoming.homeTeamLogo ||
    existing.awayTeamLogo !== incoming.awayTeamLogo
  );
};

const fetchExistingSnapshots = async (
  items: NormalizedMatchInput[],
): Promise<Map<string, ExistingMatchSnapshot>> => {
  const db = getDb();
  const existingMap = new Map<string, ExistingMatchSnapshot>();

  const grouped = new Map<string, { provider: Provider; sport: Sport; ids: string[] }>();
  for (const item of items) {
    const groupKey = `${item.provider}:${item.sport}`;
    const existingGroup = grouped.get(groupKey);
    if (existingGroup) {
      existingGroup.ids.push(item.externalId);
    } else {
      grouped.set(groupKey, {
        provider: item.provider,
        sport: item.sport,
        ids: [item.externalId],
      });
    }
  }

  for (const group of grouped.values()) {
    const idChunks = chunkArray(group.ids, QUERY_BATCH_SIZE);
    for (const idChunk of idChunks) {
      const rows = await db
        .select({
          provider: matches.provider,
          sport: matches.sport,
          externalId: matches.externalId,
          leagueCode: matches.leagueCode,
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
        })
        .from(matches)
        .where(
          and(
            eq(matches.provider, group.provider),
            eq(matches.sport, group.sport),
            inArray(matches.externalId, idChunk),
          ),
        );

      for (const row of rows) {
        existingMap.set(
          buildMatchKey(row.provider, row.sport, row.externalId),
          row,
        );
      }
    }
  }

  return existingMap;
};

const updateLeagueLogos = async (
  logoUpdates: LeagueLogoUpdate[],
): Promise<void> => {
  if (logoUpdates.length === 0) {
    return;
  }

  const db = getDb();
  const codes = logoUpdates.map((item) => item.code);
  const currentLeagues = await db
    .select({
      code: leagues.code,
      logoUrl: leagues.logoUrl,
    })
    .from(leagues)
    .where(inArray(leagues.code, codes));

  const currentLogoByCode = new Map<string, string | null>();
  for (const row of currentLeagues) {
    currentLogoByCode.set(row.code, row.logoUrl);
  }

  for (const item of logoUpdates) {
    const currentLogo = currentLogoByCode.get(item.code);
    if (currentLogo !== item.logoUrl) {
      await db
        .update(leagues)
        .set({ logoUrl: item.logoUrl })
        .where(eq(leagues.code, item.code));
    }
  }
};

/**
 * Deduplicates normalized matches, detects changed fields against existing DB rows,
 * upserts changed/new rows in chunks without touching Phase 2 featured columns,
 * updates league logos, and returns cache invalidation targets.
 */
export const upsertMatchesResult = async (
  result: AdapterFetchResult,
): Promise<UpsertMatchesSummary> => {
  const uniqueLogos = deduplicateLogoUpdates(result.leagueLogos);
  await updateLeagueLogos(uniqueLogos);

  const uniqueMatches = deduplicateMatches(result.matches);
  if (uniqueMatches.length === 0) {
    return {
      fetchedCount: result.matches.length,
      upsertedCount: 0,
      changedTargets: [],
    };
  }

  const existingMap = await fetchExistingSnapshots(uniqueMatches);
  const rowsToUpsert: NormalizedMatchInput[] = [];
  const changedTargets: ChangedMatchTarget[] = [];

  for (const incoming of uniqueMatches) {
    const key = buildMatchKey(
      incoming.provider,
      incoming.sport,
      incoming.externalId,
    );
    const existing = existingMap.get(key);

    if (!existing) {
      rowsToUpsert.push(incoming);
      changedTargets.push({
        sport: incoming.sport,
        matchDateKst: incoming.matchDateKst,
        matchMonthKst: incoming.matchMonthKst,
        isCalendarChanged: true,
      });
      continue;
    }

    if (!hasMatchChanged(existing, incoming)) {
      continue;
    }

    rowsToUpsert.push(incoming);

    const isDateChanged = existing.matchDateKst !== incoming.matchDateKst;
    const isCanceledToggle =
      (existing.status === "CANCELED") !== (incoming.status === "CANCELED");
    const isCalendarChanged = isDateChanged || isCanceledToggle;

    changedTargets.push({
      sport: incoming.sport,
      matchDateKst: incoming.matchDateKst,
      matchMonthKst: incoming.matchMonthKst,
      isCalendarChanged,
    });

    if (isDateChanged) {
      changedTargets.push({
        sport: existing.sport,
        matchDateKst: existing.matchDateKst,
        matchMonthKst: existing.matchMonthKst,
        isCalendarChanged: true,
      });
    }
  }

  if (rowsToUpsert.length > 0) {
    const db = getDb();
    const chunks = chunkArray(rowsToUpsert, UPSERT_CHUNK_SIZE);
    for (const chunk of chunks) {
      await db
        .insert(matches)
        .values(chunk)
        .onConflictDoUpdate({
          target: [matches.provider, matches.sport, matches.externalId],
          set: {
            leagueCode: sql`excluded.league_code`,
            season: sql`excluded.season`,
            round: sql`excluded.round`,
            homeTeamId: sql`excluded.home_team_id`,
            homeTeamName: sql`excluded.home_team_name`,
            homeTeamLogo: sql`excluded.home_team_logo`,
            awayTeamId: sql`excluded.away_team_id`,
            awayTeamName: sql`excluded.away_team_name`,
            awayTeamLogo: sql`excluded.away_team_logo`,
            homeScore: sql`excluded.home_score`,
            awayScore: sql`excluded.away_score`,
            status: sql`excluded.status`,
            statusDetail: sql`excluded.status_detail`,
            startTime: sql`excluded.start_time`,
            matchDateKst: sql`excluded.match_date_kst`,
            matchMonthKst: sql`excluded.match_month_kst`,
            updatedAt: sql`now()`,
          },
        });
    }
  }

  return {
    fetchedCount: result.matches.length,
    upsertedCount: rowsToUpsert.length,
    changedTargets,
  };
};
