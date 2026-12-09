"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import type { Sport } from "@/lib/db/schema";
import { SPORT_META } from "../constants";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { MatchRow } from "./match-row";

const DEFAULT_INITIAL_LIMIT = 8;

const SPORT_ROUTE_MAP: Record<Sport, string> = {
  football: "/football",
  lol: "/lol",
};

export type HomeSportSectionProps = {
  sport: Sport;
  matches: MatchCardItem[];
  nextHint: NearestMatchHint | null;
  maxInitialCount?: number;
};

type NextHintCta = {
  label: string;
  href: string;
};

const buildNextHintCta = (
  sport: Sport,
  nextHint: NearestMatchHint | null,
): NextHintCta => {
  if (!nextHint) {
    return {
      label: `${SPORT_META[sport].shortLabel} 전체 일정 보기 →`,
      href: SPORT_ROUTE_MAP[sport],
    };
  }

  if (sport === "football") {
    const month = Number(nextHint.matchDateKst.slice(5, 7));
    const day = Number(nextHint.matchDateKst.slice(8, 10));
    return {
      label: `${month}월 ${day}일 경기 보기 →`,
      href: `/football?date=${nextHint.matchDateKst}`,
    };
  }

  const year = Number(nextHint.matchMonthKst.slice(0, 4));
  const month = Number(nextHint.matchMonthKst.slice(5, 7));
  return {
    label: `${month}월 일정 보기 →`,
    href: `/lol?year=${year}&month=${month}`,
  };
};

/** Sport-grouped weekly schedule section with 8-match preview cap and off-season jump CTA. */
export function HomeSportSection({
  sport,
  matches,
  nextHint,
  maxInitialCount = DEFAULT_INITIAL_LIMIT,
}: HomeSportSectionProps) {
  const headingId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  const sportMeta = SPORT_META[sport];
  const sportHref = SPORT_ROUTE_MAP[sport];
  const hasOverflow = matches.length > maxInitialCount;
  const visibleMatches =
    hasOverflow && !isExpanded ? matches.slice(0, maxInitialCount) : matches;
  const remainingCount = matches.length - maxInitialCount;

  const handleToggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  const emptyCta = matches.length === 0 ? buildNextHintCta(sport, nextHint) : null;
  const emptyDescription =
    nextHint?.direction === "next"
      ? "예정된 다음 경기로 이동할 수 있습니다."
      : nextHint?.direction === "latest"
        ? "가장 최근 일정으로 이동할 수 있습니다."
        : "등록된 일정이 없습니다.";

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2
            id={headingId}
            className="text-sm font-bold tracking-tight text-foreground sm:text-base"
          >
            {sportMeta.label}
          </h2>
          <span className="tabular-nums text-xs font-medium text-muted-foreground">
            {matches.length}경기
          </span>
        </div>

        <Link
          href={sportHref}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        >
          <span>전체 보기</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {matches.length === 0 && emptyCta ? (
        <EmptyState
          title={`이번 주 ${sportMeta.label} 경기가 없습니다`}
          description={emptyDescription}
          actionLabel={emptyCta.label}
          actionHref={emptyCta.href}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="divide-y divide-border-subtle">
            {visibleMatches.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                shouldShowDate
                shouldShowLeague
              />
            ))}
          </div>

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
        </div>
      )}
    </section>
  );
}
