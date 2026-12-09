import { NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/features/sync/server/cron-auth";
import { runSyncLive } from "@/features/sync/server/sync-live";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  if (!verifyCronAuthorization(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const result = await runSyncLive();
    const hasAnyExecutedSuccess = result.reports.some(
      (report) => report.ok && !report.isSkipped,
    );
    const status = result.ok || hasAnyExecutedSuccess ? 200 : 500;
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
