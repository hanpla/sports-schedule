const SKELETON_DAY_CELLS = Array.from({ length: 12 }, (_, index) => index);
const SKELETON_TABS = Array.from({ length: 5 }, (_, index) => index);
const SKELETON_CARDS = Array.from({ length: 4 }, (_, index) => index);

/** Skeleton placeholder matching the football day strip, league tabs, and match cards. */
export function FootballDaySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="해외축구 일정 불러오는 중"
      className="space-y-4"
    >
      {/* DayStrip skeleton */}
      <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
        <div className="flex items-center justify-between pb-2.5">
          <div className="flex items-center gap-2">
            <div className="size-8 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
            <div className="h-5 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
            <div className="size-8 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="h-7 w-12 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="flex items-center gap-1 overflow-hidden border-t border-border/70 pt-2.5">
          {SKELETON_DAY_CELLS.map((cell) => (
            <div
              key={cell}
              className="h-14 w-11 shrink-0 animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      {/* League tabs skeleton */}
      <div className="flex items-center gap-1.5 overflow-hidden">
        {SKELETON_TABS.map((tab) => (
          <div
            key={tab}
            className="h-8 w-18 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none"
          />
        ))}
      </div>

      {/* Date heading skeleton */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <div className="h-6 w-36 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-5 w-14 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-4 w-28 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* Match cards skeleton */}
      <div className="space-y-2.5">
        {SKELETON_CARDS.map((card) => (
          <div
            key={card}
            className="rounded-lg border border-border bg-surface px-3.5 py-3 sm:px-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <div className="h-4 w-32 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-5 w-14 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <div className="h-5 w-12 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-5 flex-1 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-5 w-12 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-5 flex-1 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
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
  return (
    <div className="space-y-5">
      <div className="space-y-2 border-b border-border pb-4">
        <div className="h-4 w-20 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        <div className="h-7 w-44 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>
      <FootballDaySkeleton />
    </div>
  );
}
