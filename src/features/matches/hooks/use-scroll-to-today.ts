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
const STICKY_HEADER_HEIGHT_PX = 56;
const DEFAULT_SCROLL_DURATION_MS = 550;
const REDUCED_SCROLL_DURATION_MS = 320;
const MIN_SCROLL_DISTANCE_PX = 2;
const HIGHLIGHT_DURATION_MS = 1800;
const USER_SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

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

const animateScrollToElement = (
  element: HTMLElement,
  durationMs: number,
  signal: AbortSignal,
): Promise<boolean> => {
  if (signal.aborted) {
    return Promise.resolve(false);
  }

  const root = document.scrollingElement ?? document.documentElement;
  const startTop = root.scrollTop;
  const rect = element.getBoundingClientRect();
  const absoluteElementTop = startTop + rect.top;
  const rawTargetTop =
    absoluteElementTop +
    rect.height / 2 -
    window.innerHeight / 2 -
    STICKY_HEADER_HEIGHT_PX / 2;
  const maxScrollTop = Math.max(0, root.scrollHeight - window.innerHeight);
  const targetTop = Math.max(0, Math.min(rawTargetTop, maxScrollTop));
  const distance = targetTop - startTop;

  if (Math.abs(distance) <= MIN_SCROLL_DISTANCE_PX) {
    root.scrollTop = targetTop;
    return Promise.resolve(true);
  }

  return new Promise<boolean>((resolve) => {
    let rafId: number | null = null;
    let isSettled = false;

    const cleanup = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      signal.removeEventListener("abort", handleInterrupt);
      window.removeEventListener("wheel", handleInterrupt);
      window.removeEventListener("touchstart", handleInterrupt);
      window.removeEventListener("pointerdown", handleInterrupt);
      window.removeEventListener("keydown", handleKeyDown);
    };

    const finish = (didComplete: boolean) => {
      if (isSettled) {
        return;
      }
      isSettled = true;
      cleanup();
      resolve(didComplete);
    };

    const handleInterrupt = () => {
      finish(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (USER_SCROLL_KEYS.has(event.key)) {
        finish(false);
      }
    };

    signal.addEventListener("abort", handleInterrupt, { once: true });
    window.addEventListener("wheel", handleInterrupt, { passive: true });
    window.addEventListener("touchstart", handleInterrupt, { passive: true });
    window.addEventListener("pointerdown", handleInterrupt, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    const startTime = performance.now();

    const step = (currentTime: number) => {
      if (isSettled || signal.aborted) {
        finish(false);
        return;
      }

      const progress =
        durationMs <= 0
          ? 1
          : Math.max(0, Math.min((currentTime - startTime) / durationMs, 1));

      root.scrollTop = startTop + distance * easeOutCubic(progress);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
        return;
      }

      finish(true);
    };

    rafId = window.requestAnimationFrame(step);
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
    let outerFrameId: number | null = null;
    let innerFrameId: number | null = null;

    outerFrameId = window.requestAnimationFrame(() => {
      innerFrameId = window.requestAnimationFrame(() => {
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
        const durationMs = prefersReducedMotion
          ? REDUCED_SCROLL_DURATION_MS
          : DEFAULT_SCROLL_DURATION_MS;

        void (async () => {
          const didComplete = await animateScrollToElement(
            targetSection,
            durationMs,
            abortController.signal,
          );

          if (
            didComplete &&
            !abortController.signal.aborted &&
            scrollId === scrollIdRef.current
          ) {
            setHighlightState({ viewKey, date: targetDate });
          }
        })();
      });
    });

    return () => {
      if (outerFrameId !== null) {
        window.cancelAnimationFrame(outerFrameId);
      }
      if (innerFrameId !== null) {
        window.cancelAnimationFrame(innerFrameId);
      }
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
