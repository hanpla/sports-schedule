"use client";

import { useId } from "react";
import { Star } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeader } from "@/components/common/section-header";
import type { MatchCardItem } from "../types";
import { ExpandableMatchPanel } from "./expandable-match-panel";

export type HomeFavoriteTeamsSectionProps = {
  matches: MatchCardItem[];
  maxInitialCount?: number;
};

/** Upper weekly schedule section combining matches for favorited teams across sports. */
export function HomeFavoriteTeamsSection({
  matches,
  maxInitialCount,
}: HomeFavoriteTeamsSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <SectionHeader
        id={headingId}
        leading={
          <Star
            className="size-3.5 shrink-0 text-favorite"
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
        <ExpandableMatchPanel
          matches={matches}
          maxInitialCount={maxInitialCount}
          shouldShowDate
          shouldShowLeague
        />
      )}
    </section>
  );
}
