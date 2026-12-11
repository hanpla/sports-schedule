"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MatchStatus } from "@/lib/db/schema";
import type { LiveMatchPatch, LiveMatchesResponse, MatchCardItem } from "../types";
import {
  LIVE_POST_KICKOFF_WINDOW_MS,
  LIVE_PRE_KICKOFF_WINDOW_MS,
  isMatchLiveOrImminent,
  mergeLivePatches,
} from "../utils";

const DEFAULT_POLL_INTERVAL_MS = 90_000;
const MAX_WAKEUP_DELAY_MS = 24 * 60 * 60 * 1000;
const MATCH_STATUS_VALUES = [
  "SCHEDULED",
  "LIVE",
  "FINISHED",
  "POSTPONED",
  "CANCELED",
] as const satisfies readonly MatchStatus[];
const MATCH_STATUS_SET: ReadonlySet<string> = new Set(MATCH_STATUS_VALUES);

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isMatchStatus = (v: unknown): v is MatchStatus =>
  typeof v === "string" && MATCH_STATUS_SET.has(v);

const isLiveMatchPatch = (v: unknown): v is LiveMatchPatch =>
  isRecord(v) &&
  typeof v.id === "string" &&
  (v.homeScore === null || (typeof v.homeScore === "number" && Number.isFinite(v.homeScore))) &&
  (v.awayScore === null || (typeof v.awayScore === "number" && Number.isFinite(v.awayScore))) &&
  isMatchStatus(v.status) &&
  (v.statusDetail === null || typeof v.statusDetail === "string") &&
  typeof v.updatedAtIso === "string";

const parseLiveMatchesResponse = (value: unknown): LiveMatchesResponse | null => {
  if (!isRecord(value) || !Array.isArray(value.matches) || typeof value.checkedAtIso !== "string") {
    return null;
  }
  const matches: LiveMatchPatch[] = [];
  for (const item of value.matches) {
    if (!isLiveMatchPatch(item)) return null;
    matches.push(item);
  }
  return { matches, checkedAtIso: value.checkedAtIso };
};

const isPatchChanged = (
  current: Pick<MatchCardItem, "homeScore" | "awayScore" | "status" | "statusDetail" | "updatedAtIso">,
  patch: LiveMatchPatch,
): boolean => {
  const currentMs = Date.parse(current.updatedAtIso);
  const patchMs = Date.parse(patch.updatedAtIso);
  if (!Number.isNaN(currentMs) && !Number.isNaN(patchMs) && patchMs < currentMs) return false;
  return (
    current.homeScore !== patch.homeScore ||
    current.awayScore !== patch.awayScore ||
    current.status !== patch.status ||
    current.statusDetail !== patch.statusDetail ||
    current.updatedAtIso !== patch.updatedAtIso
  );
};

const getNextWakeupDelayMs = (matches: MatchCardItem[], nowMs: number): number | null => {
  let nextDelayMs: number | null = null;
  for (const match of matches) {
    if (match.status !== "SCHEDULED") continue;
    const startMs = Date.parse(match.startTimeIso);
    if (Number.isNaN(startMs)) continue;
    for (const delay of [
      startMs - LIVE_PRE_KICKOFF_WINDOW_MS - nowMs,
      startMs + LIVE_POST_KICKOFF_WINDOW_MS - nowMs,
    ]) {
      if (delay > 0 && (nextDelayMs === null || delay < nextDelayMs)) nextDelayMs = delay;
    }
  }
  return nextDelayMs === null ? null : Math.min(nextDelayMs + 25, MAX_WAKEUP_DELAY_MS);
};

/**
 * Conditionally polls `/api/matches/live` when at least one match is LIVE or imminent (-10m / +3h),
 * pausing while the tab is hidden and stopping automatically once all tracked matches finish.
 */
export const useLivePolling = (
  initialMatches: MatchCardItem[],
  options?: { intervalMs?: number },
): {
  matches: MatchCardItem[];
  lastPolledAtIso: string | null;
  isPolling: boolean;
  hasActiveLiveTracking: boolean;
} => {
  const intervalMs = options?.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const [patchMap, setPatchMap] = useState<Record<string, LiveMatchPatch>>({});
  const [lastPolledAtIso, setLastPolledAtIso] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const initialMatchById = useMemo(
    () => new Map(initialMatches.map((m) => [m.id, m])),
    [initialMatches],
  );
  const matches = useMemo(
    () => mergeLivePatches(initialMatches, Object.values(patchMap)),
    [initialMatches, patchMap],
  );
  const hasScheduledOrLiveMatches = useMemo(
    () => matches.some((m) => m.status === "LIVE" || m.status === "SCHEDULED"),
    [matches],
  );
  const hasActiveLiveTracking = useMemo(
    () => matches.some((m) => (nowMs === null ? m.status === "LIVE" : isMatchLiveOrImminent(m, nowMs))),
    [matches, nowMs],
  );

  const initialMatchByIdRef = useRef(initialMatchById);
  const hasActiveRef = useRef(hasActiveLiveTracking);
  const prevHasActiveRef = useRef(hasActiveLiveTracking);
  const shouldPollOnStartRef = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);
  const isInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    initialMatchByIdRef.current = initialMatchById;
    hasActiveRef.current = hasActiveLiveTracking;
  }, [initialMatchById, hasActiveLiveTracking]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
      isInFlightRef.current = false;
    };
  }, []);

  const pollNow = useCallback(async () => {
    if (
      typeof document === "undefined" ||
      document.visibilityState !== "visible" ||
      !hasActiveRef.current ||
      isInFlightRef.current
    ) {
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    isInFlightRef.current = true;
    setIsPolling(true);
    try {
      const response = await fetch("/api/matches/live", { signal: controller.signal });
      if (!response.ok) {
        console.error(`[useLivePolling] Live endpoint returned status ${response.status}`);
        return;
      }
      const parsed = parseLiveMatchesResponse(await response.json());
      if (!parsed) {
        console.error("[useLivePolling] Invalid response payload from /api/matches/live");
        return;
      }
      if (!isMountedRef.current || controller.signal.aborted) return;

      setPatchMap((prev) => {
        let next: Record<string, LiveMatchPatch> | null = null;
        for (const patch of parsed.matches) {
          const base = initialMatchByIdRef.current.get(patch.id);
          if (!base || !isPatchChanged(prev[patch.id] ?? base, patch)) continue;
          next ??= { ...prev };
          next[patch.id] = patch;
        }
        return next ?? prev;
      });
      setLastPolledAtIso(parsed.checkedAtIso);
    } catch (error: unknown) {
      const isAbort =
        controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError");
      if (!isAbort) console.error("[useLivePolling] Failed to fetch live match updates:", error);
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      isInFlightRef.current = false;
      if (isMountedRef.current) setIsPolling(false);
    }
  }, []);

  useEffect(() => {
    const isActivating = !prevHasActiveRef.current && hasActiveLiveTracking;
    prevHasActiveRef.current = hasActiveLiveTracking;

    if (!hasActiveLiveTracking) {
      shouldPollOnStartRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
      isInFlightRef.current = false;
    }
    if (!hasScheduledOrLiveMatches) return;

    if (hasActiveLiveTracking && (shouldPollOnStartRef.current || isActivating)) {
      shouldPollOnStartRef.current = false;
      hasActiveRef.current = hasActiveLiveTracking;
      void pollNow();
    }

    const wakeupDelayMs = nowMs === null ? 0 : getNextWakeupDelayMs(matches, nowMs);
    const timeoutId =
      wakeupDelayMs === null ? null : window.setTimeout(() => setNowMs(Date.now()), wakeupDelayMs);
    const timerId = hasActiveLiveTracking
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") void pollNow();
        }, intervalMs)
      : null;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (hasActiveRef.current) void pollNow();
      else shouldPollOnStartRef.current = true;
      setNowMs(Date.now());
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (timerId !== null) window.clearInterval(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [hasScheduledOrLiveMatches, hasActiveLiveTracking, matches, nowMs, intervalMs, pollNow]);

  return { matches, lastPolledAtIso, isPolling, hasActiveLiveTracking };
};
