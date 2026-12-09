"use client";

import { formatKstUpdatedTime } from "@/lib/date";
import { cn } from "@/lib/utils";

export type FreshnessIndicatorProps = {
  latestUpdatedAtIso: string | null;
  isPolling: boolean;
  hasActiveLiveTracking?: boolean;
  className?: string;
};

/** Compact unified data freshness indicator with live tracking pulse. */
export function FreshnessIndicator({
  latestUpdatedAtIso,
  isPolling,
  hasActiveLiveTracking = false,
  className,
}: FreshnessIndicatorProps) {
  const isTracking = isPolling || hasActiveLiveTracking;
  const label = isPolling
    ? "갱신 중…"
    : latestUpdatedAtIso
      ? `${formatKstUpdatedTime(latestUpdatedAtIso)} 갱신`
      : "갱신 대기";

  return (
    <span
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums",
        className,
      )}
    >
      {isTracking ? (
        <span
          className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
}
