"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import {
  SectionHeader,
  SectionHeaderMeta,
} from "@/components/common/section-header";
import { Badge } from "@/components/ui/badge";
import { LeagueEmblem } from "@/features/matches/components/emblem";
import { LEAGUE_BY_CODE } from "@/lib/sports";
import { cn } from "@/lib/utils";
import {
  DEFAULT_FOOTBALL_STANDING_LEAGUE,
  FOOTBALL_STANDING_LEAGUE_ORDER,
} from "../constants";
import type {
  FootballStandingLeagueCode,
  FootballStandingsByLeague,
} from "../types";
import {
  buildFootballStandingsHref,
  formatStandingsUpdatedKst,
  parseFootballStandingLeague,
} from "../utils";
import { StandingsLegend } from "./standings-legend";
import { StandingsTable } from "./standings-table";

export type FootballStandingsViewProps = {
  initialSelectedLeague: FootballStandingLeagueCode;
  standingsByLeague: FootballStandingsByLeague;
};

const syncLeagueUrl = (league: FootballStandingLeagueCode) => {
  if (typeof window !== "undefined") {
    window.history.replaceState(null, "", buildFootballStandingsHref(league));
  }
};

/** Interactive football league standings view with instant URL-synced league tabs. */
export function FootballStandingsView({
  initialSelectedLeague,
  standingsByLeague,
}: FootballStandingsViewProps) {
  const searchParams = useSearchParams();
  const [hasSwitchedLeague, setHasSwitchedLeague] = useState(false);

  const rawLeague = searchParams.get("league");
  const selectedLeague =
    rawLeague !== null
      ? parseFootballStandingLeague(rawLeague)
      : hasSwitchedLeague
        ? DEFAULT_FOOTBALL_STANDING_LEAGUE
        : initialSelectedLeague;

  const activeGroup = standingsByLeague[selectedLeague];
  const leagueMeta = LEAGUE_BY_CODE[selectedLeague];
  const leagueName = activeGroup?.leagueName ?? leagueMeta.name;
  const updatedLabel = activeGroup?.updatedAtIso
    ? formatStandingsUpdatedKst(activeGroup.updatedAtIso)
    : null;

  const handleSelectLeague = (nextLeague: FootballStandingLeagueCode) => {
    setHasSwitchedLeague(true);
    syncLeagueUrl(nextLeague);
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="리그 선택"
        className="rounded-sm border border-border bg-surface px-3 py-2 sm:px-3.5"
      >
        <div
          role="group"
          aria-label="해외축구 순위표 리그 필터"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto"
        >
          {FOOTBALL_STANDING_LEAGUE_ORDER.map((leagueCode) => {
            const isActive = leagueCode === selectedLeague;

            return (
              <button
                type="button"
                key={leagueCode}
                onClick={() => handleSelectLeague(leagueCode)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  isActive
                    ? "border-primary bg-primary font-semibold text-primary-foreground"
                    : "border-transparent bg-transparent font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
                )}
              >
                <span>{LEAGUE_BY_CODE[leagueCode].name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="football-standings-heading"
        className="space-y-3"
      >
        <SectionHeader
          id="football-standings-heading"
          leading={
            <LeagueEmblem
              leagueCode={selectedLeague}
              leagueName={leagueName}
              logoUrl={activeGroup?.leagueLogoUrl ?? null}
              size={20}
            />
          }
          title={leagueName}
          meta={activeGroup?.seasonLabel}
          action={
            updatedLabel ? (
              <SectionHeaderMeta>{updatedLabel}</SectionHeaderMeta>
            ) : undefined
          }
        >
          {activeGroup && activeGroup.currentMatchday !== null ? (
            <Badge
              variant="secondary"
              size="xs"
              className="font-mono tabular-nums"
            >
              {activeGroup.currentMatchday}R
            </Badge>
          ) : null}
        </SectionHeader>

        {activeGroup && activeGroup.rows.length > 0 ? (
          <div className="space-y-2.5">
            <StandingsTable
              leagueCode={selectedLeague}
              leagueName={activeGroup.leagueName}
              seasonLabel={activeGroup.seasonLabel}
              rows={activeGroup.rows}
            />
            <StandingsLegend leagueCode={selectedLeague} />
          </div>
        ) : (
          <EmptyState
            title="순위표 데이터가 아직 없습니다"
            description={`${leagueName} 순위 데이터가 동기화되면 이곳에 표시됩니다.`}
            actionLabel="일정 보기"
            actionHref={`/football?league=${selectedLeague}`}
          />
        )}
      </section>
    </div>
  );
}
