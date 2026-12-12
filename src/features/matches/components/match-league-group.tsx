"use client";

import {
  SurfacePanel,
  SurfacePanelHeader,
  SurfacePanelList,
} from "@/components/common/surface-panel";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import type { LeagueMatchGroup } from "../utils";
import { LeagueEmblem } from "./emblem";
import { MatchRow } from "./match-row";

export type MatchLeagueGroupProps = {
  group: LeagueMatchGroup;
  shouldShowDate?: boolean;
};

/** Crisp 1px-bordered league group scoreboard panel with shared header and divided rows. */
export function MatchLeagueGroup({
  group,
  shouldShowDate = false,
}: MatchLeagueGroupProps) {
  return (
    <SurfacePanel
      as="section"
      aria-label={`${group.leagueName} 경기 목록`}
    >
      <SurfacePanelHeader>
        <div className="flex min-w-0 items-center gap-2">
          <LeagueEmblem
            leagueCode={group.leagueCode}
            leagueName={group.leagueName}
            logoUrl={group.leagueLogoUrl}
            size={16}
          />
          <h3 className="truncate text-xs font-semibold tracking-tight text-foreground">
            {group.leagueName}
          </h3>
          <span className="tabular-nums text-[11px] text-muted-foreground">
            {group.matches.length}
          </span>
        </div>

        <FavoriteToggleButton
          kind="league"
          leagueCode={group.leagueCode}
          label={group.leagueName}
          size="sm"
        />
      </SurfacePanelHeader>

      <SurfacePanelList>
        {group.matches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            shouldShowDate={shouldShowDate}
            shouldShowLeague={false}
          />
        ))}
      </SurfacePanelList>
    </SurfacePanel>
  );
}
