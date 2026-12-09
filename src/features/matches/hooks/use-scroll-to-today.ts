"use client";

import { useEffect, useMemo, useRef } from "react";

type UseScrollToTodayParams = {
  isCurrentMonth: boolean;
  todayKst: string;
  dates: readonly string[];
  viewKey: string;
};

const findTargetMatchDate = (
  dates: readonly string[],
  todayKst: string,
): string | null => {
  if (dates.length === 0) {
    return null;
  }

  if (dates.includes(todayKst)) {
    return todayKst;
  }

  const upcomingDates = dates.filter((date) => date >= todayKst).sort();
  return upcomingDates[0] ?? null;
};

/**
 * Smoothly scrolls the current KST month's today (or nearest upcoming) date section
 * into view once per month/league view, respecting `prefers-reduced-motion`.
 */
export const useScrollToToday = ({
  isCurrentMonth,
  todayKst,
  dates,
  viewKey,
}: UseScrollToTodayParams) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrolledViewKeyRef = useRef<string | null>(null);

  const targetDate = useMemo(
    () => (isCurrentMonth ? findTargetMatchDate(dates, todayKst) : null),
    [dates, isCurrentMonth, todayKst],
  );

  useEffect(() => {
    if (!isCurrentMonth) {
      scrolledViewKeyRef.current = null;
      return;
    }

    if (!targetDate) {
      return;
    }

    if (scrolledViewKeyRef.current === viewKey) {
      return;
    }

    const container = containerRef.current;
    if (!container) {
      return;
    }

    const targetSection = container.querySelector<HTMLElement>(
      `[data-match-date="${targetDate}"]`,
    );
    if (!targetSection) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    targetSection.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });

    scrolledViewKeyRef.current = viewKey;
  }, [isCurrentMonth, targetDate, viewKey]);

  return {
    containerRef,
    targetDate,
  };
};
