import { MatchRowSkeleton } from "@/features/matches/components/match-row-skeleton";

const SKELETON_DAY_CELLS = Array.from({ length: 7 }, (_, index) => index);
const SKELETON_TABS = Array.from({ length: 5 }, (_, index) => index);
const SKELETON_GROUPS = [0, 1] as const;
const SKELETON_ROWS = [0, 1] as const;

/** Skeleton placeholder matching the football masthead, 2-tier controls, date bar, and league group panels. */
export function FootballDaySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="해외축구 일정 불러오는 중"
      className="space-y-6"
    >
      {/* Editorial masthead skeleton */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5 border-b-2 border-border-strong pb-3.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <div
            className="h-5 w-[3px] shrink-0 self-center bg-football"
            aria-hidden="true"
          />
          <div className="h-7 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:h-8" />
          <div className="h-4 w-44 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-7 w-28 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* Unified 2-tier control panel */}
      <div className="rounded-sm border border-border bg-surface">
        <div className="p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="h-8 w-40 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none" />
            <div className="h-7 w-12 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="flex items-center gap-1 border-t border-border-subtle pt-2.5 sm:gap-1.5">
            <div className="h-14 w-7 shrink-0 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none sm:w-8" />
            <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-1.5">
              {SKELETON_DAY_CELLS.map((cell) => (
                <div
                  key={cell}
                  className="h-14 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none"
                />
              ))}
            </div>
            <div className="h-14 w-7 shrink-0 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none sm:w-8" />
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

      {/* Date summary bar skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-5 w-32 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-12 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-4 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* League group panels skeleton */}
      <div className="space-y-3">
        {SKELETON_GROUPS.map((groupKey) => (
          <div
            key={groupKey}
            className="overflow-hidden rounded-sm border border-border bg-surface"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/65 px-3.5 py-2 sm:px-4">
              <div className="flex items-center gap-2">
                <div className="size-4 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
                <div className="h-4 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
              </div>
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

/** Route-level loading skeleton for the football daily schedule page. */
export default function FootballLoading() {
  return <FootballDaySkeleton />;
}
