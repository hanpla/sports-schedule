"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  SurfacePanel,
  SurfacePanelList,
} from "@/components/common/surface-panel";
import type { MatchCardItem } from "../types";
import { MatchRow } from "./match-row";

const DEFAULT_INITIAL_LIMIT = 8;

export type ExpandableMatchPanelProps = {
  matches: MatchCardItem[];
  maxInitialCount?: number;
  shouldShowDate?: boolean;
  shouldShowLeague?: boolean;
};

/** Expandable scoreboard panel with an initial row cap and expand/collapse toggle. */
export function ExpandableMatchPanel({
  matches,
  maxInitialCount = DEFAULT_INITIAL_LIMIT,
  shouldShowDate = false,
  shouldShowLeague = false,
}: ExpandableMatchPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasOverflow = matches.length > maxInitialCount;
  const visibleMatches =
    hasOverflow && !isExpanded ? matches.slice(0, maxInitialCount) : matches;
  const remainingCount = matches.length - maxInitialCount;

  const handleToggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  return (
    <SurfacePanel>
      <SurfacePanelList>
        {visibleMatches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            shouldShowDate={shouldShowDate}
            shouldShowLeague={shouldShowLeague}
          />
        ))}
      </SurfacePanelList>

      {hasOverflow ? (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={handleToggleExpand}
          className="flex w-full items-center justify-center gap-1.5 border-t border-border-subtle bg-surface-subtle/45 py-2.5 text-xs font-semibold text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {isExpanded ? (
            <>
              <span>접기</span>
              <ChevronUp className="size-3.5" aria-hidden="true" />
            </>
          ) : (
            <>
              <span className="font-mono tabular-nums">
                더보기 (+{remainingCount}경기)
              </span>
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      ) : null}
    </SurfacePanel>
  );
}
