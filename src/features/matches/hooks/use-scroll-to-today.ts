"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type UseScrollToTodayParams = {
  isCurrentMonth: boolean;
  todayKst: string;
  dates: readonly string[];
  viewKey: string;
};

const TOP_SAFE_OFFSET_PX = 80;
const BOTTOM_SAFE_OFFSET_PX = 24;
const TOP_ANCHOR_RATIO = 0.45;
const SCROLL_IDLE_TIMEOUT_MS = 120;
const INITIAL_SCROLL_WAIT_MS = 160;
const HIGHLIGHT_DURATION_MS = 1800;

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

const isElementComfortablyInViewport = (element: HTMLElement): boolean => {
  if (document.documentElement.scrollHeight <= window.innerHeight) {
    return true;
  }

  const rect = element.getBoundingClientRect();
  return (
    rect.top >= TOP_SAFE_OFFSET_PX &&
    (rect.bottom <= window.innerHeight - BOTTOM_SAFE_OFFSET_PX ||
      rect.top <= window.innerHeight * TOP_ANCHOR_RATIO)
  );
};

const scrollIntoViewAsync = (
  element: HTMLElement,
  options: ScrollIntoViewOptions,
  signal: AbortSignal,
): Promise<void> => {
  if (signal.aborted) {
    return Promise.resolve();
  }

  const result: unknown = element.scrollIntoView(options);
  if (result instanceof Promise) {
    return result.then(() => undefined);
  }

  return new Promise<void>((resolve) => {
    let isSettled = false;
    let idleTimerId: number | null = null;

    const cleanup = () => {
      window.removeEventListener("scrollend", handleFinish);
      window.removeEventListener("scroll", handleScroll);
      signal.removeEventListener("abort", handleFinish);
      if (idleTimerId !== null) {
        window.clearTimeout(idleTimerId);
        idleTimerId = null;
      }
    };

    const handleFinish = () => {
      if (isSettled) {
        return;
      }
      isSettled = true;
      cleanup();
      resolve();
    };

    const resetIdleTimer = (delayMs: number) => {
      if (idleTimerId !== null) {
        window.clearTimeout(idleTimerId);
      }
      idleTimerId = window.setTimeout(handleFinish, delayMs);
    };

    const handleScroll = () => {
      resetIdleTimer(SCROLL_IDLE_TIMEOUT_MS);
    };

    window.addEventListener("scrollend", handleFinish, { once: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    signal.addEventListener("abort", handleFinish, { once: true });
    resetIdleTimer(INITIAL_SCROLL_WAIT_MS);
  });
};

/**
 * Smoothly scrolls the current KST month's today (or nearest upcoming) date section
 * to the viewport center once per month/league view when not already comfortably visible,
 * respecting `prefers-reduced-motion` and surfacing a temporary post-scroll arrival highlight.
 */
export const useScrollToToday = ({
  isCurrentMonth,
  todayKst,
  dates,
  viewKey,
}: UseScrollToTodayParams) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrolledViewKeyRef = useRef<string | null>(null);
  const scrollIdRef = useRef(0);
  const [highlightState, setHighlightState] = useState<{
    viewKey: string;
    date: string;
  } | null>(null);

  const targetDate = useMemo(
    () => (isCurrentMonth ? findTargetMatchDate(dates, todayKst) : null),
    [dates, isCurrentMonth, todayKst],
  );

  useEffect(() => {
    if (!isCurrentMonth || !targetDate) {
      scrolledViewKeyRef.current = null;
      return;
    }

    if (scrolledViewKeyRef.current === viewKey) {
      return;
    }

    const abortController = new AbortController();
    const scrollId = ++scrollIdRef.current;

    const frameId = window.requestAnimationFrame(() => {
      if (abortController.signal.aborted || scrollId !== scrollIdRef.current) {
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

      scrolledViewKeyRef.current = viewKey;

      if (isElementComfortablyInViewport(targetSection)) {
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      void (async () => {
        await scrollIntoViewAsync(
          targetSection,
          {
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "center",
          },
          abortController.signal,
        );

        if (abortController.signal.aborted || scrollId !== scrollIdRef.current) {
          return;
        }

        setHighlightState({ viewKey, date: targetDate });
      })();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      abortController.abort();
    };
  }, [isCurrentMonth, targetDate, viewKey]);

  useEffect(() => {
    if (!highlightState) {
      return;
    }

    const isStale = !isCurrentMonth || highlightState.viewKey !== viewKey;
    const timeoutId = window.setTimeout(
      () => {
        setHighlightState(null);
      },
      isStale ? 0 : HIGHLIGHT_DURATION_MS,
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [highlightState, isCurrentMonth, viewKey]);

  const highlightedDate =
    isCurrentMonth && highlightState?.viewKey === viewKey
      ? highlightState.date
      : null;

  return {
    containerRef,
    targetDate,
    highlightedDate,
  };
};
