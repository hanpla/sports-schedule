"use client";

import { useId, useMemo } from "react";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import { isMatchTeamFavoritedWithSet } from "@/features/favorites/utils";
import { formatKoreanDateLabel } from "@/lib/date";
import { useLivePolling } from "../hooks/use-live-polling";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { HomeFavoriteTeamsSection } from "./home-favorite-teams-section";
import { HomeSportSection } from "./home-sport-section";
import { MatchRow } from "./match-row";

export type HomeWeekViewProps = {
  initialMatches: MatchCardItem[];
  weekDates: string[];
  todayKst: string;
  footballNextHint: NearestMatchHint | null;
  lolNextHint: NearestMatchHint | null;
};

/** Interactive weekly scoreboard dashboard with live polling and favorite teams overview. */
export function HomeWeekView({
  initialMatches,
  weekDates,
  todayKst,
  footballNextHint,
  lolNextHint,
}: HomeWeekViewProps) {
  const liveHeadingId = useId();

  const { matches } = useLivePolling(initialMatches);
  const { teamKeySet, isHydrated } = useFavorites();

  const shouldShowFavoriteTeams = isHydrated && teamKeySet.size > 0;

  const liveMatches = useMemo(
    () => matches.filter((match) => match.status === "LIVE"),
    [matches],
  );

  const favoriteTeamMatches = useMemo(
    () =>
      shouldShowFavoriteTeams
        ? matches.filter((match) =>
            isMatchTeamFavoritedWithSet(match, teamKeySet),
          )
        : [],
    [matches, shouldShowFavoriteTeams, teamKeySet],
  );

  const footballMatches = useMemo(
    () => matches.filter((match) => match.sport === "football"),
    [matches],
  );

  const lolMatches = useMemo(
    () => matches.filter((match) => match.sport === "lol"),
    [matches],
  );

  const startDate = weekDates[0] ?? todayKst;
  const endDate = weekDates[weekDates.length - 1] ?? todayKst;
  const weekRangeLabel =
    startDate === endDate
      ? formatKoreanDateLabel(startDate)
      : `${formatKoreanDateLabel(startDate)} – ${formatKoreanDateLabel(endDate)}`;

  return (
    <div className="space-y-6">
      {/* Top bar: weekly title + range */}
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h1 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
          이번 주 일정
        </h1>
        <span className="tabular-nums text-xs font-medium text-muted-foreground">
          {weekRangeLabel}
        </span>
      </div>

      {/* 1. LIVE matches highlighted panel */}
      {liveMatches.length > 0 ? (
        <section
          aria-labelledby={liveHeadingId}
          className="overflow-hidden rounded-lg border border-live-border bg-surface"
        >
          <div className="flex items-center justify-between gap-2 border-b border-live-border bg-live-surface/70 px-3.5 py-2 sm:px-4">
            <div className="flex items-center gap-2">
              <span
                className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              <h2
                id={liveHeadingId}
                className="text-xs font-bold tracking-tight text-live"
              >
                진행 중
              </h2>
              <span className="tabular-nums text-xs font-semibold text-live">
                {liveMatches.length}
              </span>
            </div>
          </div>

          <div className="divide-y divide-border-subtle">
            {liveMatches.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                shouldShowDate
                shouldShowLeague
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* 2. Favorited teams combined schedule */}
      {shouldShowFavoriteTeams ? (
        <HomeFavoriteTeamsSection matches={favoriteTeamMatches} />
      ) : null}

      {/* 3. Full 7-day weekly schedule by sport */}
      <div className="space-y-6">
        <HomeSportSection
          sport="football"
          matches={footballMatches}
          nextHint={footballNextHint}
        />

        <HomeSportSection
          sport="lol"
          matches={lolMatches}
          nextHint={lolNextHint}
        />
      </div>
    </div>
  );
}
