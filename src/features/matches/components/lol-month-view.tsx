"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formatKoreanDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import { LEAGUE_BY_CODE } from "../constants";
import { useLivePolling } from "../hooks/use-live-polling";
import { useScrollToToday } from "../hooks/use-scroll-to-today";
import type {
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { getLatestUpdatedAtIso, groupMatchesByDate } from "../utils";
import { FreshnessIndicator } from "./freshness-indicator";
import { LeagueTabs } from "./league-tabs";
import { MatchRow } from "./match-row";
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
  const { matches, lastPolledAtIso, isPolling, hasActiveLiveTracking } =
    useLivePolling(initialMatches);

  const dateGroups = useMemo(() => groupMatchesByDate(matches), [matches]);
  const groupDates = useMemo(
    () => dateGroups.map((group) => group.date),
    [dateGroups],
  );

  const isCurrentMonth =
    selectedYear === currentKstYear && selectedMonth === currentKstMonth;

  const { containerRef, targetDate, highlightedDate } = useScrollToToday({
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

  const leagueSummaryLabel =
    selectedLeague === "all" ? "전체 리그" : LEAGUE_BY_CODE[selectedLeague].name;

  const hintTarget = parseNearestHintTarget(
    nearestMatchHint,
    selectedYear,
    selectedLeague,
  );

  return (
    <div className="space-y-4">
      {/* 2-tier controls */}
      <section
        aria-label="기간 및 리그 필터"
        className="rounded-lg border border-border bg-surface"
      >
        <div className="p-3 sm:p-3.5">
          <MonthTabs
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            currentKstYear={currentKstYear}
            currentKstMonth={currentKstMonth}
            selectedLeague={selectedLeague}
          />
        </div>
        <div className="border-t border-border-subtle px-3 py-2 sm:px-3.5">
          <LeagueTabs
            sport="lol"
            selectedLeague={selectedLeague}
            buildHref={(league) =>
              `/lol?year=${selectedYear}&month=${selectedMonth}&league=${league}`
            }
          />
        </div>
      </section>

      {/* Month summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="tabular-nums text-sm font-bold tracking-tight text-foreground sm:text-base">
            {selectedYear}년 {selectedMonth}월
          </h2>
          <span className="tabular-nums text-xs font-medium text-muted-foreground">
            {leagueSummaryLabel} · {matches.length}경기
          </span>
          {liveCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded border border-live-border bg-live-surface px-1.5 py-0.5 text-[11px] font-semibold text-live tabular-nums">
              LIVE {liveCount}
            </span>
          ) : null}
        </div>

        {matches.length > 0 ? (
          <FreshnessIndicator
            latestUpdatedAtIso={lastUpdatedIso}
            isPolling={isPolling}
            hasActiveLiveTracking={hasActiveLiveTracking}
          />
        ) : null}
      </div>

      {/* Match list or empty state */}
      {matches.length === 0 ? (
        <EmptyState
          title="선택한 기간에 경기가 없습니다"
          description={
            selectedLeague === "all"
              ? "다른 월을 선택하거나 가까운 일정으로 이동하세요."
              : `${LEAGUE_BY_CODE[selectedLeague].name} 경기가 없습니다.`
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
        <div ref={containerRef} className="space-y-3">
          {dateGroups.map((group) => {
            const isToday = group.date === todayKst;
            const isNextMatch = !isToday && targetDate === group.date;
            const isHighlighted = highlightedDate === group.date;

            return (
              <section
                key={group.date}
                data-match-date={group.date}
                aria-label={`${formatKoreanDateLabel(group.date)} 경기`}
                className={cn(
                  "scroll-mt-20 overflow-hidden rounded-lg border border-border bg-surface",
                  isHighlighted && "match-card-arrived",
                )}
              >
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-3.5 py-2 sm:px-4">
                  <div className="flex items-center gap-2">
                    <h3 className="tabular-nums text-xs font-semibold tracking-tight text-foreground">
                      {formatKoreanDateLabel(group.date)}
                    </h3>
                    {isToday ? (
                      <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                        오늘
                      </span>
                    ) : isNextMatch ? (
                      <span className="rounded border border-lol/25 bg-lol/10 px-1.5 py-0.5 text-[10px] font-semibold text-lol">
                        다음 경기
                      </span>
                    ) : null}
                  </div>
                  <span className="tabular-nums text-[11px] text-muted-foreground">
                    {group.matches.length}경기
                  </span>
                </div>

                <div className="divide-y divide-border-subtle">
                  {group.matches.map((match) => (
                    <MatchRow
                      key={match.id}
                      match={match}
                      shouldShowDate={false}
                      shouldShowLeague={selectedLeague === "all"}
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
