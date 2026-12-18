"use client";

import Link from "next/link";
import type { Sport } from "@/lib/db/schema";
import { LEAGUE_BY_CODE } from "@/lib/sports";
import { cn } from "@/lib/utils";
import type { LeagueFilterValue } from "../types";

export type LeagueTabsProps = {
  sport: Sport;
  selectedLeague: LeagueFilterValue;
  buildHref: (league: LeagueFilterValue) => string;
};

const LEAGUE_FILTER_ORDER_BY_SPORT: Record<
  Sport,
  readonly LeagueFilterValue[]
> = {
  football: ["all", "epl", "laliga", "bundesliga", "ucl"],
  lol: ["all", "lck", "fst", "msi", "ewc", "worlds"],
};

const NAV_ARIA_LABEL_BY_SPORT: Record<Sport, string> = {
  football: "해외축구 리그 필터",
  lol: "LoL 리그 필터",
};

const getFilterLabel = (value: LeagueFilterValue): string =>
  value === "all" ? "전체" : LEAGUE_BY_CODE[value].name;

/** Horizontal league filter tabs with active highlight. */
export function LeagueTabs({
  sport,
  selectedLeague,
  buildHref,
}: LeagueTabsProps) {
  const leagueOptions = LEAGUE_FILTER_ORDER_BY_SPORT[sport];

  return (
    <nav
      aria-label={NAV_ARIA_LABEL_BY_SPORT[sport]}
      className="no-scrollbar flex items-center gap-1 overflow-x-auto"
    >
      {leagueOptions.map((leagueOption) => {
        const isActive = leagueOption === selectedLeague;

        return (
          <Link
            key={leagueOption}
            href={buildHref(leagueOption)}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              isActive
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-transparent bg-transparent font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
            )}
          >
            <span>{getFilterLabel(leagueOption)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
