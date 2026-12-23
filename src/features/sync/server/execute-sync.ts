import "server-only";
import type { Sport } from "@/lib/db/schema";
import type {
  AdapterFetchResult,
  ChangedMatchTarget,
  SportSyncReport,
  StandingsSyncRunResult,
  SyncJobName,
  SyncRunResult,
} from "../types";
import { revalidateChangedMatches } from "./revalidate";
import { upsertMatchesResult } from "./upsert-matches";

export type SportSyncTask = {
  sport: Sport;
  shouldSkip?: boolean;
  fetchMatches?: () => Promise<AdapterFetchResult>;
};

const runSingleSportTask = async (
  task: SportSyncTask,
): Promise<{
  report: SportSyncReport;
  changedTargets: ChangedMatchTarget[];
}> => {
  if (task.shouldSkip || !task.fetchMatches) {
    return {
      report: {
        sport: task.sport,
        ok: true,
        fetchedCount: 0,
        upsertedCount: 0,
        changedCount: 0,
        isSkipped: true,
      },
      changedTargets: [],
    };
  }

  try {
    const fetchResult = await task.fetchMatches();
    const summary = await upsertMatchesResult(fetchResult);

    return {
      report: {
        sport: task.sport,
        ok: true,
        fetchedCount: summary.fetchedCount,
        upsertedCount: summary.upsertedCount,
        changedCount: summary.changedTargets.length,
      },
      changedTargets: summary.changedTargets,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown sync error";
    return {
      report: {
        sport: task.sport,
        ok: false,
        fetchedCount: 0,
        upsertedCount: 0,
        changedCount: 0,
        error: message,
      },
      changedTargets: [],
    };
  }
};

export type ExecuteSyncOptions = {
  onChangedTargets?: (
    targets: ChangedMatchTarget[],
  ) => Promise<StandingsSyncRunResult | null>;
};

/**
 * Executes sport-level sync tasks concurrently with `Promise.allSettled` fault isolation,
 * upserts changed rows, and invalidates affected Next.js cache tags.
 */
export const executeSyncPipeline = async (
  job: SyncJobName,
  tasks: SportSyncTask[],
  options?: ExecuteSyncOptions,
): Promise<SyncRunResult> => {
  const startedAt = Date.now();
  const settled = await Promise.allSettled(
    tasks.map((task) => runSingleSportTask(task)),
  );

  const reports: SportSyncReport[] = [];
  const allChangedTargets: ChangedMatchTarget[] = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    const task = tasks[index];
    if (!outcome || !task) {
      continue;
    }

    if (outcome.status === "fulfilled") {
      reports.push(outcome.value.report);
      allChangedTargets.push(...outcome.value.changedTargets);
    } else {
      const message =
        outcome.reason instanceof Error
          ? outcome.reason.message
          : "Unexpected sync task rejection";
      reports.push({
        sport: task.sport,
        ok: false,
        fetchedCount: 0,
        upsertedCount: 0,
        changedCount: 0,
        error: message,
      });
    }
  }

  const matchRevalidatedTags = revalidateChangedMatches(allChangedTargets, {
    shouldExpireImmediately: job === "sync-live",
  });

  let standingsSync: StandingsSyncRunResult | null = null;
  if (options?.onChangedTargets && allChangedTargets.length > 0) {
    try {
      standingsSync = await options.onChangedTargets(allChangedTargets);
    } catch (error: unknown) {
      console.error("[sync] Follow-up standings sync failed:", error);
      standingsSync = null;
    }
  }

  const revalidatedTags = standingsSync
    ? Array.from(
        new Set([...matchRevalidatedTags, ...standingsSync.revalidatedTags]),
      )
    : matchRevalidatedTags;
  const durationMs = Date.now() - startedAt;

  return {
    ok: reports.every((report) => report.ok),
    job,
    durationMs,
    reports,
    revalidatedTags,
    ...(standingsSync ? { standingsSync } : {}),
  };
};
