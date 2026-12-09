"use client";

import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import type { LeagueMatchGroup } from "../utils";
import { LeagueEmblem } from "./league-emblem";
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
    <section
      aria-label={`${group.leagueName} 경기 목록`}
      className="overflow-hidden rounded-lg border border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-3.5 py-2 sm:px-4">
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
      </div>

      <div className="divide-y divide-border-subtle">
        {group.matches.map((match) => (
          <MatchRow
            key={match.id}
            match={match}
            shouldShowDate={shouldShowDate}
            shouldShowLeague={false}
          />
        ))}
      </div>
    </section>
  );
}
