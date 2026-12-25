"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  addDaysKst,
  formatKstMonthString,
  getKstSundayWeekDates,
  getKstWeekdayLabel,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
} from "../types";
import { buildFootballHref } from "../utils";
import { MonthCalendarPopover } from "./month-calendar-popover";

export type DayStripProps = {
  selectedDate: string;
  todayKst: string;
  selectedLeague: LeagueFilterValue;
  calendarByDate: Record<string, FootballCalendarDaySummary>;
  canSelectDateLocally: (dateStr: string) => boolean;
  onSelectDate: (dateStr: string) => void;
};

type DateNavigationTargetProps = {
  targetDate: string;
  selectedLeague: LeagueFilterValue;
  canSelectDateLocally: (dateStr: string) => boolean;
  onSelectDate: (dateStr: string) => void;
  className: string;
  ariaLabel?: string;
  ariaCurrent?: "date";
  children: ReactNode;
};

function DateNavigationTarget({
  targetDate,
  selectedLeague,
  canSelectDateLocally,
  onSelectDate,
  className,
  ariaLabel,
  ariaCurrent,
  children,
}: DateNavigationTargetProps) {
  if (canSelectDateLocally(targetDate)) {
    return (
      <button
        type="button"
        onClick={() => onSelectDate(targetDate)}
        aria-current={ariaCurrent}
        aria-label={ariaLabel}
        className={className}
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      href={buildFootballHref(targetDate, selectedLeague)}
      scroll={false}
      aria-current={ariaCurrent}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </Link>
  );
}

/** Weekly 7-day selector with a monthly calendar popover and week navigation. */
export function DayStrip({
  selectedDate,
  todayKst,
  selectedLeague,
  calendarByDate,
  canSelectDateLocally,
  onSelectDate,
}: DayStripProps) {
  const selectedYear = Number(selectedDate.slice(0, 4));
  const selectedMonth = Number(selectedDate.slice(5, 7));
  const selectedMonthStr = formatKstMonthString(selectedYear, selectedMonth);
  const isTodaySelected = selectedDate === todayKst;

  const weekDates = getKstSundayWeekDates(selectedDate);
  const weekStartDate = weekDates[0] ?? selectedDate;
  const weekEndDate = weekDates[weekDates.length - 1] ?? selectedDate;
  const prevWeekDate = addDaysKst(weekStartDate, -1);
  const nextWeekDate = addDaysKst(weekEndDate, 1);

  return (
    <div className="p-3 sm:p-3.5">
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <MonthCalendarPopover
          selectedDate={selectedDate}
          todayKst={todayKst}
          selectedLeague={selectedLeague}
          calendarByDate={calendarByDate}
          canSelectDateLocally={canSelectDateLocally}
          onSelectDate={onSelectDate}
        />

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 font-mono text-[11px] text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1">
              <span
                className="size-1.5 rounded-full bg-live"
                aria-hidden="true"
              />
              LIVE
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="size-1.5 rounded-full bg-football"
                aria-hidden="true"
              />
              경기
            </span>
          </div>

          {isTodaySelected ? (
            <button
              type="button"
              disabled
              aria-label="현재 오늘 날짜 선택됨"
              className="inline-flex h-7 items-center rounded-sm border border-border bg-surface-subtle px-2.5 text-xs font-medium text-muted-foreground opacity-60"
            >
              오늘
            </button>
          ) : (
            <DateNavigationTarget
              targetDate={todayKst}
              selectedLeague={selectedLeague}
              canSelectDateLocally={canSelectDateLocally}
              onSelectDate={onSelectDate}
              className="inline-flex h-7 items-center rounded-sm border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors duration-150 ease-out hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              오늘
            </DateNavigationTarget>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 border-t border-border-subtle pt-2.5 sm:gap-1.5">
        <DateNavigationTarget
          targetDate={prevWeekDate}
          selectedLeague={selectedLeague}
          canSelectDateLocally={canSelectDateLocally}
          onSelectDate={onSelectDate}
          ariaLabel="이전 주 토요일로 이동"
          className="inline-flex h-14 w-7 shrink-0 items-center justify-center rounded-sm border border-transparent text-muted-foreground transition-colors duration-150 ease-out hover:border-border hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:w-8"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </DateNavigationTarget>

        <div
          role="region"
          aria-label={`${selectedYear}년 ${selectedMonth}월 주간 일별 목록`}
          className="grid min-w-0 flex-1 grid-cols-7 gap-1 sm:gap-1.5"
        >
          {weekDates.map((dateStr) => {
            const dayMonth = Number(dateStr.slice(5, 7));
            const dayNumber = Number(dateStr.slice(8, 10));
            const isOtherMonth = dateStr.slice(0, 7) !== selectedMonthStr;
            const displayDay = isOtherMonth
              ? `${dayMonth}/${dayNumber}`
              : String(dayNumber);

            const weekday = getKstWeekdayLabel(dateStr);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayKst;
            const summary = calendarByDate[dateStr];
            const matchCount = summary?.count ?? 0;
            const hasLive = summary?.hasLive ?? false;
            const hasMatches = matchCount > 0;

            const weekdayColorClass = isSelected
              ? "text-primary-foreground/80"
              : !hasMatches
                ? "text-muted-foreground"
                : weekday === "일"
                  ? "text-sunday"
                  : weekday === "토"
                    ? "text-saturday"
                    : "text-muted-foreground";

            const dayLabel = `${dayMonth}월 ${dayNumber}일 (${weekday})${isToday ? ", 오늘" : ""}${
              hasLive
                ? `, 진행 중 경기 포함 ${matchCount}경기`
                : hasMatches
                  ? `, ${matchCount}경기`
                  : ", 예정된 경기 없음"
            }`;

            return (
              <DateNavigationTarget
                key={dateStr}
                targetDate={dateStr}
                selectedLeague={selectedLeague}
                canSelectDateLocally={canSelectDateLocally}
                onSelectDate={onSelectDate}
                ariaCurrent={isSelected ? "date" : undefined}
                ariaLabel={dayLabel}
                className={cn(
                  "flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-sm border py-1.5 transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : isToday
                      ? "border-foreground/45 bg-surface hover:bg-surface-subtle"
                      : hasMatches
                        ? "border-transparent bg-surface hover:bg-surface-subtle"
                        : "border-transparent bg-transparent hover:bg-surface-subtle/60",
                  isOtherMonth && !isSelected && "opacity-75",
                )}
              >
                <span
                  className={cn(
                    "text-[11px] leading-none font-medium",
                    weekdayColorClass,
                  )}
                >
                  {weekday}
                </span>
                <span
                  className={cn(
                    "font-display whitespace-nowrap tabular-nums",
                    isOtherMonth ? "text-xs sm:text-sm" : "text-[17px]",
                    "leading-tight",
                    isSelected
                      ? "font-bold text-primary-foreground"
                      : hasMatches
                        ? "font-semibold text-foreground"
                        : "font-normal text-muted-foreground",
                  )}
                >
                  {displayDay}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 size-1.5 rounded-full",
                    hasLive
                      ? isSelected
                        ? "bg-live-border"
                        : "bg-live"
                      : hasMatches
                        ? isSelected
                          ? "bg-football-border"
                          : "bg-football"
                        : "bg-transparent",
                  )}
                />
              </DateNavigationTarget>
            );
          })}
        </div>

        <DateNavigationTarget
          targetDate={nextWeekDate}
          selectedLeague={selectedLeague}
          canSelectDateLocally={canSelectDateLocally}
          onSelectDate={onSelectDate}
          ariaLabel="다음 주 일요일로 이동"
          className="inline-flex h-14 w-7 shrink-0 items-center justify-center rounded-sm border border-transparent text-muted-foreground transition-colors duration-150 ease-out hover:border-border hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:w-8"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </DateNavigationTarget>
      </div>
    </div>
  );
}
