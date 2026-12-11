import { MatchRowSkeleton } from "@/features/matches/components/match-row-skeleton";

const SKELETON_SECTION_KEYS = [0, 1] as const;
const SKELETON_ROW_KEYS = [0, 1, 2] as const;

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
                <MatchRowSkeleton key={rowKey} />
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
