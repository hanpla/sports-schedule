import { MatchRowSkeleton } from "@/features/matches/components/match-row-skeleton";

const SKELETON_MONTHS = Array.from({ length: 12 }, (_, index) => index);
const SKELETON_TABS = Array.from({ length: 5 }, (_, index) => index);
const SKELETON_GROUPS = [0, 1] as const;
const SKELETON_ROWS = [0, 1] as const;

/** Skeleton placeholder matching the LoL masthead, 2-tier controls, month summary, and date group panels. */
export function LolMonthSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="LoL 일정 불러오는 중"
      className="space-y-6"
    >
      {/* Editorial masthead skeleton */}
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-border-strong pb-3.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <div
            className="h-5 w-[3px] shrink-0 self-center bg-lol"
            aria-hidden="true"
          />
          <div className="h-7 w-14 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:h-8" />
          <div className="h-4 w-44 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
      </div>

      {/* Unified 2-tier control panel */}
      <div className="rounded-sm border border-border bg-surface">
        <div className="space-y-2.5 p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="h-8 w-32 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none" />
            <div className="h-7 w-14 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="flex items-center gap-1 overflow-hidden border-t border-border-subtle pt-2.5">
            {SKELETON_MONTHS.map((month) => (
              <div
                key={month}
                className="h-7 min-w-8 flex-1 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-hidden border-t border-border-subtle px-3 py-2 sm:px-3.5">
          {SKELETON_TABS.map((tab) => (
            <div
              key={tab}
              className="h-7 w-14 shrink-0 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      {/* Month summary bar skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-5 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-28 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-4 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* Date group panels skeleton */}
      <div className="space-y-3">
        {SKELETON_GROUPS.map((groupKey) => (
          <div
            key={groupKey}
            className="overflow-hidden rounded-sm border border-border bg-surface"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/65 px-3.5 py-2 sm:px-4">
              <div className="h-4 w-28 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
              <div className="h-3.5 w-10 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            </div>

            <div className="divide-y divide-border-subtle">
              {SKELETON_ROWS.map((rowKey) => (
                <MatchRowSkeleton key={rowKey} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">불러오는 중...</span>
    </div>
  );
}

/** Route-level loading skeleton for the LoL monthly schedule page. */
export default function LolLoading() {
  return <LolMonthSkeleton />;
}
