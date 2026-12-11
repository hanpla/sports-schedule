"use client";

import { useMemo } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formatKoreanDateLabel } from "@/lib/date";
import { LEAGUE_BY_CODE } from "../constants";
import { useLivePolling } from "../hooks/use-live-polling";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { getLatestUpdatedAtIso, groupMatchesByLeague } from "../utils";
import { DayStrip } from "./day-strip";
import { LeagueTabs } from "./league-tabs";
import { FreshnessIndicator } from "./freshness-indicator";
import { MatchLeagueGroup } from "./match-league-group";

export type FootballDayViewProps = {
  selectedDate: string;
  todayKst: string;
  selectedLeague: LeagueFilterValue;
  initialMatches: MatchCardItem[];
  calendarByDate: Record<string, FootballCalendarDaySummary>;
  nearestMatchHint: NearestMatchHint | null;
};

const formatHintMonthDay = (dateStr: string): string => {
  const month = dateStr.slice(5, 7);
  const day = dateStr.slice(8, 10);
  return `${month}월 ${day}일`;
};

const getNearestHintActionLabel = (hint: NearestMatchHint): string => {
  const monthDayLabel = formatHintMonthDay(hint.matchDateKst);
  if (hint.direction === "next") {
    return `${monthDayLabel} 경기 보기 →`;
  }
  return `최근 경기 보기 (${monthDayLabel}) →`;
};

/** Interactive daily football schedule view with day strip, league filter, and live polling. */
export function FootballDayView({
  selectedDate,
  todayKst,
  selectedLeague,
  initialMatches,
  calendarByDate,
  nearestMatchHint,
}: FootballDayViewProps) {
  const { matches, lastPolledAtIso, isPolling, hasActiveLiveTracking } =
    useLivePolling(initialMatches);

  const latestUpdatedAtIso =
    lastPolledAtIso ?? getLatestUpdatedAtIso(matches);
  const isTodaySelected = selectedDate === todayKst;
  const liveCount = matches.filter((match) => match.status === "LIVE").length;
  const leagueGroups = useMemo(() => groupMatchesByLeague(matches), [matches]);

  const emptyDescription =
    selectedLeague !== "all"
      ? `${LEAGUE_BY_CODE[selectedLeague].name} 경기가 없습니다. 다른 날짜나 전체 리그를 확인하세요.`
      : "다른 날짜를 선택해 확인하세요.";

  const hintActionLabel = nearestMatchHint
    ? getNearestHintActionLabel(nearestMatchHint)
    : undefined;
  const hintActionHref = nearestMatchHint
    ? `/football?date=${nearestMatchHint.matchDateKst}&league=${selectedLeague}`
    : undefined;

  return (
    <div className="space-y-4">
      <section
        aria-label="날짜 및 리그 필터"
        className="rounded-lg border border-border bg-surface"
      >
        <DayStrip
          selectedDate={selectedDate}
          todayKst={todayKst}
          selectedLeague={selectedLeague}
          calendarByDate={calendarByDate}
        />

        <div className="border-t border-border-subtle px-3 py-2 sm:px-3.5">
          <LeagueTabs
            sport="football"
            selectedLeague={selectedLeague}
            buildHref={(league) => `/football?date=${selectedDate}&league=${league}`}
          />
        </div>
      </section>

      <section aria-labelledby="football-selected-date-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="football-selected-date-heading"
              className="tabular-nums text-sm font-bold tracking-tight text-foreground sm:text-base"
            >
              {formatKoreanDateLabel(selectedDate)}
            </h2>
            {isTodaySelected ? (
              <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                오늘
              </span>
            ) : null}
            <span className="tabular-nums text-xs font-medium text-muted-foreground">
              {matches.length}경기
            </span>
            {liveCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded border border-live-border bg-live-surface px-1.5 py-0.5 text-[11px] font-semibold text-live tabular-nums">
                LIVE {liveCount}
              </span>
            ) : null}
          </div>

          {matches.length > 0 ? (
            <FreshnessIndicator
              latestUpdatedAtIso={latestUpdatedAtIso}
              isPolling={isPolling}
              hasActiveLiveTracking={hasActiveLiveTracking}
            />
          ) : null}
        </div>

        {matches.length > 0 ? (
          <div className="space-y-3">
            {leagueGroups.map((group) => (
              <MatchLeagueGroup
                key={group.leagueCode}
                group={group}
                shouldShowDate={false}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="선택한 날짜에 경기가 없습니다"
            description={emptyDescription}
            actionLabel={hintActionLabel}
            actionHref={hintActionHref}
            secondaryAction={
              selectedLeague !== "all" ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/football?date=${selectedDate}&league=all`}>
                    전체 리그 보기
                  </Link>
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </div>
  );
}
