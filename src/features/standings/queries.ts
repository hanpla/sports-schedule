import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db/client";
import { leagues, standings } from "@/lib/db/schema";
import { FOOTBALL_STANDING_LEAGUE_ORDER } from "./constants";
import type {
  FootballStandingsByLeague,
  LeagueStandingsGroup,
  StandingRowItem,
} from "./types";
import { formatSeasonLabel, isFootballStandingLeagueCode } from "./utils";

/**
 * Fetches cached latest-season football league standings for EPL, La Liga, Bundesliga, and UCL.
 */
export async function getFootballStandings(): Promise<FootballStandingsByLeague> {
  "use cache";
  cacheTag(
    "standings-football",
    "standings-football-epl",
    "standings-football-laliga",
    "standings-football-bundesliga",
    "standings-football-ucl",
  );
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });

  const db = getDb();
  const rows = await db
    .select({
      id: standings.id,
      leagueCode: standings.leagueCode,
      leagueName: leagues.name,
      leagueLogoUrl: leagues.logoUrl,
      season: standings.season,
      seasonStartDate: standings.seasonStartDate,
      seasonEndDate: standings.seasonEndDate,
      currentMatchday: standings.currentMatchday,
      stage: standings.stage,
      position: standings.position,
      teamId: standings.teamId,
      teamName: standings.teamName,
      teamLogo: standings.teamLogo,
      playedGames: standings.playedGames,
      won: standings.won,
      draw: standings.draw,
      lost: standings.lost,
      points: standings.points,
      goalsFor: standings.goalsFor,
      goalsAgainst: standings.goalsAgainst,
      goalDifference: standings.goalDifference,
      updatedAt: standings.updatedAt,
    })
    .from(standings)
    .innerJoin(leagues, eq(standings.leagueCode, leagues.code))
    .where(inArray(standings.leagueCode, [...FOOTBALL_STANDING_LEAGUE_ORDER]))
    .orderBy(
      desc(standings.season),
      asc(standings.stage),
      asc(standings.position),
      asc(standings.teamId),
    );

  const standingsByLeague: FootballStandingsByLeague = {};

  for (const row of rows) {
    if (!isFootballStandingLeagueCode(row.leagueCode)) {
      continue;
    }

    const updatedAtIso = row.updatedAt.toISOString();
    let group: LeagueStandingsGroup | undefined =
      standingsByLeague[row.leagueCode];

    if (!group) {
      group = {
        leagueCode: row.leagueCode,
        leagueName: row.leagueName,
        leagueLogoUrl: row.leagueLogoUrl,
        season: row.season,
        seasonLabel: formatSeasonLabel(
          row.season,
          row.seasonStartDate,
          row.seasonEndDate,
        ),
        currentMatchday: row.currentMatchday,
        stage: row.stage,
        updatedAtIso,
        rows: [],
      };
      standingsByLeague[row.leagueCode] = group;
    }

    if (row.season !== group.season || row.stage !== group.stage) {
      continue;
    }

    if (!group.updatedAtIso || updatedAtIso > group.updatedAtIso) {
      group.updatedAtIso = updatedAtIso;
    }

    const item: StandingRowItem = {
      id: row.id,
      leagueCode: row.leagueCode,
      season: row.season,
      stage: row.stage,
      position: row.position,
      teamId: row.teamId,
      teamName: row.teamName,
      teamLogo: row.teamLogo,
      playedGames: row.playedGames,
      won: row.won,
      draw: row.draw,
      lost: row.lost,
      points: row.points,
      goalsFor: row.goalsFor,
      goalsAgainst: row.goalsAgainst,
      goalDifference: row.goalDifference,
      updatedAtIso,
    };

    group.rows.push(item);
  }

  return standingsByLeague;
}
