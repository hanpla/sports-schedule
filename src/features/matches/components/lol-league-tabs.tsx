"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import { cn } from "@/lib/utils";
import { LEAGUE_BY_CODE } from "../constants";
import type { LeagueFilterValue } from "../types";

const LOL_LEAGUE_FILTER_ORDER: readonly LeagueFilterValue[] = [
  "all",
  "lck",
  "msi",
  "ewc",
  "worlds",
];

export type LolLeagueTabsProps = {
  selectedYear: number;
  selectedMonth: number;
  selectedLeague: LeagueFilterValue;
};

const getFilterLabel = (value: LeagueFilterValue): string => {
  if (value === "all") {
    return "전체";
  }

  return LEAGUE_BY_CODE[value].name;
};

/** Bottom-tier LoL league filter pills with active highlight and favorite indicator. */
export function LolLeagueTabs({
  selectedYear,
  selectedMonth,
  selectedLeague,
}: LolLeagueTabsProps) {
  const { isHydrated, isLeagueFavorite } = useFavorites();

  return (
    <nav
      aria-label="LoL 리그 필터"
      className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
    >
      {LOL_LEAGUE_FILTER_ORDER.map((leagueOption) => {
        const isSelected = leagueOption === selectedLeague;
        const isFavorited =
          leagueOption !== "all" &&
          isHydrated &&
          isLeagueFavorite(leagueOption);
        const label = getFilterLabel(leagueOption);

        return (
          <Link
            key={leagueOption}
            href={`/lol?year=${selectedYear}&month=${selectedMonth}&league=${leagueOption}`}
            aria-current={isSelected ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
              isSelected
                ? "border-foreground bg-foreground font-semibold text-white"
                : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
            )}
          >
            <span>{label}</span>
            {isFavorited ? (
              <>
                <Star
                  className={cn(
                    "size-3 shrink-0",
                    isSelected ? "text-amber-300" : "text-favorite",
                  )}
                  fill="currentColor"
                  aria-hidden="true"
                />
                <span className="sr-only"> (즐겨찾기)</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
