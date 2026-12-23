import "server-only";
import { addDaysKst, getKstDateString } from "@/lib/date";
import type { StandingsSyncRunResult, SyncRunResult } from "../types";
import { fetchFootballRangeMatches } from "./adapters/football-data-adapter";
import { fetchLolRangeMatches } from "./adapters/pandascore-adapter";
import { executeSyncPipeline } from "./execute-sync";
import { runSyncStandings } from "./sync-standings";

/**
 * Syncs near-term schedule changes across a [-1 day, +7 days] KST window
 * and refreshes football league standings in a fault-isolated follow-up step.
 */
export const runSyncSchedule = async (): Promise<SyncRunResult> => {
  const startedAt = Date.now();
  const todayKst = getKstDateString();
  const fromDateKst = addDaysKst(todayKst, -1);
  const toDateKst = addDaysKst(todayKst, 7);

  // football-data filters by UTC date with exclusive dateTo (`date < dateTo`);
  // shift dateFrom back 1 day and dateTo forward 1 day (10-day span) to cover [-1d, +7d] KST.
  const footballDateFrom = addDaysKst(fromDateKst, -1);
  const footballDateTo = addDaysKst(toDateKst, 1);
  const lolFromIso = new Date(`${fromDateKst}T00:00:00+09:00`).toISOString();
  const lolToIso = new Date(`${toDateKst}T23:59:59+09:00`).toISOString();

  const matchResult = await executeSyncPipeline("sync-schedule", [
    {
      sport: "football",
      fetchMatches: () =>
        fetchFootballRangeMatches(footballDateFrom, footballDateTo),
    },
    {
      sport: "lol",
      fetchMatches: () => fetchLolRangeMatches(lolFromIso, lolToIso),
    },
  ]);

  let standingsSync: StandingsSyncRunResult | null = null;
  try {
    standingsSync = await runSyncStandings();
  } catch (error: unknown) {
    console.error("[sync-schedule] Standings sync failed:", error);
    standingsSync = null;
  }

  const revalidatedTags = standingsSync
    ? Array.from(
        new Set([
          ...matchResult.revalidatedTags,
          ...standingsSync.revalidatedTags,
        ]),
      )
    : matchResult.revalidatedTags;

  return {
    ...matchResult,
    durationMs: Date.now() - startedAt,
    revalidatedTags,
    standingsSync,
  };
};
