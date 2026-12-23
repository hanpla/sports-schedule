const SKELETON_TABS = Array.from({ length: 4 }, (_, index) => index);
const SKELETON_ROWS = Array.from({ length: 10 }, (_, index) => index);

/** Skeleton placeholder matching the football standings masthead, league tabs, and table rows. */
export function FootballStandingsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="해외축구 순위표 불러오는 중"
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

      {/* League selector bar skeleton */}
      <div className="flex items-center gap-1.5 overflow-hidden rounded-sm border border-border bg-surface px-3 py-2 sm:px-3.5">
        {SKELETON_TABS.map((tab) => (
          <div
            key={tab}
            className="h-7 w-16 shrink-0 animate-pulse rounded-sm bg-surface-muted motion-reduce:animate-none"
          />
        ))}
      </div>

      {/* Section header + table skeleton */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="size-5 shrink-0 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            <div className="h-5 w-20 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-20 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-8 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="h-3.5 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>

        <div className="overflow-hidden rounded-sm border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border-subtle bg-surface-subtle/65 px-3 py-2.5 sm:px-4">
            <div className="h-3.5 w-28 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            <div className="h-3.5 w-40 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
          </div>

          <div className="divide-y divide-border-subtle">
            {SKELETON_ROWS.map((rowIndex) => (
              <div
                key={rowIndex}
                className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="h-3.5 w-4 shrink-0 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                  <div className="size-5 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
                  <div className="h-4 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:w-32" />
                </div>
                <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                  <div className="h-3.5 w-5 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                  <div className="h-3.5 w-14 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                  <div className="hidden h-3.5 w-12 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:block" />
                  <div className="h-3.5 w-7 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                  <div className="h-4 w-6 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">불러오는 중...</span>
    </div>
  );
}

/** Route-level loading skeleton for the football standings page. */
export default function FootballStandingsLoading() {
  return <FootballStandingsSkeleton />;
}
