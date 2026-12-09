"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatKoreanDateLabel, formatKstUpdatedTime } from "@/lib/date";
import { LEAGUE_BY_CODE } from "../constants";
import { useLivePolling } from "../hooks/use-live-polling";
import { useScrollToToday } from "../hooks/use-scroll-to-today";
import type {
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { getLatestUpdatedAtIso, groupMatchesByDate } from "../utils";
import { LolLeagueTabs } from "./lol-league-tabs";
import { MatchCard } from "./match-card";
import { MonthTabs } from "./month-tabs";

export type LolMonthViewProps = {
  initialMatches: MatchCardItem[];
  selectedYear: number;
  selectedMonth: number;
  selectedMonthKst: string;
  currentKstYear: number;
  currentKstMonth: number;
  todayKst: string;
  selectedLeague: LeagueFilterValue;
  nearestMatchHint: NearestMatchHint | null;
};

type ParsedHintTarget = {
  year: number;
  month: number;
  actionLabel: string;
  actionHref: string;
};

const parseNearestHintTarget = (
  hint: NearestMatchHint | null,
  selectedYear: number,
  selectedLeague: LeagueFilterValue,
): ParsedHintTarget | null => {
  if (!hint) {
    return null;
  }

  const [yearPart, monthPart] = hint.matchMonthKst.split("-");
  const hintYear = Number.parseInt(yearPart ?? "", 10);
  const hintMonth = Number.parseInt(monthPart ?? "", 10);

  if (
    !Number.isInteger(hintYear) ||
    !Number.isInteger(hintMonth) ||
    hintMonth < 1 ||
    hintMonth > 12
  ) {
    return null;
  }

  const monthLabel =
    hintYear === selectedYear
      ? `${hintMonth}월`
      : `${hintYear}년 ${hintMonth}월`;

  const actionLabel =
    hint.direction === "next"
      ? `${monthLabel} 일정 보기 →`
      : `가장 최근 일정 (${monthLabel}) 보기 →`;

  return {
    year: hintYear,
    month: hintMonth,
    actionLabel,
    actionHref: `/lol?year=${hintYear}&month=${hintMonth}&league=${selectedLeague}`,
  };
};

/** Interactive LoL monthly schedule view with 2-tier controls, live polling, and auto-scroll to today. */
export function LolMonthView({
  initialMatches,
  selectedYear,
  selectedMonth,
  selectedMonthKst,
  currentKstYear,
  currentKstMonth,
  todayKst,
  selectedLeague,
  nearestMatchHint,
}: LolMonthViewProps) {
  const { matches, lastPolledAtIso, isPolling } =
    useLivePolling(initialMatches);

  const dateGroups = useMemo(() => groupMatchesByDate(matches), [matches]);
  const groupDates = useMemo(
    () => dateGroups.map((group) => group.date),
    [dateGroups],
  );

  const isCurrentMonth =
    selectedYear === currentKstYear && selectedMonth === currentKstMonth;

  const { containerRef } = useScrollToToday({
    isCurrentMonth,
    todayKst,
    dates: groupDates,
    viewKey: `${selectedMonthKst}:${selectedLeague}`,
  });

  const liveCount = useMemo(
    () => matches.filter((match) => match.status === "LIVE").length,
    [matches],
  );

  const lastUpdatedIso = lastPolledAtIso ?? getLatestUpdatedAtIso(matches);
  const lastUpdatedLabel = lastUpdatedIso
    ? formatKstUpdatedTime(lastUpdatedIso)
    : null;

  const leagueSummaryLabel =
    selectedLeague === "all" ? "전체 리그" : LEAGUE_BY_CODE[selectedLeague].name;

  const hintTarget = parseNearestHintTarget(
    nearestMatchHint,
    selectedYear,
    selectedLeague,
  );

  return (
    <div className="space-y-5">
      {/* 2-tier Pill controls */}
      <section
        aria-label="기간 및 리그 필터"
        className="space-y-3 rounded-xl border border-border bg-surface p-3.5 sm:p-4"
      >
        <MonthTabs
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          currentKstYear={currentKstYear}
          currentKstMonth={currentKstMonth}
          selectedLeague={selectedLeague}
        />
        <div className="border-t border-border/70 pt-2.5">
          <LolLeagueTabs
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            selectedLeague={selectedLeague}
          />
        </div>
      </section>

      {/* Month summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="tabular-nums text-sm font-semibold text-foreground">
            {selectedYear}년 {selectedMonth}월 · {leagueSummaryLabel} · 총{" "}
            {matches.length}경기
          </p>
          {liveCount > 0 ? (
            <Badge variant="live" className="gap-1.5">
              <span
                className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span className="tabular-nums">LIVE {liveCount}</span>
            </Badge>
          ) : null}
        </div>

        {lastUpdatedLabel ? (
          <p className="tabular-nums flex items-center gap-1.5 text-xs text-muted-foreground">
            {isPolling ? (
              <span
                className="size-1.5 animate-pulse rounded-full bg-lol motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
            <span>최종 갱신 {lastUpdatedLabel}</span>
          </p>
        ) : null}
      </div>

      {/* Match list or empty state */}
      {matches.length === 0 ? (
        <EmptyState
          title="선택한 기간에 예정된 경기가 없습니다."
          description={
            selectedLeague === "all"
              ? "다른 월을 선택하거나 가까운 일정으로 바로 이동해 보세요."
              : `${LEAGUE_BY_CODE[selectedLeague].name} 리그의 해당 월 경기가 없습니다.`
          }
          actionLabel={hintTarget?.actionLabel}
          actionHref={hintTarget?.actionHref}
          secondaryAction={
            selectedLeague !== "all" ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/lol?year=${selectedYear}&month=${selectedMonth}&league=all`}
                >
                  전체 리그 보기
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div ref={containerRef} className="space-y-6">
          {dateGroups.map((group) => {
            const isToday = group.date === todayKst;

            return (
              <section
                key={group.date}
                data-match-date={group.date}
                aria-label={`${formatKoreanDateLabel(group.date)} 경기`}
                className="scroll-mt-28 lg:scroll-mt-6"
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-border pb-1.5">
                  <div className="flex items-center gap-2">
                    <h2 className="tabular-nums text-sm font-bold tracking-tight text-foreground">
                      {formatKoreanDateLabel(group.date)}
                    </h2>
                    {isToday ? (
                      <Badge
                        variant="default"
                        className="border-transparent bg-lol px-1.5 py-0 text-[11px] font-semibold text-white"
                      >
                        오늘
                      </Badge>
                    ) : null}
                  </div>
                  <span className="tabular-nums text-xs font-medium text-muted-foreground">
                    {group.matches.length}경기
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.matches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      shouldShowDate={false}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
