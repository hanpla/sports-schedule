"use client";

import { useId } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeader } from "@/components/common/section-header";
import type { Sport } from "@/lib/db/schema";
import { SPORT_META } from "@/lib/sports";
import { cn } from "@/lib/utils";
import type { MatchCardItem, NearestMatchHint } from "../types";
import { ExpandableMatchPanel } from "./expandable-match-panel";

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
  maxInitialCount,
}: HomeSportSectionProps) {
  const headingId = useId();

  const sportMeta = SPORT_META[sport];
  const sportHref = SPORT_ROUTE_MAP[sport];

  const emptyCta = matches.length === 0 ? buildNextHintCta(sport, nextHint) : null;
  const emptyDescription =
    nextHint?.direction === "next"
      ? "예정된 다음 경기로 이동할 수 있습니다."
      : nextHint?.direction === "latest"
        ? "가장 최근 일정으로 이동할 수 있습니다."
        : "등록된 일정이 없습니다.";

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <SectionHeader
        id={headingId}
        leading={
          <span
            className={cn(
              "h-4 w-[3px] shrink-0",
              sport === "football" ? "bg-football" : "bg-lol",
            )}
            aria-hidden="true"
          />
        }
        title={sportMeta.label}
        meta={`${matches.length}경기`}
        action={
          <Link
            href={sportHref}
            className="inline-flex items-center gap-1 rounded-sm px-1.5 py-1 text-xs font-semibold text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>전체 보기</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />

      {matches.length === 0 && emptyCta ? (
        <EmptyState
          title={`이번 주 ${sportMeta.label} 경기가 없습니다`}
          description={emptyDescription}
          actionLabel={emptyCta.label}
          actionHref={emptyCta.href}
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
