"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeader } from "@/components/common/section-header";
import {
  SurfacePanel,
  SurfacePanelHeader,
  SurfacePanelList,
} from "@/components/common/surface-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatKoreanDateLabel } from "@/lib/date";
import { LEAGUE_BY_CODE } from "@/lib/sports";
import { cn } from "@/lib/utils";
import { useLivePolling } from "../hooks/use-live-polling";
import { useScrollToToday } from "../hooks/use-scroll-to-today";
import type {
  LeagueFilterValue,
  MatchCardItem,
  NearestMatchHint,
} from "../types";
import { groupMatchesByDate, parseLeagueFilterForSport } from "../utils";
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
  initialSelectedLeague: LeagueFilterValue;
  nearestHintsByLeague: Partial<Record<LeagueFilterValue, NearestMatchHint>>;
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
  initialSelectedLeague,
  nearestHintsByLeague,
}: LolMonthViewProps) {
  const searchParams = useSearchParams();
  const rawLeague = searchParams.get("league");
  const selectedLeague =
    rawLeague !== null
      ? parseLeagueFilterForSport("lol", rawLeague)
      : initialSelectedLeague;

  const handleSelectLeague = (league: LeagueFilterValue) => {
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        `/lol?year=${selectedYear}&month=${selectedMonth}&league=${league}`,
      );
    }
  };

  const { matches: polledMonthMatches } = useLivePolling(initialMatches);

  const matches = useMemo(
    () =>
      selectedLeague === "all"
        ? polledMonthMatches
        : polledMonthMatches.filter((m) => m.leagueCode === selectedLeague),
    [polledMonthMatches, selectedLeague],
  );

  const nearestMatchHint =
    matches.length === 0 ? (nearestHintsByLeague[selectedLeague] ?? null) : null;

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

  const leagueSummaryLabel =
    selectedLeague === "all" ? "전체 리그" : LEAGUE_BY_CODE[selectedLeague].name;

  const hintTarget = parseNearestHintTarget(
    nearestMatchHint,
    selectedYear,
    selectedLeague,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-border-strong pb-3.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span
            className="h-5 w-[3px] shrink-0 self-center bg-lol"
            aria-hidden="true"
          />
          <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            LoL
          </h1>
          <span className="font-mono text-xs font-medium text-muted-foreground">
            LCK · FST · MSI · EWC · 월즈
          </span>
        </div>

        {liveCount > 0 ? (
          <Badge variant="live" size="xs" className="font-mono tabular-nums">
            LIVE {liveCount}
          </Badge>
        ) : null}
      </div>

      {/* 2-tier controls */}
      <section
        aria-label="기간 및 리그 필터"
        className="rounded-sm border border-border bg-surface"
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
            onSelectLeague={handleSelectLeague}
          />
        </div>
      </section>

      {/* Month summary bar */}
      <SectionHeader
        title={`${selectedYear}년 ${selectedMonth}월`}
        meta={`${leagueSummaryLabel} · ${matches.length}경기`}
      />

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
      ) : (
        <div ref={containerRef} className="space-y-3">
          {dateGroups.map((group) => {
            const isToday = group.date === todayKst;
            const isNextMatch = !isToday && targetDate === group.date;
            const isHighlighted = highlightedDate === group.date;

            return (
              <SurfacePanel
                as="section"
                key={group.date}
                data-match-date={group.date}
                aria-label={`${formatKoreanDateLabel(group.date)} 경기`}
                className={cn(
                  "match-panel-virtualized scroll-mt-20",
                  isHighlighted && "match-card-arrived",
                )}
              >
                <SurfacePanelHeader>
                  <div className="flex items-center gap-2">
                    <h3 className="tabular-nums text-xs font-bold tracking-tight text-foreground">
                      {formatKoreanDateLabel(group.date)}
                    </h3>
                    {isToday ? (
                      <Badge size="xs">오늘</Badge>
                    ) : isNextMatch ? (
                      <Badge
                        variant="outline"
                        size="xs"
                        className="border-lol-border bg-lol-surface text-lol"
                      >
                        다음 경기
                      </Badge>
                    ) : null}
                  </div>
                  <span className="font-mono tabular-nums text-[11px] font-medium text-muted-foreground">
                    {group.matches.length}경기
                  </span>
                </SurfacePanelHeader>

                <SurfacePanelList>
                  {group.matches.map((match) => (
                    <MatchRow
                      key={match.id}
                      match={match}
                      shouldShowDate={false}
                      shouldShowLeague={selectedLeague === "all"}
                    />
                  ))}
                </SurfacePanelList>
              </SurfacePanel>
            );
          })}
        </div>
      )}
    </div>
  );
}
