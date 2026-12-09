import "server-only";
import type { SyncRunResult } from "../types";
import { fetchFootballSeasonMatches } from "./adapters/football-data-adapter";
import { fetchLolSeasonMatches } from "./adapters/pandascore-adapter";
import { executeSyncPipeline } from "./execute-sync";

/**
 * Syncs full-season fixtures for all football and LoL leagues in parallel with fault isolation.
 */
export const runSyncSeason = async (): Promise<SyncRunResult> => {
  return executeSyncPipeline("sync-season", [
    {
      sport: "football",
      fetchMatches: () => fetchFootballSeasonMatches(),
    },
    {
      sport: "lol",
      fetchMatches: () => fetchLolSeasonMatches(),
    },
  ]);
};
