"use client";

import { useId, useMemo, useState } from "react";
import { CalendarRange, RefreshCw } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import { isMatchFavorited } from "@/features/favorites/utils";
import { formatKoreanDateLabel, formatKstUpdatedTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useLivePolling } from "../hooks/use-live-polling";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { getLatestUpdatedAtIso } from "../utils";
import { HomeSportSection } from "./home-sport-section";
import { MatchCard } from "./match-card";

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
  const { favorites, isHydrated, hasFavorites } = useFavorites();

  const isFavoritesActive = isHydrated && hasFavorites;
  const isFavoritesOnly = isFavoritesActive && viewOverride !== "all";

  const visibleMatches = useMemo(
    () =>
      isFavoritesOnly
        ? matches.filter((match) => isMatchFavorited(match, favorites))
        : matches,
    [favorites, isFavoritesOnly, matches],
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
  const updatedTimeLabel = latestUpdatedIso
    ? `최종 갱신 ${formatKstUpdatedTime(latestUpdatedIso)}`
    : "최종 갱신 대기 중";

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
      {/* Control bar: weekly range, freshness timestamp, and favorites toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
            <CalendarRange
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{weekRangeLabel}</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            <RefreshCw
              className={cn(
                "size-3",
                isPolling && "animate-spin motion-reduce:animate-none",
                hasActiveLiveTracking && !isPolling && "text-live",
              )}
              aria-hidden="true"
            />
            <span>{updatedTimeLabel}</span>
          </span>
        </div>

        {isFavoritesActive ? (
          <div
            role="group"
            aria-label="일정 보기 모드"
            className="inline-flex items-center rounded-lg border border-border bg-surface-subtle p-0.5"
          >
            <button
              type="button"
              aria-pressed={isFavoritesOnly}
              onClick={handleSelectFavoritesOnly}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                isFavoritesOnly
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              내 즐겨찾기만
            </button>
            <button
              type="button"
              aria-pressed={!isFavoritesOnly}
              onClick={handleSelectAllMatches}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                !isFavoritesOnly
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              전체 일정
            </button>
          </div>
        ) : null}
      </div>

      {/* 1. LIVE matches highlighted section */}
      {liveMatches.length > 0 ? (
        <section
          aria-labelledby={liveHeadingId}
          className="space-y-3 rounded-xl border border-red-200 bg-red-50/40 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="size-2 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              <h2
                id={liveHeadingId}
                className="text-base font-bold tracking-tight text-foreground"
              >
                LIVE 진행 중 경기
              </h2>
              <Badge variant="live" className="tabular-nums">
                {liveMatches.length}경기
              </Badge>
            </div>
            <span className="text-[11px] font-medium text-red-700">
              90초마다 자동 갱신
            </span>
          </div>

          <div className="space-y-2.5">
            {liveMatches.map((match) => (
              <MatchCard key={match.id} match={match} shouldShowDate />
            ))}
          </div>
        </section>
      ) : null}

      {/* 2. Weekly schedule by sport or empty favorites fallback */}
      {shouldShowEmptyFavoritesState ? (
        <EmptyState
          title="즐겨찾기한 팀·리그의 이번 주 경기가 없습니다."
          description="전체 일정을 확인하거나 내 즐겨찾기 관리에서 관심 리그와 팀을 조정해 보세요."
          secondaryAction={
            <Button size="sm" onClick={handleSelectAllMatches}>
              전체 일정 보기
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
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
