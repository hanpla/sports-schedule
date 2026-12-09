const SKELETON_SECTION_KEYS = [0, 1] as const;
const SKELETON_ROW_KEYS = [0, 1, 2] as const;

function HomeMatchRowSkeleton() {
  return (
    <div className="px-3.5 py-2.5 sm:px-4">
      <div className="sm:hidden">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="h-3.5 w-16 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5">
          <div className="flex items-center gap-2">
            <div className="size-5 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-28 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="row-span-2 flex flex-col items-end gap-1.5">
            <div className="h-4 w-5 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-5 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="flex items-center gap-2">
            <div className="size-5 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <div className="hidden sm:grid sm:grid-cols-[100px_1fr_76px_1fr_112px] sm:items-center sm:gap-x-3">
        <div className="h-4 w-14 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        <div className="flex items-center justify-end gap-2">
          <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="size-5 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="mx-auto h-5 w-10 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        <div className="flex items-center gap-2">
          <div className="size-5 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

/** Skeleton placeholder matching the weekly scoreboard top bar and sport sections. */
export function HomeWeekSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="이번 주 경기 일정을 불러오는 중입니다"
      className="space-y-6"
    >
      {/* Canvas-level top bar skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <div className="h-6 w-28 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-32 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* Sport section skeletons */}
      {SKELETON_SECTION_KEYS.map((sectionKey) => (
        <div key={sectionKey} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <div className="h-5 w-20 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-4 w-10 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
            </div>
            <div className="h-4 w-14 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="divide-y divide-border-subtle">
              {SKELETON_ROW_KEYS.map((rowKey) => (
                <HomeMatchRowSkeleton key={rowKey} />
              ))}
            </div>
          </div>
        </div>
      ))}

      <span className="sr-only">불러오는 중...</span>
    </div>
  );
}

/** Route-level loading UI for the home weekly dashboard. */
export default function HomeLoading() {
  return <HomeWeekSkeleton />;
}
