"use client";

import { useId, useMemo } from "react";
import {
  SurfacePanel,
  SurfacePanelHeader,
  SurfacePanelList,
} from "@/components/common/surface-panel";
import { Badge } from "@/components/ui/badge";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import { isMatchTeamFavoritedWithSet } from "@/features/favorites/utils";
import { formatKoreanDateLabel } from "@/lib/date";
import type { Sport } from "@/lib/db/schema";
import { useHomeSectionPreferences } from "../hooks/use-home-section-preferences";
import { useLivePolling } from "../hooks/use-live-polling";
import type {
  FeaturedMatchItem,
  LiveMatchPatch,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { HomeFavoriteTeamsSection } from "./home-favorite-teams-section";
import { HomeFeaturedSection } from "./home-featured-section";
import { HomeSectionSettingsSheet } from "./home-section-settings-sheet";
import { HomeSportSection } from "./home-sport-section";
import { MatchRow } from "./match-row";

export type HomeWeekViewProps = {
  initialMatches: MatchCardItem[];
  initialFeaturedMatches: FeaturedMatchItem[];
  weekDates: string[];
  todayKst: string;
  footballNextHint: NearestMatchHint | null;
  lolNextHint: NearestMatchHint | null;
};

const applyLivePatchToFeatured = (
  match: FeaturedMatchItem,
  patch: LiveMatchPatch | undefined,
): FeaturedMatchItem => {
  if (!patch) {
    return match;
  }

  const baseUpdatedMs = Date.parse(match.updatedAtIso);
  const patchUpdatedMs = Date.parse(patch.updatedAtIso);
  if (
    !Number.isNaN(baseUpdatedMs) &&
    !Number.isNaN(patchUpdatedMs) &&
    patchUpdatedMs < baseUpdatedMs
  ) {
    return match;
  }

  return {
    ...match,
    homeScore: patch.homeScore,
    awayScore: patch.awayScore,
    status: patch.status,
    statusDetail: patch.statusDetail,
    updatedAtIso: patch.updatedAtIso,
  };
};

/** Interactive weekly scoreboard dashboard with live polling and favorite teams overview. */
export function HomeWeekView({
  initialMatches,
  initialFeaturedMatches,
  weekDates,
  todayKst,
  footballNextHint,
  lolNextHint,
}: HomeWeekViewProps) {
  const liveHeadingId = useId();

  const { order, shouldShowFeatured, visibleSports, hiddenSportSet } =
    useHomeSectionPreferences();

  const { matches, patchMap } = useLivePolling(initialMatches, {
    extraTrackedMatches: initialFeaturedMatches,
  });
  const { teamKeySet, isHydrated } = useFavorites();

  const visibleFeaturedMatches = useMemo(() => {
    if (!shouldShowFeatured || initialFeaturedMatches.length === 0) {
      return [];
    }

    const sportOrderMap = new Map(order.map((sport, index) => [sport, index]));

    return initialFeaturedMatches
      .filter((match) => !hiddenSportSet.has(match.sport))
      .map((match) => applyLivePatchToFeatured(match, patchMap[match.id]))
      .sort((a, b) => {
        const orderDiff =
          (sportOrderMap.get(a.sport) ?? 99) -
          (sportOrderMap.get(b.sport) ?? 99);
        if (orderDiff !== 0) {
          return orderDiff;
        }
        if (a.featuredRank !== b.featuredRank) {
          return a.featuredRank - b.featuredRank;
        }
        return a.startTimeIso.localeCompare(b.startTimeIso);
      });
  }, [
    shouldShowFeatured,
    initialFeaturedMatches,
    order,
    hiddenSportSet,
    patchMap,
  ]);

  const shouldShowFavoriteTeams = isHydrated && teamKeySet.size > 0;

  const liveMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          match.status === "LIVE" && !hiddenSportSet.has(match.sport),
      ),
    [matches, hiddenSportSet],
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

  const sportSectionMap: Record<
    Sport,
    { matches: MatchCardItem[]; nextHint: NearestMatchHint | null }
  > = {
    football: {
      matches: footballMatches,
      nextHint: footballNextHint,
    },
    lol: {
      matches: lolMatches,
      nextHint: lolNextHint,
    },
  };

  const startDate = weekDates[0] ?? todayKst;
  const endDate = weekDates[weekDates.length - 1] ?? todayKst;
  const weekRangeLabel =
    startDate === endDate
      ? formatKoreanDateLabel(startDate)
      : `${formatKoreanDateLabel(startDate)} – ${formatKoreanDateLabel(endDate)}`;

  return (
    <div className="space-y-8">
      {/* Swiss Editorial Masthead: weekly title + range + live count + section settings */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-border-strong pb-3.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            이번 주 일정
          </h1>
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {weekRangeLabel}
          </span>
          {liveMatches.length > 0 ? (
            <Badge
              variant="live"
              size="xs"
              className="self-center font-mono tabular-nums"
            >
              LIVE {liveMatches.length}
            </Badge>
          ) : null}
        </div>

        <HomeSectionSettingsSheet />
      </div>

      {/* 1. LIVE matches highlighted panel */}
      {liveMatches.length > 0 ? (
        <SurfacePanel
          as="section"
          tone="live"
          aria-labelledby={liveHeadingId}
        >
          <SurfacePanelHeader tone="live">
            <div className="flex items-center gap-2">
              <span
                className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              <h2
                id={liveHeadingId}
                className="font-mono text-[11px] font-semibold tracking-wider text-live"
              >
                진행 중
              </h2>
            </div>
            <span className="font-mono text-[11px] font-semibold text-live tabular-nums">
              {liveMatches.length}경기
            </span>
          </SurfacePanelHeader>

          <SurfacePanelList>
            {liveMatches.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                shouldShowDate
                shouldShowLeague
              />
            ))}
          </SurfacePanelList>
        </SurfacePanel>
      ) : null}

      {/* 1.5. AI Featured matches */}
      {visibleFeaturedMatches.length > 0 ? (
        <HomeFeaturedSection matches={visibleFeaturedMatches} />
      ) : null}

      {/* 2. Favorited teams combined schedule */}
      {shouldShowFavoriteTeams ? (
        <HomeFavoriteTeamsSection matches={favoriteTeamMatches} />
      ) : null}

      {/* 3. Full 7-day weekly schedule by sport */}
      <div className="space-y-8">
        {visibleSports.map((sport) => {
          const section = sportSectionMap[sport];
          return (
            <HomeSportSection
              key={sport}
              sport={sport}
              matches={section.matches}
              nextHint={section.nextHint}
            />
          );
        })}
      </div>
    </div>
  );
}
