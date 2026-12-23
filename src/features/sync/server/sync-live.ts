import "server-only";
import { and, eq, gte, lte, or } from "drizzle-orm";
import { addDaysKst, getKstDateString } from "@/lib/date";
import { getDb } from "@/lib/db/client";
import { matches } from "@/lib/db/schema";
import type { Sport } from "@/lib/db/schema";
import type { AdapterFetchResult, SyncRunResult } from "../types";
import { fetchFootballRangeMatches } from "./adapters/football-data-adapter";
import {
  fetchLolRangeMatches,
  fetchLolRunningMatches,
} from "./adapters/pandascore-adapter";
import { executeSyncPipeline } from "./execute-sync";
import { runSyncStandings } from "./sync-standings";

const SIX_HOURS_MS = 6 * 60 * 60 * 1_000;
const FIVE_MINUTES_MS = 5 * 60 * 1_000;
const THIRTY_MINUTES_MS = 30 * 60 * 1_000;

const getActiveSportsForLiveSync = async (
  now: Date,
): Promise<Set<Sport>> => {
  const db = getDb();
  const windowStart = new Date(now.getTime() - SIX_HOURS_MS);
  const windowEnd = new Date(now.getTime() + FIVE_MINUTES_MS);

  const activeRows = await db
    .select({ sport: matches.sport })
    .from(matches)
    .where(
      or(
        eq(matches.status, "LIVE"),
        and(
          eq(matches.status, "SCHEDULED"),
          gte(matches.startTime, windowStart),
          lte(matches.startTime, windowEnd),
        ),
      ),
    )
    .groupBy(matches.sport);

  return new Set(activeRows.map((row) => row.sport));
};

const fetchActiveLolMatches = async (
  now: Date,
): Promise<AdapterFetchResult> => {
  const sixHoursAgoIso = new Date(now.getTime() - SIX_HOURS_MS).toISOString();
  const thirtyMinsLaterIso = new Date(
    now.getTime() + THIRTY_MINUTES_MS,
  ).toISOString();

  const [rangeResult, runningResult] = await Promise.all([
    fetchLolRangeMatches(sixHoursAgoIso, thirtyMinsLaterIso),
    fetchLolRunningMatches(),
  ]);

  return {
    matches: [...rangeResult.matches, ...runningResult.matches],
    leagueLogos: [...rangeResult.leagueLogos, ...runningResult.leagueLogos],
  };
};

/**
 * Conditionally syncs live and recently-completed matches only for sports
 * that currently have LIVE matches or SCHEDULED matches within [now - 6h, now + 5m].
 */
export const runSyncLive = async (): Promise<SyncRunResult> => {
  const now = new Date();
  const activeSports = await getActiveSportsForLiveSync(now);

  const todayKst = getKstDateString(now);
  const yesterdayKst = addDaysKst(todayKst, -1);
  const tomorrowKst = addDaysKst(todayKst, 1);

  return executeSyncPipeline(
    "sync-live",
    [
      {
        sport: "football",
        shouldSkip: !activeSports.has("football"),
        fetchMatches: () =>
          fetchFootballRangeMatches(yesterdayKst, tomorrowKst),
      },
      {
        sport: "lol",
        shouldSkip: !activeSports.has("lol"),
        fetchMatches: () => fetchActiveLolMatches(now),
      },
    ],
    {
      onChangedTargets: async (targets) => {
        const finishedFootballLeagues = Array.from(
          new Set(
            targets
              .filter(
                (target) =>
                  target.sport === "football" && target.status === "FINISHED",
              )
              .map((target) => target.leagueCode),
          ),
        );

        if (finishedFootballLeagues.length === 0) {
          return null;
        }

        return runSyncStandings({
          leagueCodes: finishedFootballLeagues,
          shouldExpireImmediately: true,
        });
      },
    },
  );
};
