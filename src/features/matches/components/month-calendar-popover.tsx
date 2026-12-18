"use client";

import { type ReactNode, type ToggleEvent, useId, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import {
  KST_WEEKDAY_LABELS,
  formatKstMonthString,
  getDaysInMonth,
  getKstWeekdayIndex,
  getKstWeekdayLabel,
  shiftYearMonth,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
} from "../types";
import { buildFootballHref } from "../utils";

export type MonthCalendarPopoverProps = {
  selectedDate: string;
  todayKst: string;
  selectedLeague: LeagueFilterValue;
  calendarByDate: Record<string, FootballCalendarDaySummary>;
  canSelectDateLocally: (dateStr: string) => boolean;
  onSelectDate: (dateStr: string) => void;
};

const pad2 = (value: number): string => String(value).padStart(2, "0");

type PopoverDateTargetProps = {
  targetDate: string;
  selectedLeague: LeagueFilterValue;
  canSelectDateLocally: (dateStr: string) => boolean;
  onSelectDate: (dateStr: string) => void;
  onClosePopover: () => void;
  className: string;
  ariaLabel?: string;
  ariaCurrent?: "date";
  children: ReactNode;
};

function PopoverDateTarget({
  targetDate,
  selectedLeague,
  canSelectDateLocally,
  onSelectDate,
  onClosePopover,
  className,
  ariaLabel,
  ariaCurrent,
  children,
}: PopoverDateTargetProps) {
  if (canSelectDateLocally(targetDate)) {
    return (
      <button
        type="button"
        onClick={() => {
          onSelectDate(targetDate);
          onClosePopover();
        }}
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
      onClick={onClosePopover}
      aria-current={ariaCurrent}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </Link>
  );
}

/** Native popover monthly calendar trigger and grid for jumping to any football match date. */
export function MonthCalendarPopover({
  selectedDate,
  todayKst,
  selectedLeague,
  calendarByDate,
  canSelectDateLocally,
  onSelectDate,
}: MonthCalendarPopoverProps) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const selectedYear = Number(selectedDate.slice(0, 4));
  const selectedMonth = Number(selectedDate.slice(5, 7));
  const selectedMonthStr = formatKstMonthString(selectedYear, selectedMonth);
  const todayMonthStr = todayKst.slice(0, 7);
  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);

  const prevYearMonth = shiftYearMonth(selectedYear, selectedMonth, -1);
  const prevMonthStr = formatKstMonthString(
    prevYearMonth.year,
    prevYearMonth.month,
  );
  const prevTargetDate =
    prevMonthStr === todayMonthStr ? todayKst : `${prevMonthStr}-01`;

  const nextYearMonth = shiftYearMonth(selectedYear, selectedMonth, 1);
  const nextMonthStr = formatKstMonthString(
    nextYearMonth.year,
    nextYearMonth.month,
  );
  const nextTargetDate =
    nextMonthStr === todayMonthStr ? todayKst : `${nextMonthStr}-01`;

  const isTodaySelected = selectedDate === todayKst;
  const leadingEmptyCount = getKstWeekdayIndex(`${selectedMonthStr}-01`);
  const emptyCells = Array.from(
    { length: leadingEmptyCount },
    (_, index) => index,
  );
  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    setIsOpen(event.newState === "open");
  };

  const handleClosePopover = () => {
    popoverRef.current?.hidePopover?.();
  };

  return (
    <>
      <button
        type="button"
        popoverTarget={popoverId}
        aria-expanded={isOpen}
        aria-label={`${selectedYear}년 ${selectedMonth}월 달력 ${isOpen ? "닫기" : "열기"}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 text-sm font-bold text-foreground tabular-nums transition-colors duration-150 ease-out hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
      >
        <CalendarDays
          className="size-3.5 text-muted-foreground"
          aria-hidden="true"
        />
        <span>
          {selectedYear}년 {selectedMonth}월
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform motion-reduce:transition-none",
            isOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      <div
        id={popoverId}
        ref={popoverRef}
        role="group"
        popover="auto"
        onToggle={handleToggle}
        aria-label={`${selectedYear}년 ${selectedMonth}월 달력`}
        className="calendar-popover w-[min(19rem,calc(100vw-2rem))] rounded-sm border border-border bg-surface text-foreground shadow-lg"
      >
        {isOpen ? (
          <div className="p-3">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <Link
                href={buildFootballHref(prevTargetDate, selectedLeague)}
                scroll={false}
                onClick={handleClosePopover}
                aria-label={`이전 달 (${prevYearMonth.year}년 ${prevYearMonth.month}월)`}
                className="inline-flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Link>

              <span className="text-sm font-bold text-foreground tabular-nums">
                {selectedYear}년 {selectedMonth}월
              </span>

              <Link
                href={buildFootballHref(nextTargetDate, selectedLeague)}
                scroll={false}
                onClick={handleClosePopover}
                aria-label={`다음 달 (${nextYearMonth.year}년 ${nextYearMonth.month}월)`}
                className="inline-flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-7 gap-1 border-t border-border-subtle pt-2 pb-1 text-center text-[11px] font-medium">
              {KST_WEEKDAY_LABELS.map((label) => (
                <span
                  key={label}
                  className={
                    label === "일"
                      ? "text-sunday"
                      : label === "토"
                        ? "text-saturday"
                        : "text-muted-foreground"
                  }
                >
                  {label}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {emptyCells.map((index) => (
                <span key={`empty-${index}`} aria-hidden="true" />
              ))}

              {days.map((day) => {
                const dateStr = `${selectedMonthStr}-${pad2(day)}`;
                const weekday = getKstWeekdayLabel(dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === todayKst;
                const summary = calendarByDate[dateStr];
                const matchCount = summary?.count ?? 0;
                const hasLive = summary?.hasLive ?? false;
                const hasMatches = matchCount > 0;

                const dayLabel = `${selectedMonth}월 ${day}일 (${weekday})${isToday ? ", 오늘" : ""}${
                  hasLive
                    ? `, 진행 중 경기 포함 ${matchCount}경기`
                    : hasMatches
                      ? `, ${matchCount}경기`
                      : ", 예정된 경기 없음"
                }`;

                const numberColorClass = isSelected
                  ? "font-bold text-primary-foreground"
                  : hasMatches
                    ? cn(
                        "font-semibold",
                        weekday === "일"
                          ? "text-sunday"
                          : weekday === "토"
                            ? "text-saturday"
                            : "text-foreground",
                      )
                    : "font-normal text-muted-foreground";

                return (
                  <PopoverDateTarget
                    key={dateStr}
                    targetDate={dateStr}
                    selectedLeague={selectedLeague}
                    canSelectDateLocally={canSelectDateLocally}
                    onSelectDate={onSelectDate}
                    onClosePopover={handleClosePopover}
                    ariaCurrent={isSelected ? "date" : undefined}
                    ariaLabel={dayLabel}
                    className={cn(
                      "flex h-9 flex-col items-center justify-center gap-0.5 rounded-sm border transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : isToday
                          ? "border-foreground/45 bg-surface hover:bg-surface-subtle"
                          : hasMatches
                            ? "border-transparent bg-surface hover:bg-surface-subtle"
                            : "border-transparent bg-transparent hover:bg-surface-subtle/60",
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono tabular-nums text-xs leading-none",
                        numberColorClass,
                      )}
                    >
                      {day}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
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
                  </PopoverDateTarget>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-border-subtle pt-2 font-mono text-[11px] text-muted-foreground">
              <div className="flex items-center gap-2.5">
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
                <span>오늘 선택됨</span>
              ) : (
                <PopoverDateTarget
                  targetDate={todayKst}
                  selectedLeague={selectedLeague}
                  canSelectDateLocally={canSelectDateLocally}
                  onSelectDate={onSelectDate}
                  onClosePopover={handleClosePopover}
                  className="rounded-sm font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                >
                  오늘로 이동
                </PopoverDateTarget>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
