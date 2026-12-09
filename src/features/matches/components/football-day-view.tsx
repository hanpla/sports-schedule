"use client";

import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatKoreanDateLabel, formatKstUpdatedTime } from "@/lib/date";
import { LEAGUE_BY_CODE } from "../constants";
import { useLivePolling } from "../hooks/use-live-polling";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { getLatestUpdatedAtIso } from "../utils";
import { DayStrip } from "./day-strip";
import { FootballLeagueTabs } from "./football-league-tabs";
import { MatchCard } from "./match-card";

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

  const emptyDescription =
    selectedLeague !== "all"
      ? `${LEAGUE_BY_CODE[selectedLeague].name} 일정을 다른 날짜에서 확인하거나 전체 리그로 전환해 보세요.`
      : "다른 날짜를 선택해 해외축구 일정을 확인해 보세요.";

  const hintActionLabel = nearestMatchHint
    ? getNearestHintActionLabel(nearestMatchHint)
    : undefined;
  const hintActionHref = nearestMatchHint
    ? `/football?date=${nearestMatchHint.matchDateKst}&league=${selectedLeague}`
    : undefined;

  return (
    <div className="space-y-4">
      <DayStrip
        selectedDate={selectedDate}
        todayKst={todayKst}
        selectedLeague={selectedLeague}
        calendarByDate={calendarByDate}
      />

      <FootballLeagueTabs
        selectedDate={selectedDate}
        selectedLeague={selectedLeague}
      />

      <section aria-labelledby="football-selected-date-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="football-selected-date-heading"
              className="tabular-nums text-base font-bold tracking-tight text-foreground sm:text-lg"
            >
              {formatKoreanDateLabel(selectedDate)}
            </h2>
            {isTodaySelected ? (
              <Badge
                variant="outline"
                className="border-football/30 bg-emerald-50 text-football"
              >
                오늘
              </Badge>
            ) : null}
            <Badge variant="secondary" className="tabular-nums">
              {matches.length}경기
            </Badge>
            {liveCount > 0 ? (
              <Badge variant="live" className="tabular-nums">
                LIVE {liveCount}
              </Badge>
            ) : null}
          </div>

          {matches.length > 0 && latestUpdatedAtIso ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {hasActiveLiveTracking ? (
                <span
                  className="size-1.5 rounded-full bg-live"
                  aria-hidden="true"
                />
              ) : null}
              <span className="tabular-nums">
                {isPolling
                  ? "스코어 갱신 중..."
                  : `최종 갱신 ${formatKstUpdatedTime(latestUpdatedAtIso)}`}
              </span>
            </div>
          ) : null}
        </div>

        {matches.length > 0 ? (
          <div className="space-y-2.5">
            {matches.map((match) => (
              <MatchCard key={match.id} match={match} shouldShowDate={false} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="선택한 날짜에 예정된 경기가 없습니다."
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
