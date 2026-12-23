import "server-only";
import type { LeagueCode } from "@/lib/db/schema";
import type { StandingsSyncReport, StandingsSyncRunResult } from "../types";
import {
  FOOTBALL_LEAGUE_CODES,
  fetchFootballLeagueStandings,
} from "./adapters/football-data-adapter";
import { revalidateFootballStandings } from "./revalidate";
import { upsertStandingsResult } from "./upsert-standings";

const syncSingleLeagueStandings = async (
  leagueCode: LeagueCode,
): Promise<{
  report: StandingsSyncReport;
  changedLeagueCodes: LeagueCode[];
}> => {
  try {
    const fetchResult = await fetchFootballLeagueStandings(leagueCode);
    const summary = await upsertStandingsResult(fetchResult);

    return {
      report: {
        leagueCode,
        ok: true,
        fetchedCount: summary.fetchedCount,
        upsertedCount: summary.upsertedCount,
      },
      changedLeagueCodes: summary.changedLeagueCodes,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown standings sync error";
    return {
      report: {
        leagueCode,
        ok: false,
        fetchedCount: 0,
        upsertedCount: 0,
        error: message,
      },
      changedLeagueCodes: [],
    };
  }
};

/**
 * Syncs football league standings concurrently with `Promise.allSettled` fault isolation
 * and revalidates standings cache tags for leagues with changed rows.
 */
export const runSyncStandings = async (options?: {
  leagueCodes?: readonly LeagueCode[];
  shouldExpireImmediately?: boolean;
}): Promise<StandingsSyncRunResult> => {
  const startedAt = Date.now();
  const targetLeagues = Array.from(
    new Set(options?.leagueCodes ?? FOOTBALL_LEAGUE_CODES),
  );

  const settled = await Promise.allSettled(
    targetLeagues.map((leagueCode) => syncSingleLeagueStandings(leagueCode)),
  );

  const reports: StandingsSyncReport[] = [];
  const changedLeagueSet = new Set<LeagueCode>();

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    const leagueCode = targetLeagues[index];
    if (!outcome || !leagueCode) {
      continue;
    }

    if (outcome.status === "fulfilled") {
      reports.push(outcome.value.report);
      for (const changedCode of outcome.value.changedLeagueCodes) {
        changedLeagueSet.add(changedCode);
      }
    } else {
      const message =
        outcome.reason instanceof Error
          ? outcome.reason.message
          : "Unexpected standings sync rejection";
      reports.push({
        leagueCode,
        ok: false,
        fetchedCount: 0,
        upsertedCount: 0,
        error: message,
      });
    }
  }

  const revalidatedTags = revalidateFootballStandings(
    Array.from(changedLeagueSet),
    {
      shouldExpireImmediately: options?.shouldExpireImmediately,
    },
  );
  const durationMs = Date.now() - startedAt;

  return {
    ok: reports.every((report) => report.ok),
    job: "sync-standings",
    durationMs,
    reports,
    revalidatedTags,
  };
};
