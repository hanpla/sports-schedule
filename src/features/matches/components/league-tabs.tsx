"use client";

import type { Sport } from "@/lib/db/schema";
import { LEAGUE_BY_CODE } from "@/lib/sports";
import { cn } from "@/lib/utils";
import type { LeagueFilterValue } from "../types";

export type LeagueTabsProps = {
  sport: Sport;
  selectedLeague: LeagueFilterValue;
  onSelectLeague: (league: LeagueFilterValue) => void;
};

const LEAGUE_FILTER_ORDER_BY_SPORT: Record<
  Sport,
  readonly LeagueFilterValue[]
> = {
  football: ["all", "epl", "laliga", "bundesliga", "ucl"],
  lol: ["all", "lck", "fst", "msi", "ewc", "worlds"],
};

const GROUP_ARIA_LABEL_BY_SPORT: Record<Sport, string> = {
  football: "해외축구 리그 필터",
  lol: "LoL 리그 필터",
};

const getFilterLabel = (value: LeagueFilterValue): string =>
  value === "all" ? "전체" : LEAGUE_BY_CODE[value].name;

/** Horizontal league filter tabs with active highlight. */
export function LeagueTabs({
  sport,
  selectedLeague,
  onSelectLeague,
}: LeagueTabsProps) {
  const leagueOptions = LEAGUE_FILTER_ORDER_BY_SPORT[sport];

  return (
    <div
      role="group"
      aria-label={GROUP_ARIA_LABEL_BY_SPORT[sport]}
      className="no-scrollbar flex items-center gap-1 overflow-x-auto"
    >
      {leagueOptions.map((leagueOption) => {
        const isActive = leagueOption === selectedLeague;

        return (
          <button
            type="button"
            key={leagueOption}
            onClick={() => onSelectLeague(leagueOption)}
            aria-pressed={isActive}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              isActive
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-transparent bg-transparent font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
            )}
          >
            <span>{getFilterLabel(leagueOption)}</span>
          </button>
        );
      })}
    </div>
  );
}
