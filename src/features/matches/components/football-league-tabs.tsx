"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";
import type { LeagueCode } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { LEAGUE_BY_CODE } from "../constants";
import type { LeagueFilterValue } from "../types";

export type FootballLeagueTabsProps = {
  selectedDate: string;
  selectedLeague: LeagueFilterValue;
};

type LeagueTabItem = {
  code: LeagueFilterValue;
  label: string;
  leagueCode?: LeagueCode;
};

const FOOTBALL_LEAGUE_TABS: readonly LeagueTabItem[] = [
  { code: "all", label: "전체" },
  { code: "epl", label: LEAGUE_BY_CODE.epl.name, leagueCode: "epl" },
  { code: "laliga", label: LEAGUE_BY_CODE.laliga.name, leagueCode: "laliga" },
  {
    code: "bundesliga",
    label: LEAGUE_BY_CODE.bundesliga.name,
    leagueCode: "bundesliga",
  },
  { code: "ucl", label: LEAGUE_BY_CODE.ucl.name, leagueCode: "ucl" },
];

/** Horizontal league filter tabs for the football daily view. */
export function FootballLeagueTabs({
  selectedDate,
  selectedLeague,
}: FootballLeagueTabsProps) {
  const { isHydrated, isLeagueFavorite } = useFavorites();

  return (
    <nav
      aria-label="해외축구 리그 필터"
      className="no-scrollbar flex items-center gap-1 overflow-x-auto"
    >
      {FOOTBALL_LEAGUE_TABS.map((tab) => {
        const isActive = selectedLeague === tab.code;
        const isFavoriteLeague =
          isHydrated &&
          tab.leagueCode !== undefined &&
          isLeagueFavorite(tab.leagueCode);

        return (
          <Link
            key={tab.code}
            href={`/football?date=${selectedDate}&league=${tab.code}`}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              isActive
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-transparent bg-transparent font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
            )}
          >
            <span>{tab.label}</span>
            {isFavoriteLeague ? (
              <>
                <Star
                  className={cn(
                    "size-3 shrink-0",
                    isActive ? "text-amber-300" : "text-favorite",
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
