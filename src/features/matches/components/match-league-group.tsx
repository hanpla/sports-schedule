"use client";

import {
  SurfacePanel,
  SurfacePanelHeader,
  SurfacePanelList,
} from "@/components/common/surface-panel";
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
      className="match-panel-virtualized"
    >
      <SurfacePanelHeader>
        <div className="flex min-w-0 items-center gap-2">
          <LeagueEmblem
            leagueCode={group.leagueCode}
            leagueName={group.leagueName}
            logoUrl={group.leagueLogoUrl}
            size={16}
          />
          <h3 className="truncate text-xs font-bold tracking-tight text-foreground">
            {group.leagueName}
          </h3>
        </div>
        <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
          {group.matches.length}경기
        </span>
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
