"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MatchStatus } from "@/lib/db/schema";
import type { LiveMatchPatch, MatchCardItem } from "../types";
import { LIVE_POST_KICKOFF_WINDOW_MS, LIVE_PRE_KICKOFF_WINDOW_MS, isMatchLiveOrImminent, mergeLivePatches } from "../utils";

const DEFAULT_POLL_INTERVAL_MS = 90_000;
const MAX_WAKEUP_DELAY_MS = 24 * 60 * 60 * 1000;

const isMatchStatus = (v: unknown): v is MatchStatus =>
  v === "SCHEDULED" || v === "LIVE" || v === "FINISHED" || v === "POSTPONED" || v === "CANCELED";

const isLiveMatchPatch = (v: unknown): v is LiveMatchPatch =>
  typeof v === "object" &&
  v !== null &&
  "id" in v && typeof v.id === "string" &&
  "status" in v && isMatchStatus(v.status) &&
  "updatedAtIso" in v && typeof v.updatedAtIso === "string" &&
  "homeScore" in v && (v.homeScore === null || (typeof v.homeScore === "number" && Number.isFinite(v.homeScore))) &&
  "awayScore" in v && (v.awayScore === null || (typeof v.awayScore === "number" && Number.isFinite(v.awayScore))) &&
  "statusDetail" in v && (v.statusDetail === null || typeof v.statusDetail === "string");

const parseLivePatches = (value: unknown): LiveMatchPatch[] | null =>
  typeof value === "object" && value !== null && "matches" in value && Array.isArray(value.matches) && value.matches.every(isLiveMatchPatch)
    ? value.matches
    : null;

const isPatchFresh = (baseIso: string, patchIso: string): boolean => {
  const baseMs = Date.parse(baseIso);
  const patchMs = Date.parse(patchIso);
  return Number.isNaN(baseMs) || Number.isNaN(patchMs) || patchMs >= baseMs;
};

const isPatchChanged = (
  current: Pick<MatchCardItem, "homeScore" | "awayScore" | "status" | "statusDetail" | "updatedAtIso">,
  patch: LiveMatchPatch,
): boolean =>
  isPatchFresh(current.updatedAtIso, patch.updatedAtIso) &&
  (current.homeScore !== patch.homeScore ||
    current.awayScore !== patch.awayScore ||
    current.status !== patch.status ||
    current.statusDetail !== patch.statusDetail ||
    current.updatedAtIso !== patch.updatedAtIso);

/**
 * Conditionally polls `/api/matches/live` when at least one match is LIVE or imminent (-10m / +3h),
 * pausing while the tab is hidden and stopping automatically once all tracked matches finish.
 */
export const useLivePolling = (
  initialMatches: MatchCardItem[],
  options?: { intervalMs?: number; extraTrackedMatches?: readonly MatchCardItem[] },
): { matches: MatchCardItem[]; patchMap: Readonly<Record<string, LiveMatchPatch>> } => {
  const intervalMs = options?.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const extraTrackedMatches = options?.extraTrackedMatches;
  const [patchMap, setPatchMap] = useState<Record<string, LiveMatchPatch>>({});
  const patchMapRef = useRef<Record<string, LiveMatchPatch>>({});

  const trackedById = useMemo(() => {
    const map = new Map<string, MatchCardItem>();
    for (const match of initialMatches) map.set(match.id, match);
    if (extraTrackedMatches) {
      for (const match of extraTrackedMatches) {
        if (!map.has(match.id)) map.set(match.id, match);
      }
    }
    return map;
  }, [initialMatches, extraTrackedMatches]);

  const matches = useMemo(
    () => mergeLivePatches(initialMatches, Object.values(patchMap)),
    [initialMatches, patchMap],
  );

  useEffect(() => {
    let isDisposed = false;
    let isInFlight = false;
    let isActive = false;
    let activeController: AbortController | null = null;
    let intervalId: number | null = null;
    let timeoutId: number | null = null;

    const clearTimers = () => {
      if (intervalId !== null) { window.clearInterval(intervalId); intervalId = null; }
      if (timeoutId !== null) { window.clearTimeout(timeoutId); timeoutId = null; }
    };

    const pollNow = async () => {
      if (document.visibilityState !== "visible" || !isActive || isInFlight || isDisposed) return;
      const controller = new AbortController();
      activeController = controller;
      isInFlight = true;
      try {
        const response = await fetch("/api/matches/live", { signal: controller.signal });
        if (!response.ok) {
          console.error(`[useLivePolling] Live endpoint returned status ${response.status}`);
          return;
        }
        const patches = parseLivePatches(await response.json());
        if (!patches) {
          console.error("[useLivePolling] Invalid response payload from /api/matches/live");
          return;
        }
        if (isDisposed || controller.signal.aborted) return;
        const prev = patchMapRef.current;
        let next: Record<string, LiveMatchPatch> | null = null;
        for (const patch of patches) {
          const base = trackedById.get(patch.id);
          if (!base || !isPatchChanged(prev[patch.id] ?? base, patch)) continue;
          next ??= { ...prev };
          next[patch.id] = patch;
        }
        if (next) {
          patchMapRef.current = next;
          setPatchMap(next);
          syncTimers(false);
        }
      } catch (error: unknown) {
        const isAbort = controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError");
        if (!isAbort) console.error("[useLivePolling] Failed to fetch live match updates:", error);
      } finally {
        if (activeController === controller) activeController = null;
        isInFlight = false;
      }
    };

    const syncTimers = (shouldPollOnActivation: boolean): boolean => {
      clearTimers();
      const nowMs = Date.now();
      const wasActive = isActive;
      let nextActive = false;
      let nextWakeupDelayMs: number | null = null;

      for (const base of trackedById.values()) {
        const patch = patchMapRef.current[base.id];
        const status = patch && isPatchFresh(base.updatedAtIso, patch.updatedAtIso) ? patch.status : base.status;
        if (isMatchLiveOrImminent({ status, startTimeIso: base.startTimeIso }, nowMs)) nextActive = true;
        if (status !== "SCHEDULED") continue;
        const startMs = Date.parse(base.startTimeIso);
        if (Number.isNaN(startMs)) continue;
        for (const delay of [startMs - LIVE_PRE_KICKOFF_WINDOW_MS - nowMs, startMs + LIVE_POST_KICKOFF_WINDOW_MS - nowMs]) {
          if (delay > 0 && (nextWakeupDelayMs === null || delay < nextWakeupDelayMs)) nextWakeupDelayMs = delay;
        }
      }

      isActive = nextActive;
      if (!isActive) {
        activeController?.abort();
        activeController = null;
      } else {
        intervalId = window.setInterval(() => {
          if (document.visibilityState === "visible") void pollNow();
        }, intervalMs);
        if (shouldPollOnActivation && !wasActive && document.visibilityState === "visible") void pollNow();
      }

      if (nextWakeupDelayMs !== null) {
        timeoutId = window.setTimeout(() => syncTimers(true), Math.min(nextWakeupDelayMs + 25, MAX_WAKEUP_DELAY_MS));
      }
      return nextWakeupDelayMs !== null;
    };

    const hasFutureWakeup = syncTimers(true);
    if (!isActive && !hasFutureWakeup) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      syncTimers(false);
      if (isActive) void pollNow();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isDisposed = true;
      clearTimers();
      activeController?.abort();
      activeController = null;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [trackedById, intervalMs]);

  return { matches, patchMap };
};
