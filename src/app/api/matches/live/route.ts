import { NextResponse } from "next/server";
import { z } from "zod";
import { getLiveMatchPatchesByIds } from "@/features/matches/queries";
import type { LiveMatchesResponse } from "@/features/matches/types";

const liveIdsSchema = z.array(z.string().uuid()).max(50);

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawIds = searchParams.get("ids") ?? "";
  const candidateIds = rawIds
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  const parsed = liveIdsSchema.safeParse(candidateIds);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid match IDs parameter" },
      {
        status: 400,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  try {
    const patches = await getLiveMatchPatchesByIds(parsed.data);
    const body: LiveMatchesResponse = {
      matches: patches,
      checkedAtIso: new Date().toISOString(),
    };

    return NextResponse.json(body, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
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
