import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { leagues, standings } from "@/lib/db/schema";
import type { LeagueCode } from "@/lib/db/schema";
import type {
  LeagueLogoUpdate,
  NormalizedStandingInput,
  StandingsFetchResult,
} from "../types";

const UPSERT_CHUNK_SIZE = 250;

export type UpsertStandingsSummary = {
  fetchedCount: number;
  upsertedCount: number;
  changedLeagueCodes: LeagueCode[];
};

const buildStandingKey = (
  leagueCode: LeagueCode,
  season: string,
  stage: string,
  teamId: string,
): string => `${leagueCode}:${season}:${stage}:${teamId}`;

const deduplicateStandings = (
  items: NormalizedStandingInput[],
): NormalizedStandingInput[] => {
  const deduped = new Map<string, NormalizedStandingInput>();
  for (const item of items) {
    deduped.set(
      buildStandingKey(item.leagueCode, item.season, item.stage, item.teamId),
      item,
    );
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
 * Deduplicates normalized standings rows, updates league logos when changed,
 * performs a conditional Postgres upsert using `IS DISTINCT FROM`,
 * and returns the summary with affected league codes.
 */
export const upsertStandingsResult = async (
  result: StandingsFetchResult,
): Promise<UpsertStandingsSummary> => {
  const uniqueLogos = deduplicateLogoUpdates(result.leagueLogos);
  await updateLeagueLogos(uniqueLogos);

  const uniqueStandings = deduplicateStandings(result.standings);
  if (uniqueStandings.length === 0) {
    return {
      fetchedCount: result.standings.length,
      upsertedCount: 0,
      changedLeagueCodes: [],
    };
  }

  const db = getDb();
  const chunks = chunkArray(uniqueStandings, UPSERT_CHUNK_SIZE);
  const chunkResults = await Promise.all(
    chunks.map(async (chunk) => {
      return db
        .insert(standings)
        .values(chunk)
        .onConflictDoUpdate({
          target: [
            standings.leagueCode,
            standings.season,
            standings.stage,
            standings.teamId,
          ],
          set: {
            seasonStartDate: sql`excluded.season_start_date`,
            seasonEndDate: sql`excluded.season_end_date`,
            currentMatchday: sql`excluded.current_matchday`,
            position: sql`excluded.position`,
            teamName: sql`excluded.team_name`,
            teamLogo: sql`excluded.team_logo`,
            playedGames: sql`excluded.played_games`,
            won: sql`excluded.won`,
            draw: sql`excluded.draw`,
            lost: sql`excluded.lost`,
            points: sql`excluded.points`,
            goalsFor: sql`excluded.goals_for`,
            goalsAgainst: sql`excluded.goals_against`,
            goalDifference: sql`excluded.goal_difference`,
            updatedAt: sql`now()`,
          },
          setWhere: sql`(
            ${standings.seasonStartDate}, ${standings.seasonEndDate},
            ${standings.currentMatchday}, ${standings.position},
            ${standings.teamName}, ${standings.teamLogo},
            ${standings.playedGames}, ${standings.won}, ${standings.draw},
            ${standings.lost}, ${standings.points}, ${standings.goalsFor},
            ${standings.goalsAgainst}, ${standings.goalDifference}
          ) IS DISTINCT FROM (
            excluded.season_start_date, excluded.season_end_date,
            excluded.current_matchday, excluded.position,
            excluded.team_name, excluded.team_logo,
            excluded.played_games, excluded.won, excluded.draw,
            excluded.lost, excluded.points, excluded.goals_for,
            excluded.goals_against, excluded.goal_difference
          )`,
        })
        .returning({
          leagueCode: standings.leagueCode,
        });
    }),
  );

  const returnedRows = chunkResults.flat();
  const changedLeagueCodes = Array.from(
    new Set(returnedRows.map((row) => row.leagueCode)),
  );

  return {
    fetchedCount: result.standings.length,
    upsertedCount: returnedRows.length,
    changedLeagueCodes,
  };
};
