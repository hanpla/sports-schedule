import { NextResponse } from "next/server";
import { runCurateFeatured } from "@/features/featured/server/curate-featured";
import type { FeaturedCurationRunResult } from "@/features/featured/types";
import { verifyCronAuthorization } from "@/features/sync/server/cron-auth";
import { runSyncLive } from "@/features/sync/server/sync-live";
import { runSyncSchedule } from "@/features/sync/server/sync-schedule";
import { runSyncSeason } from "@/features/sync/server/sync-season";
import { runSyncStandings } from "@/features/sync/server/sync-standings";
import type {
  StandingsSyncRunResult,
  SyncRunResult,
} from "@/features/sync/types";

export const maxDuration = 60;

type CronJobResult =
  | SyncRunResult
  | StandingsSyncRunResult
  | FeaturedCurationRunResult;

const CRON_JOB_RUNNERS: Record<string, () => Promise<CronJobResult>> = {
  "sync-live": runSyncLive,
  "sync-schedule": runSyncSchedule,
  "sync-season": runSyncSeason,
  "sync-standings": () => runSyncStandings(),
  "sync-featured": runCurateFeatured,
};

const hasAnySuccessfulReport = (result: CronJobResult): boolean => {
  switch (result.job) {
    case "sync-live":
      return result.reports.some((report) => report.ok && !report.isSkipped);
    case "sync-standings":
      return result.reports.some((report) => report.ok);
    case "sync-featured":
      return result.reports.some((report) => report.ok);
    case "sync-schedule":
    case "sync-season":
      return result.reports.some((report) => report.ok);
  }
};

export async function POST(
  request: Request,
  context: { params: Promise<{ job: string }> },
): Promise<Response> {
  if (!verifyCronAuthorization(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  const { job } = await context.params;
  const runJob = Object.hasOwn(CRON_JOB_RUNNERS, job)
    ? CRON_JOB_RUNNERS[job]
    : undefined;

  if (!runJob) {
    return NextResponse.json(
      { ok: false, error: "Unknown cron job" },
      { status: 404 },
    );
  }

  try {
    const result = await runJob();
    const hasAnySuccess = hasAnySuccessfulReport(result);
    const status = result.ok || hasAnySuccess ? 200 : 500;
    return NextResponse.json(result, { status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal sync error";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}
