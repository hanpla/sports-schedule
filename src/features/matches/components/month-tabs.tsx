"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { LeagueFilterValue } from "../types";

const MIN_YEAR = 2020;
const MAX_YEAR = 2035;
const MONTH_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export type MonthTabsProps = {
  selectedYear: number;
  selectedMonth: number;
  currentKstYear: number;
  currentKstMonth: number;
  selectedLeague: LeagueFilterValue;
};

const buildLolMonthHref = (
  year: number,
  month: number,
  league: LeagueFilterValue,
): string => `/lol?year=${year}&month=${month}&league=${league}`;

/** Top-tier year switcher and 12-month scrollable pill bar for LoL monthly navigation. */
export function MonthTabs({
  selectedYear,
  selectedMonth,
  currentKstYear,
  currentKstMonth,
  selectedLeague,
}: MonthTabsProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedMonthRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const target = selectedMonthRef.current;
    if (!container || !target) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetLeft =
      container.scrollLeft +
      (targetRect.left - containerRect.left) -
      (containerRect.width - targetRect.width) / 2;

    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [selectedMonth, selectedYear]);

  const canGoPrevYear = selectedYear > MIN_YEAR;
  const canGoNextYear = selectedYear < MAX_YEAR;
  const isViewingCurrentMonth =
    selectedYear === currentKstYear && selectedMonth === currentKstMonth;

  return (
    <nav aria-label="월별 일정 선택" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
          {canGoPrevYear ? (
            <Link
              href={buildLolMonthHref(
                selectedYear - 1,
                selectedMonth,
                selectedLeague,
              )}
              aria-label={`${selectedYear - 1}년으로 이동`}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-md text-slate-300"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </span>
          )}

          <span className="tabular-nums min-w-[4.5rem] px-2 text-center text-sm font-bold text-foreground">
            {selectedYear}년
          </span>

          {canGoNextYear ? (
            <Link
              href={buildLolMonthHref(
                selectedYear + 1,
                selectedMonth,
                selectedLeague,
              )}
              aria-label={`${selectedYear + 1}년으로 이동`}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-md text-slate-300"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </span>
          )}
        </div>

        {!isViewingCurrentMonth ? (
          <Link
            href={buildLolMonthHref(
              currentKstYear,
              currentKstMonth,
              selectedLeague,
            )}
            className="inline-flex h-8 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
          >
            이번 달
          </Link>
        ) : null}
      </div>

      <div
        ref={scrollContainerRef}
        className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-lg border border-border bg-surface-subtle p-1"
      >
        {MONTH_NUMBERS.map((month) => {
          const isSelected = month === selectedMonth;
          const isCurrentKstMonth =
            selectedYear === currentKstYear && month === currentKstMonth;

          return (
            <Link
              key={month}
              ref={isSelected ? selectedMonthRef : undefined}
              href={buildLolMonthHref(selectedYear, month, selectedLeague)}
              aria-current={isSelected ? "page" : undefined}
              className={cn(
                "tabular-nums relative inline-flex shrink-0 items-center justify-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 sm:flex-1 sm:px-2",
                isSelected
                  ? "bg-foreground font-semibold text-white shadow-xs"
                  : "text-muted-foreground hover:bg-surface hover:text-foreground",
              )}
            >
              <span>{month}월</span>
              {isCurrentKstMonth && !isSelected ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-lol"
                  />
                  <span className="sr-only"> (현재 달)</span>
                </>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
