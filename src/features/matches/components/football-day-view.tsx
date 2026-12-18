"use client";

import { useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import {
  SectionHeader,
  SectionHeaderMeta,
} from "@/components/common/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatKoreanDateLabel,
  getKstSundayWeekDates,
  isValidDateString,
} from "@/lib/date";
import { LEAGUE_BY_CODE } from "@/lib/sports";
import { useLivePolling } from "../hooks/use-live-polling";
import type {
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import {
  buildFootballCalendarByDate,
  buildFootballHref,
  findNearestMatchHintInMatches,
  groupMatchesByLeague,
  parseLeagueFilterForSport,
} from "../utils";
import { DayStrip } from "./day-strip";
import { LeagueTabs } from "./league-tabs";
import { MatchLeagueGroup } from "./match-league-group";

export type FootballDayViewProps = {
  initialSelectedDate: string;
  initialSelectedLeague: LeagueFilterValue;
  todayKst: string;
  loadedMonths: string[];
  initialMonthMatches: MatchCardItem[];
  nearestHintsByLeague: Partial<Record<LeagueFilterValue, NearestMatchHint>>;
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

const syncUrl = (date: string, league: LeagueFilterValue) => {
  if (typeof window !== "undefined") {
    window.history.replaceState(null, "", buildFootballHref(date, league));
  }
};

/** Interactive daily football schedule view with day strip, league filter, and live polling. */
export function FootballDayView({
  initialSelectedDate,
  initialSelectedLeague,
  todayKst,
  loadedMonths,
  initialMonthMatches,
  nearestHintsByLeague,
}: FootballDayViewProps) {
  const searchParams = useSearchParams();
  const loadedMonthSet = useMemo(
    () => new Set(loadedMonths),
    [loadedMonths],
  );

  const canSelectDateLocally = useCallback(
    (dateStr: string) =>
      getKstSundayWeekDates(dateStr).every((d) =>
        loadedMonthSet.has(d.slice(0, 7)),
      ),
    [loadedMonthSet],
  );

  const rawDate = searchParams.get("date");
  const selectedDate =
    rawDate && isValidDateString(rawDate) && canSelectDateLocally(rawDate)
      ? rawDate
      : initialSelectedDate;

  const rawLeague = searchParams.get("league");
  const selectedLeague =
    rawLeague !== null
      ? parseLeagueFilterForSport("football", rawLeague)
      : initialSelectedLeague;

  const handleSelectDate = (dateStr: string) => {
    syncUrl(dateStr, selectedLeague);
  };

  const handleSelectLeague = (league: LeagueFilterValue) => {
    syncUrl(selectedDate, league);
  };

  const { matches: polledMonthMatches } = useLivePolling(initialMonthMatches);

  const calendarByDate = useMemo(
    () => buildFootballCalendarByDate(polledMonthMatches, selectedLeague),
    [polledMonthMatches, selectedLeague],
  );

  const dayMatches = useMemo(
    () =>
      polledMonthMatches.filter(
        (m) =>
          m.matchDateKst === selectedDate &&
          (selectedLeague === "all" || m.leagueCode === selectedLeague),
      ),
    [polledMonthMatches, selectedDate, selectedLeague],
  );

  const nearestMatchHint = useMemo(() => {
    if (dayMatches.length > 0) {
      return null;
    }
    const localHint = findNearestMatchHintInMatches(
      polledMonthMatches,
      selectedDate,
      selectedLeague,
    );
    const globalHint = nearestHintsByLeague[selectedLeague] ?? null;
    if (localHint?.direction === "next") {
      return localHint;
    }
    if (globalHint?.direction === "next") {
      return globalHint;
    }
    return localHint ?? globalHint;
  }, [
    dayMatches.length,
    nearestHintsByLeague,
    polledMonthMatches,
    selectedDate,
    selectedLeague,
  ]);

  const isTodaySelected = selectedDate === todayKst;
  const liveCount = dayMatches.filter(
    (match) => match.status === "LIVE",
  ).length;
  const leagueGroups = useMemo(
    () => groupMatchesByLeague(dayMatches),
    [dayMatches],
  );

  const emptyDescription =
    selectedLeague !== "all"
      ? `${LEAGUE_BY_CODE[selectedLeague].name} 경기가 없습니다. 다른 날짜나 전체 리그를 확인하세요.`
      : "다른 날짜를 선택해 확인하세요.";

  const hintActionLabel = nearestMatchHint
    ? getNearestHintActionLabel(nearestMatchHint)
    : undefined;
  const isHintLocal = nearestMatchHint
    ? canSelectDateLocally(nearestMatchHint.matchDateKst)
    : false;
  const hintActionHref =
    nearestMatchHint && !isHintLocal
      ? buildFootballHref(nearestMatchHint.matchDateKst, selectedLeague)
      : undefined;
  const handleHintAction =
    nearestMatchHint && isHintLocal
      ? () => handleSelectDate(nearestMatchHint.matchDateKst)
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-border-strong pb-3.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span
            className="h-5 w-[3px] shrink-0 self-center bg-football"
            aria-hidden="true"
          />
          <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            해외축구
          </h1>
          <span className="font-mono text-xs font-medium text-muted-foreground">
            EPL · 라리가 · 분데스리가 · UCL
          </span>
        </div>

        {liveCount > 0 ? (
          <Badge variant="live" size="xs" className="font-mono tabular-nums">
            LIVE {liveCount}
          </Badge>
        ) : null}
      </div>

      <section
        aria-label="날짜 및 리그 필터"
        className="rounded-sm border border-border bg-surface"
      >
        <DayStrip
          selectedDate={selectedDate}
          todayKst={todayKst}
          selectedLeague={selectedLeague}
          calendarByDate={calendarByDate}
          canSelectDateLocally={canSelectDateLocally}
          onSelectDate={handleSelectDate}
        />

        <div className="border-t border-border-subtle px-3 py-2 sm:px-3.5">
          <LeagueTabs
            sport="football"
            selectedLeague={selectedLeague}
            onSelectLeague={handleSelectLeague}
          />
        </div>
      </section>

      <section
        aria-labelledby="football-selected-date-heading"
        className="space-y-3"
      >
        <SectionHeader
          id="football-selected-date-heading"
          title={formatKoreanDateLabel(selectedDate)}
        >
          {isTodaySelected ? <Badge size="xs">오늘</Badge> : null}
          <SectionHeaderMeta>{dayMatches.length}경기</SectionHeaderMeta>
        </SectionHeader>

        {dayMatches.length > 0 ? (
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
            onAction={handleHintAction}
            secondaryAction={
              selectedLeague !== "all" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectLeague("all")}
                >
                  전체 리그 보기
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </div>
  );
}
