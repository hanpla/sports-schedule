import "server-only";
import { addDaysKst, getKstDateString } from "@/lib/date";
import type { SyncRunResult } from "../types";
import { fetchFootballRangeMatches } from "./adapters/football-data-adapter";
import { fetchLolRangeMatches } from "./adapters/pandascore-adapter";
import { executeSyncPipeline } from "./execute-sync";

/**
 * Syncs near-term schedule changes across a [-1 day, +7 days] KST window.
 */
export const runSyncSchedule = async (): Promise<SyncRunResult> => {
  const todayKst = getKstDateString();
  const fromDateKst = addDaysKst(todayKst, -1);
  const toDateKst = addDaysKst(todayKst, 7);

  // football-data filters by UTC date with exclusive dateTo (`date < dateTo`);
  // shift dateFrom back 1 day and dateTo forward 1 day (10-day span) to cover [-1d, +7d] KST.
  const footballDateFrom = addDaysKst(fromDateKst, -1);
  const footballDateTo = addDaysKst(toDateKst, 1);
  const lolFromIso = new Date(`${fromDateKst}T00:00:00+09:00`).toISOString();
  const lolToIso = new Date(`${toDateKst}T23:59:59+09:00`).toISOString();

  return executeSyncPipeline("sync-schedule", [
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
};
