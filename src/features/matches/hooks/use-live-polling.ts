"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import type { MatchStatus } from "@/lib/db/schema";
import type { LiveMatchPatch, MatchCardItem } from "../types";
import {
  LIVE_IMMINENT_WINDOW_MS,
  isMatchLiveOrImminent,
  mergeLivePatches,
} from "../utils";

const DEFAULT_POLL_INTERVAL_MS = 90_000;
const MAX_WAKEUP_DELAY_MS = 24 * 60 * 60 * 1000;

const MATCH_STATUSES = [
  "SCHEDULED",
  "LIVE",
  "FINISHED",
  "POSTPONED",
  "CANCELED",
] as const satisfies readonly MatchStatus[];

const liveMatchPatchSchema = z.object({
  id: z.string(),
  homeScore: z.number().nullable(),
  awayScore: z.number().nullable(),
  status: z.enum(MATCH_STATUSES),
  statusDetail: z.string().nullable(),
  updatedAtIso: z.string(),
});

const liveMatchesResponseSchema = z.object({
  matches: z.array(liveMatchPatchSchema),
  checkedAtIso: z.string(),
});

type UseLivePollingOptions = {
  intervalMs?: number;
};

type UseLivePollingResult = {
  matches: MatchCardItem[];
  lastPolledAtIso: string | null;
  isPolling: boolean;
  hasActiveLiveTracking: boolean;
};

/**
 * Conditionally polls `/api/matches/live` when at least one match is LIVE or imminent (+/- 10m),
 * pausing while the tab is hidden and stopping automatically once all tracked matches finish.
 */
export const useLivePolling = (
  initialMatches: MatchCardItem[],
  options?: UseLivePollingOptions,
): UseLivePollingResult => {
  const intervalMs = options?.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;

  const [patchMap, setPatchMap] = useState<Record<string, LiveMatchPatch>>({});
  const [lastPolledAtIso, setLastPolledAtIso] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const matches = useMemo(
    () => mergeLivePatches(initialMatches, Object.values(patchMap)),
    [initialMatches, patchMap],
  );

  const hasScheduledOrLiveMatches = useMemo(
    () =>
      matches.some(
        (match) => match.status === "LIVE" || match.status === "SCHEDULED",
      ),
    [matches],
  );

  const trackedIds = useMemo(
    () =>
      matches
        .filter((match) =>
          nowMs === null
            ? match.status === "LIVE"
            : isMatchLiveOrImminent(match, nowMs),
        )
        .map((match) => match.id)
        .slice(0, 50),
    [matches, nowMs],
  );

  const hasActiveLiveTracking = trackedIds.length > 0;

  const trackedIdsRef = useRef<string[]>(trackedIds);
  const hasActiveLiveTrackingRef = useRef(hasActiveLiveTracking);
  const shouldPollOnTrackingStartRef = useRef(false);
  const inFlightControllerRef = useRef<AbortController | null>(null);
  const isRequestInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    trackedIdsRef.current = trackedIds;
    hasActiveLiveTrackingRef.current = hasActiveLiveTracking;
  }, [trackedIds, hasActiveLiveTracking]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const pollNow = useCallback(async () => {
    if (
      typeof document === "undefined" ||
      document.visibilityState !== "visible" ||
      isRequestInFlightRef.current
    ) {
      return;
    }

    const idsToPoll = trackedIdsRef.current;
    if (idsToPoll.length === 0) {
      return;
    }

    const controller = new AbortController();
    inFlightControllerRef.current = controller;
    isRequestInFlightRef.current = true;
    setIsPolling(true);

    try {
      const response = await fetch(
        `/api/matches/live?ids=${encodeURIComponent(idsToPoll.join(","))}`,
        {
          cache: "no-store",
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        console.error(
          `[useLivePolling] Live endpoint returned status ${response.status}`,
        );
        return;
      }

      const json: unknown = await response.json();
      const parsed = liveMatchesResponseSchema.safeParse(json);
      if (!parsed.success) {
        console.error(
          "[useLivePolling] Invalid response payload from /api/matches/live",
        );
        return;
      }

      if (!isMountedRef.current || controller.signal.aborted) {
        return;
      }

      const incoming = parsed.data;
      setPatchMap((prev) => {
        if (incoming.matches.length === 0) {
          return prev;
        }
        const next = { ...prev };
        for (const patch of incoming.matches) {
          next[patch.id] = patch;
        }
        return next;
      });
      setLastPolledAtIso(incoming.checkedAtIso);
    } catch (error: unknown) {
      const isAbort =
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError");
      if (!isAbort) {
        console.error("[useLivePolling] Failed to fetch live match updates:", error);
      }
    } finally {
      if (inFlightControllerRef.current === controller) {
        inFlightControllerRef.current = null;
      }
      isRequestInFlightRef.current = false;
      if (isMountedRef.current) {
        setIsPolling(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!hasScheduledOrLiveMatches) {
      return;
    }

    let timeoutId: number | null = null;

    if (nowMs === null) {
      timeoutId = window.setTimeout(() => {
        setNowMs(Date.now());
      }, 0);
    } else {
      let nextDelayMs: number | null = null;

      for (const match of matches) {
        if (match.status !== "SCHEDULED") {
          continue;
        }
        const startMs = Date.parse(match.startTimeIso);
        if (Number.isNaN(startMs)) {
          continue;
        }

        const enterWindowDelay = startMs - LIVE_IMMINENT_WINDOW_MS - nowMs;
        const exitWindowDelay = startMs + LIVE_IMMINENT_WINDOW_MS - nowMs;

        for (const candidate of [enterWindowDelay, exitWindowDelay]) {
          if (
            candidate > 0 &&
            (nextDelayMs === null || candidate < nextDelayMs)
          ) {
            nextDelayMs = candidate;
          }
        }
      }

      if (nextDelayMs !== null) {
        const cappedDelayMs = Math.min(nextDelayMs + 25, MAX_WAKEUP_DELAY_MS);
        timeoutId = window.setTimeout(() => {
          setNowMs(Date.now());
        }, cappedDelayMs);
      }
    }

    const handleClockVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (!hasActiveLiveTrackingRef.current) {
          shouldPollOnTrackingStartRef.current = true;
        }
        setNowMs(Date.now());
      }
    };

    document.addEventListener("visibilitychange", handleClockVisibilityChange);

    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      document.removeEventListener(
        "visibilitychange",
        handleClockVisibilityChange,
      );
    };
  }, [hasScheduledOrLiveMatches, matches, nowMs]);

  useEffect(() => {
    if (!hasActiveLiveTracking) {
      shouldPollOnTrackingStartRef.current = false;
      return;
    }

    if (shouldPollOnTrackingStartRef.current) {
      shouldPollOnTrackingStartRef.current = false;
      void pollNow();
    }

    const timerId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void pollNow();
      }
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void pollNow();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      inFlightControllerRef.current?.abort();
      inFlightControllerRef.current = null;
      isRequestInFlightRef.current = false;
    };
  }, [hasActiveLiveTracking, intervalMs, pollNow]);

  return {
    matches,
    lastPolledAtIso,
    isPolling,
    hasActiveLiveTracking,
  };
};
