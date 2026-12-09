const SKELETON_DAY_CELLS = Array.from({ length: 12 }, (_, index) => index);
const SKELETON_TABS = Array.from({ length: 5 }, (_, index) => index);
const SKELETON_GROUPS = [0, 1] as const;
const SKELETON_ROWS = [0, 1] as const;

function FootballMatchRowSkeleton() {
  return (
    <div className="px-3.5 py-2.5 sm:px-4">
      <div className="sm:hidden">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="h-3.5 w-16 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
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
        <div className="ml-auto h-3.5 w-14 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

/** Skeleton placeholder matching the football 2-tier controls, date bar, and league group panels. */
export function FootballDaySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="해외축구 일정 불러오는 중"
      className="space-y-4"
    >
      {/* Unified 2-tier control panel */}
      <div className="rounded-lg border border-border bg-surface">
        <div className="p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="h-8 w-40 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
            <div className="h-7 w-12 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="flex items-center gap-1 overflow-hidden border-t border-border-subtle pt-2.5">
            {SKELETON_DAY_CELLS.map((cell) => (
              <div
                key={cell}
                className="h-14 w-11 shrink-0 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-hidden border-t border-border-subtle px-3 py-2 sm:px-3.5">
          {SKELETON_TABS.map((tab) => (
            <div
              key={tab}
              className="h-7 w-14 shrink-0 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      {/* Date summary bar skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-5 w-32 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-12 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* League group panels skeleton */}
      <div className="space-y-3">
        {SKELETON_GROUPS.map((groupKey) => (
          <div
            key={groupKey}
            className="overflow-hidden rounded-lg border border-border bg-surface"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-3.5 py-2 sm:px-4">
              <div className="flex items-center gap-2">
                <div className="size-4 shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
                <div className="h-4 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
                <div className="h-3.5 w-6 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              </div>
              <div className="size-6 animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none" />
            </div>

            <div className="divide-y divide-border-subtle">
              {SKELETON_ROWS.map((rowKey) => (
                <FootballMatchRowSkeleton key={rowKey} />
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
