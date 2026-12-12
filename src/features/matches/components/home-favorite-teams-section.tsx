"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Star } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeader } from "@/components/common/section-header";
import {
  SurfacePanel,
  SurfacePanelList,
} from "@/components/common/surface-panel";
import type { MatchCardItem } from "../types";
import { MatchRow } from "./match-row";

const DEFAULT_INITIAL_LIMIT = 8;

export type HomeFavoriteTeamsSectionProps = {
  matches: MatchCardItem[];
  maxInitialCount?: number;
};

/** Upper weekly schedule section combining matches for favorited teams across sports. */
export function HomeFavoriteTeamsSection({
  matches,
  maxInitialCount = DEFAULT_INITIAL_LIMIT,
}: HomeFavoriteTeamsSectionProps) {
  const headingId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  const hasOverflow = matches.length > maxInitialCount;
  const visibleMatches =
    hasOverflow && !isExpanded ? matches.slice(0, maxInitialCount) : matches;
  const remainingCount = matches.length - maxInitialCount;

  const handleToggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <SectionHeader
        id={headingId}
        leading={
          <Star
            className="size-4 shrink-0 text-favorite"
            fill="currentColor"
            aria-hidden="true"
          />
        }
        title="즐겨찾기한 팀 경기"
        meta={`${matches.length}경기`}
      />

      {matches.length === 0 ? (
        <EmptyState
          title="이번 주 즐겨찾기한 팀 경기가 없습니다"
          description="다른 날짜의 경기는 해외축구 또는 LoL 일정에서 확인해 보세요."
          className="py-7"
        />
      ) : (
        <SurfacePanel>
          <SurfacePanelList>
            {visibleMatches.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                shouldShowDate
                shouldShowLeague
              />
            ))}
          </SurfacePanelList>

          {hasOverflow ? (
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={handleToggleExpand}
              className="flex w-full items-center justify-center gap-1.5 border-t border-border-subtle bg-surface-subtle/40 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {isExpanded ? (
                <>
                  <span>접기</span>
                  <ChevronUp className="size-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span className="tabular-nums">
                    더보기 (+{remainingCount}경기)
                  </span>
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          ) : null}
        </SurfacePanel>
      )}
    </section>
  );
}
