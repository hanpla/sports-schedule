"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  formatKstMonthString,
  getDaysInMonth,
  getKstWeekdayLabel,
  shiftYearMonth,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
} from "../types";

export type DayStripProps = {
  selectedDate: string;
  todayKst: string;
  selectedLeague: LeagueFilterValue;
  calendarByDate: Record<string, FootballCalendarDaySummary>;
};

const buildFootballHref = (
  date: string,
  league: LeagueFilterValue,
): string => `/football?date=${date}&league=${league}`;

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** Monthly horizontal day selector with match-presence dots and month navigation. */
export function DayStrip({
  selectedDate,
  todayKst,
  selectedLeague,
  calendarByDate,
}: DayStripProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const selectedCellRef = useRef<HTMLAnchorElement | null>(null);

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

  useEffect(() => {
    const container = stripRef.current;
    const selectedEl = selectedCellRef.current;
    if (!container || !selectedEl) {
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const cellRect = selectedEl.getBoundingClientRect();
    const targetLeft =
      container.scrollLeft +
      (cellRect.left - containerRect.left) -
      (container.clientWidth - cellRect.width) / 2;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [selectedDate]);

  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);

  return (
    <section
      aria-label="월간 날짜 선택"
      className="rounded-xl border border-border bg-surface p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <div className="flex items-center gap-1">
          <Link
            href={buildFootballHref(prevTargetDate, selectedLeague)}
            aria-label={`이전 달 (${prevYearMonth.year}년 ${prevYearMonth.month}월)`}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-700 transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>

          <h2 className="tabular-nums px-2 text-sm font-bold tracking-tight text-foreground sm:text-base">
            {selectedYear}년 {selectedMonth}월
          </h2>

          <Link
            href={buildFootballHref(nextTargetDate, selectedLeague)}
            aria-label={`다음 달 (${nextYearMonth.year}년 ${nextYearMonth.month}월)`}
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-700 transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 text-[11px] font-medium text-muted-foreground sm:flex">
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
              경기 있음
            </span>
          </div>

          {isTodaySelected ? (
            <button
              type="button"
              disabled
              aria-label="현재 오늘 날짜 선택됨"
              className="inline-flex h-7 items-center rounded-md border border-border bg-surface-subtle px-2.5 text-xs font-medium text-muted-foreground/70"
            >
              오늘
            </button>
          ) : (
            <Link
              href={buildFootballHref(todayKst, selectedLeague)}
              className="inline-flex h-7 items-center rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
            >
              오늘
            </Link>
          )}
        </div>
      </div>

      <div
        ref={stripRef}
        role="region"
        aria-label={`${selectedYear}년 ${selectedMonth}월 일별 목록`}
        className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-border/70 pt-2.5 pb-0.5"
      >
        {days.map((day) => {
          const dateStr = `${selectedMonthStr}-${pad2(day)}`;
          const weekday = getKstWeekdayLabel(dateStr);
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === todayKst;
          const summary = calendarByDate[dateStr];
          const matchCount = summary?.count ?? 0;
          const hasLive = summary?.hasLive ?? false;
          const hasMatches = matchCount > 0;

          const weekdayColorClass = isSelected
            ? weekday === "일"
              ? "text-rose-200"
              : weekday === "토"
                ? "text-sky-200"
                : "text-slate-300"
            : !hasMatches
              ? "text-muted-foreground"
              : weekday === "일"
                ? "text-rose-700"
                : weekday === "토"
                  ? "text-sky-700"
                  : "text-muted-foreground";

          const dayLabel = `${selectedMonth}월 ${day}일 (${weekday})${isToday ? ", 오늘" : ""}${
            hasLive
              ? `, 진행 중 경기 포함 ${matchCount}경기`
              : hasMatches
                ? `, ${matchCount}경기`
                : ", 예정된 경기 없음"
          }`;

          return (
            <Link
              key={dateStr}
              ref={isSelected ? selectedCellRef : undefined}
              href={buildFootballHref(dateStr, selectedLeague)}
              aria-current={isSelected ? "date" : undefined}
              aria-label={dayLabel}
              className={cn(
                "flex w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                isSelected
                  ? "border-foreground bg-foreground text-white shadow-xs"
                  : isToday
                    ? "border-foreground/50 bg-surface ring-1 ring-foreground/20 hover:bg-surface-subtle"
                    : hasMatches
                      ? "border-transparent bg-surface hover:border-border hover:bg-surface-subtle"
                      : "border-transparent bg-surface-subtle/40 hover:border-border hover:bg-surface-subtle",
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
                  "tabular-nums text-sm leading-tight",
                  isSelected
                    ? "font-bold text-white"
                    : hasMatches
                      ? "font-semibold text-foreground"
                      : "font-normal text-muted-foreground",
                )}
              >
                {day}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 size-1.5 rounded-full",
                  hasLive
                    ? isSelected
                      ? "bg-rose-400"
                      : "bg-live"
                    : hasMatches
                      ? isSelected
                        ? "bg-emerald-400"
                        : "bg-football"
                      : "bg-transparent",
                )}
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
