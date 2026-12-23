import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { leagues, matches } from "@/lib/db/schema";
import type { LeagueCode, Provider, Sport } from "@/lib/db/schema";
import type {
  AdapterFetchResult,
  ChangedMatchTarget,
  LeagueLogoUpdate,
  NormalizedMatchInput,
} from "../types";

const UPSERT_CHUNK_SIZE = 250;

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

const staleScheduledRegressionCondition = sql`${matches.status} IN ('LIVE', 'FINISHED') AND excluded.status = 'SCHEDULED' AND excluded.start_time <= now()`;

const guardedHomeScore = sql`CASE WHEN ${staleScheduledRegressionCondition} THEN ${matches.homeScore} ELSE excluded.home_score END`;
const guardedAwayScore = sql`CASE WHEN ${staleScheduledRegressionCondition} THEN ${matches.awayScore} ELSE excluded.away_score END`;
const guardedStatus = sql`CASE WHEN ${staleScheduledRegressionCondition} THEN ${matches.status} ELSE excluded.status END`;
const guardedStatusDetail = sql`CASE WHEN ${staleScheduledRegressionCondition} THEN ${matches.statusDetail} ELSE excluded.status_detail END`;

const updateLeagueLogos = async (
  logoUpdates: LeagueLogoUpdate[],
): Promise<void> => {
  if (logoUpdates.length === 0) {
    return;
  }

  const db = getDb();
  await Promise.all(
    logoUpdates.map((item) =>
      db
        .update(leagues)
        .set({ logoUrl: item.logoUrl })
        .where(
          and(
            eq(leagues.code, item.code),
            sql`${leagues.logoUrl} IS DISTINCT FROM ${item.logoUrl}`,
          ),
        ),
    ),
  );
};

/**
 * Deduplicates normalized matches, performs a Postgres conditional upsert in chunks
 * using `IS DISTINCT FROM` without touching Phase 2 featured columns, updates league logos,
 * and returns cache invalidation targets from `.returning(...)`.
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

  const db = getDb();
  const chunks = chunkArray(uniqueMatches, UPSERT_CHUNK_SIZE);
  const chunkResults = await Promise.all(
    chunks.map(async (chunk) => {
      const returnedRows = await db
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
            homeScore: guardedHomeScore,
            awayScore: guardedAwayScore,
            status: guardedStatus,
            statusDetail: guardedStatusDetail,
            startTime: sql`excluded.start_time`,
            matchDateKst: sql`excluded.match_date_kst`,
            matchMonthKst: sql`excluded.match_month_kst`,
            updatedAt: sql`now()`,
          },
          setWhere: sql`(
            ${matches.leagueCode}, ${matches.season}, ${matches.round},
            ${matches.homeTeamId}, ${matches.homeTeamName}, ${matches.homeTeamLogo},
            ${matches.awayTeamId}, ${matches.awayTeamName}, ${matches.awayTeamLogo},
            ${matches.homeScore}, ${matches.awayScore}, ${matches.status},
            ${matches.statusDetail}, ${matches.startTime}, ${matches.matchDateKst},
            ${matches.matchMonthKst}
          ) IS DISTINCT FROM (
            excluded.league_code, excluded.season, excluded.round,
            excluded.home_team_id, excluded.home_team_name, excluded.home_team_logo,
            excluded.away_team_id, excluded.away_team_name, excluded.away_team_logo,
            ${guardedHomeScore}, ${guardedAwayScore}, ${guardedStatus},
            ${guardedStatusDetail}, excluded.start_time, excluded.match_date_kst,
            excluded.match_month_kst
          )`,
        })
        .returning({
          sport: matches.sport,
          leagueCode: matches.leagueCode,
          status: matches.status,
          matchDateKst: matches.matchDateKst,
          matchMonthKst: matches.matchMonthKst,
          isFeatured: matches.isFeatured,
        });

      return returnedRows.map(
        (row): ChangedMatchTarget => ({
          sport: row.sport,
          leagueCode: row.leagueCode,
          status: row.status,
          matchDateKst: row.matchDateKst,
          matchMonthKst: row.matchMonthKst,
          isFeatured: row.isFeatured,
        }),
      );
    }),
  );

  const changedTargets = chunkResults.flat();

  return {
    fetchedCount: result.matches.length,
    upsertedCount: changedTargets.length,
    changedTargets,
  };
};
