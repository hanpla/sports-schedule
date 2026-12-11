"use client";

import { useId, useMemo, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import { isMatchFavoritedWithSets } from "@/features/favorites/utils";
import { formatKoreanDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useLivePolling } from "../hooks/use-live-polling";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { getLatestUpdatedAtIso } from "../utils";
import { FreshnessIndicator } from "./freshness-indicator";
import { HomeSportSection } from "./home-sport-section";
import { MatchRow } from "./match-row";

type ViewOverride = "favorites" | "all" | null;

export type HomeWeekViewProps = {
  initialMatches: MatchCardItem[];
  weekDates: string[];
  todayKst: string;
  footballNextHint: NearestMatchHint | null;
  lolNextHint: NearestMatchHint | null;
};

/** Interactive weekly scoreboard dashboard with live polling and hydration-safe favorites filtering. */
export function HomeWeekView({
  initialMatches,
  weekDates,
  todayKst,
  footballNextHint,
  lolNextHint,
}: HomeWeekViewProps) {
  const liveHeadingId = useId();
  const [viewOverride, setViewOverride] = useState<ViewOverride>(null);

  const { matches, lastPolledAtIso, isPolling, hasActiveLiveTracking } =
    useLivePolling(initialMatches);
  const { leagueSet, teamKeySet, isHydrated, hasFavorites } = useFavorites();

  const isFavoritesActive = isHydrated && hasFavorites;
  const isFavoritesOnly = isFavoritesActive && viewOverride !== "all";

  const visibleMatches = useMemo(
    () =>
      isFavoritesOnly
        ? matches.filter((match) =>
            isMatchFavoritedWithSets(match, leagueSet, teamKeySet),
          )
        : matches,
    [isFavoritesOnly, leagueSet, matches, teamKeySet],
  );

  const liveMatches = useMemo(
    () => visibleMatches.filter((match) => match.status === "LIVE"),
    [visibleMatches],
  );

  const footballMatches = useMemo(
    () => visibleMatches.filter((match) => match.sport === "football"),
    [visibleMatches],
  );

  const lolMatches = useMemo(
    () => visibleMatches.filter((match) => match.sport === "lol"),
    [visibleMatches],
  );

  const startDate = weekDates[0] ?? todayKst;
  const endDate = weekDates[weekDates.length - 1] ?? todayKst;
  const weekRangeLabel =
    startDate === endDate
      ? formatKoreanDateLabel(startDate)
      : `${formatKoreanDateLabel(startDate)} – ${formatKoreanDateLabel(endDate)}`;

  const latestUpdatedIso = lastPolledAtIso ?? getLatestUpdatedAtIso(matches);

  const handleSelectFavoritesOnly = () => {
    setViewOverride("favorites");
  };

  const handleSelectAllMatches = () => {
    setViewOverride("all");
  };

  const shouldShowEmptyFavoritesState =
    isFavoritesOnly &&
    footballMatches.length === 0 &&
    lolMatches.length === 0;

  return (
    <div className="space-y-6">
      {/* Top bar: weekly title + range, freshness indicator, and favorites toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <h1 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
            이번 주 일정
          </h1>
          <span className="tabular-nums text-xs font-medium text-muted-foreground">
            {weekRangeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <FreshnessIndicator
            latestUpdatedAtIso={latestUpdatedIso}
            isPolling={isPolling}
            hasActiveLiveTracking={hasActiveLiveTracking}
          />

          {isFavoritesActive ? (
            <div
              role="group"
              aria-label="일정 보기 모드"
              className="inline-flex items-center rounded-md border border-border bg-surface p-0.5"
            >
              <button
                type="button"
                aria-pressed={isFavoritesOnly}
                onClick={handleSelectFavoritesOnly}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  isFavoritesOnly
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                내 즐겨찾기
              </button>
              <button
                type="button"
                aria-pressed={!isFavoritesOnly}
                onClick={handleSelectAllMatches}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  !isFavoritesOnly
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                전체
              </button>
            </div>
          ) : null}
        </div>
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
            <span className="text-[11px] font-medium text-muted-foreground">
              90초 자동 갱신
            </span>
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

      {/* 2. Weekly schedule by sport or empty favorites fallback */}
      {shouldShowEmptyFavoritesState ? (
        <EmptyState
          title="즐겨찾기한 이번 주 경기가 없습니다"
          description="전체 일정으로 전환하거나 상단 즐겨찾기에서 관심 리그와 팀을 관리하세요."
          secondaryAction={
            <Button size="sm" onClick={handleSelectAllMatches}>
              전체 일정 보기
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {!isFavoritesOnly || footballMatches.length > 0 ? (
            <HomeSportSection
              sport="football"
              matches={footballMatches}
              nextHint={footballNextHint}
            />
          ) : null}

          {!isFavoritesOnly || lolMatches.length > 0 ? (
            <HomeSportSection
              sport="lol"
              matches={lolMatches}
              nextHint={lolNextHint}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
