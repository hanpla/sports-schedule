import { MatchRowSkeleton } from "@/features/matches/components/match-row-skeleton";

const SKELETON_SECTION_KEYS = [0, 1] as const;
const SKELETON_ROW_KEYS = [0, 1, 2] as const;

/** Skeleton placeholder matching the weekly scoreboard masthead and sport sections. */
export function HomeWeekSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="이번 주 경기 일정을 불러오는 중입니다"
      className="space-y-8"
    >
      {/* Swiss Editorial Masthead skeleton */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-border-strong pb-3.5">
        <div className="flex items-baseline gap-3">
          <div className="h-7 w-28 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:h-8" />
          <div className="h-4 w-32 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="h-7 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
      </div>

      {/* Sport section skeletons */}
      <div className="space-y-8">
        {SKELETON_SECTION_KEYS.map((sectionKey) => (
          <div key={sectionKey} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-4 w-[3px] shrink-0 bg-surface-muted" />
                <div className="h-5 w-20 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
                <div className="h-3.5 w-10 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
              </div>
              <div className="h-4 w-14 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
            </div>

            <div className="overflow-hidden rounded-sm border border-border bg-surface">
              <div className="divide-y divide-border-subtle">
                {SKELETON_ROW_KEYS.map((rowKey) => (
                  <MatchRowSkeleton key={rowKey} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">불러오는 중...</span>
    </div>
  );
}

/** Route-level loading UI for the home weekly dashboard. */
export default function HomeLoading() {
  return <HomeWeekSkeleton />;
}
