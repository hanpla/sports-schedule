const SKELETON_CARD_KEYS = [0, 1, 2] as const;

/** Skeleton placeholder matching the weekly dashboard toolbar and sport sections. */
export function HomeWeekSkeleton() {
  return (
    <div
      className="space-y-6"
      role="status"
      aria-label="이번 주 경기 일정을 불러오는 중입니다"
    >
      {/* Toolbar skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="h-4 w-44 max-w-full animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
          <div className="h-4 w-28 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        </div>
        <div className="h-7 w-36 animate-pulse rounded-md bg-surface-subtle motion-reduce:animate-none" />
      </div>

      {/* Sport section skeletons */}
      {[0, 1].map((sectionKey) => (
        <div key={sectionKey} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-1 rounded-full bg-slate-200" />
              <div className="h-5 w-28 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
              <div className="h-5 w-12 animate-pulse rounded-md bg-surface-subtle motion-reduce:animate-none" />
            </div>
            <div className="h-4 w-24 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
          </div>

          <div className="space-y-2.5">
            {SKELETON_CARD_KEYS.map((cardKey) => (
              <div
                key={cardKey}
                className="rounded-lg border border-border bg-surface px-3.5 py-3 sm:px-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <div className="h-4 w-32 max-w-full animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
                  <div className="h-5 w-14 shrink-0 animate-pulse rounded-md bg-surface-subtle motion-reduce:animate-none" />
                </div>
                <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[96px_1fr_76px_1fr]">
                  <div className="col-span-2 h-4 w-24 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none sm:col-span-1 sm:col-start-1 sm:row-start-1 sm:w-16" />
                  <div className="col-start-1 row-start-2 h-5 w-full max-w-28 min-w-0 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none sm:col-start-2 sm:row-start-1 sm:ml-auto" />
                  <div className="col-start-2 row-start-2 row-span-2 h-10 w-8 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none sm:col-start-3 sm:row-start-1 sm:row-span-1 sm:mx-auto sm:h-5 sm:w-10" />
                  <div className="col-start-1 row-start-3 h-5 w-full max-w-28 min-w-0 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none sm:col-start-4 sm:row-start-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">불러오는 중...</span>
    </div>
  );
}

/** Route-level loading UI for the home weekly dashboard. */
export default function HomeLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-3.5 w-36 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-8 w-52 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
      </div>
      <HomeWeekSkeleton />
    </div>
  );
}
