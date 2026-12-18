import "server-only";

import { and, asc, eq, inArray, or } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import { addDaysKst, getKstDateString } from "@/lib/date";
import { getDb } from "@/lib/db/client";
import { leagues, matches, SPORT_VALUES } from "@/lib/db/schema";
import type { Sport } from "@/lib/db/schema";

import type {
  FeaturedCandidateMatch,
  FeaturedCurationRunResult,
  SportFeaturedReport,
} from "../types";
import { requestFeaturedSelectionsForSport } from "./vertex-client";

const FEATURED_WINDOW_DAYS = 7;
const FEATURED_REVALIDATE_TAGS = ["matches-featured", "matches-week"] as const;

type SportCurationOutcome = {
  report: SportFeaturedReport;
  hasMutation: boolean;
};

const querySportCandidates = async (
  sport: Sport,
  targetDates: string[],
): Promise<FeaturedCandidateMatch[]> => {
  const db = getDb();
  const rows = await db
    .select({
      id: matches.id,
      sport: matches.sport,
      leagueCode: matches.leagueCode,
      leagueName: leagues.name,
      round: matches.round,
      homeTeamName: matches.homeTeamName,
      awayTeamName: matches.awayTeamName,
      status: matches.status,
      startTime: matches.startTime,
      matchDateKst: matches.matchDateKst,
    })
    .from(matches)
    .innerJoin(leagues, eq(matches.leagueCode, leagues.code))
    .where(
      and(
        eq(matches.sport, sport),
        or(
          and(
            inArray(matches.status, ["SCHEDULED", "LIVE"]),
            inArray(matches.matchDateKst, targetDates),
          ),
          eq(matches.status, "LIVE"),
        ),
      ),
    )
    .orderBy(asc(matches.startTime), asc(leagues.priority));

  return rows.map((row) => ({
    id: row.id,
    sport: row.sport,
    leagueCode: row.leagueCode,
    leagueName: row.leagueName,
    round: row.round,
    homeTeamName: row.homeTeamName,
    awayTeamName: row.awayTeamName,
    status: row.status === "LIVE" ? "LIVE" : "SCHEDULED",
    startTimeIso: row.startTime.toISOString(),
    matchDateKst: row.matchDateKst,
  }));
};

const curateSportFeatured = async (
  sport: Sport,
  now: Date,
  todayKst: string,
  targetDates: string[],
): Promise<SportCurationOutcome> => {
  const db = getDb();
  const candidates = await querySportCandidates(sport, targetDates);

  if (candidates.length === 0) {
    const clearedRows = await db
      .update(matches)
      .set({
        isFeatured: false,
        featuredRank: null,
        featuredReason: null,
        featuredSourceUrl: null,
        featuredUpdatedAt: null,
      })
      .where(and(eq(matches.sport, sport), eq(matches.isFeatured, true)))
      .returning({ id: matches.id });

    const clearedCount = clearedRows.length;

    return {
      report: {
        sport,
        ok: true,
        candidateCount: 0,
        selectedCount: 0,
        clearedCount,
        isAiCalled: false,
        isSkipped: true,
      },
      hasMutation: clearedCount > 0,
    };
  }

  try {
    const selections = await requestFeaturedSelectionsForSport(
      sport,
      todayKst,
      candidates,
    );

    const { clearedCount, selectedCount } = await db.transaction(async (tx) => {
      const clearedRows = await tx
        .update(matches)
        .set({
          isFeatured: false,
          featuredRank: null,
          featuredReason: null,
          featuredSourceUrl: null,
          featuredUpdatedAt: null,
        })
        .where(and(eq(matches.sport, sport), eq(matches.isFeatured, true)))
        .returning({ id: matches.id });

      await Promise.all(
        selections.map((selection) =>
          tx
            .update(matches)
            .set({
              isFeatured: true,
              featuredRank: selection.rank,
              featuredReason: selection.reason,
              featuredSourceUrl: null,
              featuredUpdatedAt: now,
            })
            .where(and(eq(matches.id, selection.matchId), eq(matches.sport, sport))),
        ),
      );

      return {
        clearedCount: clearedRows.length,
        selectedCount: selections.length,
      };
    });

    return {
      report: {
        sport,
        ok: true,
        candidateCount: candidates.length,
        selectedCount,
        clearedCount,
        isAiCalled: true,
      },
      hasMutation: clearedCount > 0 || selectedCount > 0,
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown featured curation error";

    return {
      report: {
        sport,
        ok: false,
        candidateCount: candidates.length,
        selectedCount: 0,
        clearedCount: 0,
        isAiCalled: true,
        error: message,
      },
      hasMutation: false,
    };
  }
};

/**
 * Curates AI-featured matches per sport over a 7-day KST window using Vertex AI
 * with per-sport fault isolation, zero-candidate short-circuiting, and transactional DB updates.
 */
export const runCurateFeatured = async (): Promise<FeaturedCurationRunResult> => {
  const startedAt = Date.now();
  const now = new Date();
  const todayKst = getKstDateString(now);
  const targetDates = Array.from({ length: FEATURED_WINDOW_DAYS }, (_, index) =>
    addDaysKst(todayKst, index),
  );

  const settled = await Promise.allSettled(
    SPORT_VALUES.map((sport) => curateSportFeatured(sport, now, todayKst, targetDates)),
  );

  const reports: SportFeaturedReport[] = [];
  let hasAnyMutation = false;

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    const sport = SPORT_VALUES[index];
    if (!outcome || !sport) {
      continue;
    }

    if (outcome.status === "fulfilled") {
      reports.push(outcome.value.report);
      if (outcome.value.hasMutation) {
        hasAnyMutation = true;
      }
    } else {
      const message =
        outcome.reason instanceof Error
          ? outcome.reason.message
          : "Unexpected featured curation rejection";
      reports.push({
        sport,
        ok: false,
        candidateCount: 0,
        selectedCount: 0,
        clearedCount: 0,
        isAiCalled: false,
        error: message,
      });
    }
  }

  const revalidatedTags: string[] = hasAnyMutation
    ? [...FEATURED_REVALIDATE_TAGS]
    : [];
  for (const tag of revalidatedTags) {
    revalidateTag(tag, tag === "matches-featured" ? { expire: 0 } : "max");
  }

  return {
    ok: reports.every((report) => report.ok),
    job: "sync-featured",
    durationMs: Date.now() - startedAt,
    reports,
    revalidatedTags,
  };
};
