"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Sport } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { SPORT_META } from "../constants";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { MatchCard } from "./match-card";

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
      ? "예정된 다음 일정으로 바로 이동해 확인해 보세요."
      : nextHint?.direction === "latest"
        ? "이번 주 예정 경기가 없어 가장 최근 일정을 안내합니다."
        : "현재 등록된 이번 주 경기 일정이 없습니다.";

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-4 w-1 rounded-full",
              sport === "football" ? "bg-football" : "bg-lol",
            )}
            aria-hidden="true"
          />
          <h2
            id={headingId}
            className="text-base font-bold tracking-tight text-foreground sm:text-lg"
          >
            {sportMeta.label}
          </h2>
          <Badge
            variant="secondary"
            className="border-border bg-surface-subtle px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums"
          >
            {matches.length}경기
          </Badge>
        </div>

        <Link
          href={sportHref}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1"
        >
          <span>전체 일정 보기</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {matches.length === 0 && emptyCta ? (
        <EmptyState
          title={`이번 주 ${sportMeta.label} 경기가 없습니다`}
          description={emptyDescription}
          actionLabel={emptyCta.label}
          actionHref={emptyCta.href}
          className="py-10"
        />
      ) : (
        <div className="space-y-2.5">
          {visibleMatches.map((match) => (
            <MatchCard key={match.id} match={match} shouldShowDate />
          ))}

          {hasOverflow ? (
            <div className="pt-0.5">
              <Button
                variant="outline"
                size="sm"
                aria-expanded={isExpanded}
                onClick={handleToggleExpand}
                className="h-9 w-full justify-center gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-surface-subtle"
              >
                {isExpanded ? (
                  <>
                    <span>접기</span>
                    <ChevronUp className="size-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span className="tabular-nums">
                      이번 주 경기 더보기 (+{remainingCount}경기)
                    </span>
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
