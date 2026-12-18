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
const HIGHLIGHT_DURATION_MS = 1800;

const findTargetMatchDate = (dates: readonly string[], todayKst: string): string | null =>
  dates.includes(todayKst) ? todayKst : (dates.find((date) => date >= todayKst) ?? null);

const isElementComfortablyInViewport = (element: HTMLElement): boolean => {
  if (document.documentElement.scrollHeight <= window.innerHeight) return true;
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= TOP_SAFE_OFFSET_PX &&
    (rect.bottom <= window.innerHeight - BOTTOM_SAFE_OFFSET_PX ||
      rect.top <= window.innerHeight * TOP_ANCHOR_RATIO)
  );
};

/**
 * Smoothly scrolls the current KST month's today (or nearest upcoming) date section
 * to the viewport center once per month/league view when not already comfortably visible,
 * respecting `prefers-reduced-motion` and surfacing a temporary post-scroll arrival highlight.
 */
export const useScrollToToday = ({ isCurrentMonth, todayKst, dates, viewKey }: UseScrollToTodayParams) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrolledViewKeyRef = useRef<string | null>(null);
  const [highlightState, setHighlightState] = useState<{ viewKey: string; date: string } | null>(null);

  const targetDate = useMemo(
    () => (isCurrentMonth ? findTargetMatchDate(dates, todayKst) : null),
    [dates, isCurrentMonth, todayKst],
  );

  useEffect(() => {
    if (!isCurrentMonth || !targetDate) {
      scrolledViewKeyRef.current = null;
      return;
    }
    if (scrolledViewKeyRef.current === viewKey) return;

    let isCancelled = false;
    let didTrigger = false;
    let fallbackTimerId: number | null = null;

    const triggerHighlight = () => {
      if (didTrigger || isCancelled) return;
      didTrigger = true;
      window.removeEventListener("scrollend", triggerHighlight);
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
        fallbackTimerId = null;
      }
      setHighlightState({ viewKey, date: targetDate });
    };

    const frameId = window.requestAnimationFrame(() => {
      if (isCancelled) return;
      const targetSection = containerRef.current?.querySelector<HTMLElement>(`[data-match-date="${targetDate}"]`);
      if (!targetSection) return;

      scrolledViewKeyRef.current = viewKey;
      if (isElementComfortablyInViewport(targetSection)) return;

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.addEventListener("scrollend", triggerHighlight, { once: true });
      fallbackTimerId = window.setTimeout(triggerHighlight, prefersReducedMotion ? 50 : 600);
      targetSection.scrollIntoView({ behavior: prefersReducedMotion ? "instant" : "smooth", block: "center" });
    });

    return () => {
      isCancelled = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scrollend", triggerHighlight);
      if (fallbackTimerId !== null) window.clearTimeout(fallbackTimerId);
    };
  }, [isCurrentMonth, targetDate, viewKey]);

  useEffect(() => {
    if (!highlightState) return;
    const isStale = !isCurrentMonth || highlightState.viewKey !== viewKey;
    const timeoutId = window.setTimeout(() => setHighlightState(null), isStale ? 0 : HIGHLIGHT_DURATION_MS);
    return () => window.clearTimeout(timeoutId);
  }, [highlightState, isCurrentMonth, viewKey]);

  const highlightedDate = isCurrentMonth && highlightState?.viewKey === viewKey ? highlightState.date : null;
  return { containerRef, targetDate, highlightedDate };
};
