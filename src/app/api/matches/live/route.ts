import { NextResponse } from "next/server";
import { getActiveLiveMatchPatches } from "@/features/matches/queries";
import type { LiveMatchesResponse } from "@/features/matches/types";

export async function GET(): Promise<Response> {
  try {
    const patches = await getActiveLiveMatchPatches();
    const body: LiveMatchesResponse = {
      matches: patches,
      checkedAtIso: new Date().toISOString(),
    };

    return NextResponse.json(body, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error: unknown) {
    console.error("[GET /api/matches/live] Failed to load live patches:", error);
    return NextResponse.json(
      { error: "Failed to load live match updates" },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
