"use client";

import { memo } from "react";
import { SurfacePanel } from "@/components/common/surface-panel";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { useIsFavorite } from "@/features/favorites/hooks/use-favorites";
import { makeTeamKey } from "@/features/favorites/utils";
import { TeamEmblem } from "@/features/matches/components/emblem";
import { cn } from "@/lib/utils";
import { STANDING_ZONE_BAR_CLASS } from "../constants";
import type {
  FootballStandingLeagueCode,
  StandingRowItem,
  StandingZoneRule,
} from "../types";
import { formatGoalDifference, getStandingZoneForPosition } from "../utils";

type StandingTableRowProps = {
  row: StandingRowItem;
  zone: StandingZoneRule | null;
  isFirstRow: boolean;
  isZoneBoundary: boolean;
};

const getGoalDifferenceToneClass = (diff: number): string => {
  if (diff > 0) {
    return "text-football";
  }
  if (diff < 0) {
    return "text-destructive";
  }
  return "text-muted-foreground";
};

const StandingTableRow = memo(function StandingTableRow({
  row,
  zone,
  isFirstRow,
  isZoneBoundary,
}: StandingTableRowProps) {
  const isFavorite = useIsFavorite(makeTeamKey("football", row.teamId));

  return (
    <tr
      className={cn(
        "group/match transition-colors duration-150 ease-out",
        !isFirstRow &&
          (isZoneBoundary
            ? "border-t border-border"
            : "border-t border-border-subtle"),
        isFavorite
          ? "bg-favorite-surface/75 hover:bg-favorite-surface"
          : "hover:bg-surface-subtle/60",
      )}
    >
      <td
        title={zone?.label}
        className="relative py-2.5 pr-0.5 pl-1.5 text-center font-mono text-xs font-semibold tabular-nums text-foreground sm:pr-2 sm:pl-3"
      >
        {zone ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-0 left-0 w-[3px]",
              STANDING_ZONE_BAR_CLASS[zone.type],
            )}
          />
        ) : null}
        <span>{row.position}</span>
      </td>

      <td className="py-2 pr-1 pl-1.5 sm:px-3 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <TeamEmblem name={row.teamName} logoUrl={row.teamLogo} size={20} />
          <span
            title={row.teamName}
            className={cn(
              "min-w-0 truncate text-[13px] tracking-tight sm:text-[14px]",
              isFavorite
                ? "font-semibold text-foreground"
                : "font-medium text-foreground",
            )}
          >
            {row.teamName}
          </span>
          <FavoriteToggleButton
            sport="football"
            externalTeamId={row.teamId}
            teamName={row.teamName}
            size="sm"
            shouldRevealOnGroupHover
            className="ml-auto sm:ml-0"
          />
        </div>
      </td>

      <td className="px-0.5 py-2.5 text-center font-mono text-xs font-medium tabular-nums text-foreground sm:px-2">
        {row.playedGames}
      </td>
      <td className="px-0 py-2.5 text-center font-mono text-xs tabular-nums text-muted-foreground sm:px-2">
        {row.won}
      </td>
      <td className="px-0 py-2.5 text-center font-mono text-xs tabular-nums text-muted-foreground sm:px-2">
        {row.draw}
      </td>
      <td className="px-0 py-2.5 text-center font-mono text-xs tabular-nums text-muted-foreground sm:px-2">
        {row.lost}
      </td>
      <td className="hidden px-2 py-2.5 text-center font-mono text-xs tabular-nums text-muted-foreground sm:table-cell">
        {row.goalsFor}
      </td>
      <td className="hidden px-2 py-2.5 text-center font-mono text-xs tabular-nums text-muted-foreground sm:table-cell">
        {row.goalsAgainst}
      </td>
      <td
        className={cn(
          "px-0.5 py-2.5 text-center font-mono text-xs font-medium tabular-nums sm:px-2",
          getGoalDifferenceToneClass(row.goalDifference),
        )}
      >
        {formatGoalDifference(row.goalDifference)}
      </td>
      <td className="py-2.5 pr-1.5 pl-0.5 text-center font-mono text-[13px] font-bold tabular-nums text-foreground sm:px-2 sm:text-sm">
        {row.points}
      </td>
    </tr>
  );
});

export type StandingsTableProps = {
  leagueCode: FootballStandingLeagueCode;
  leagueName: string;
  seasonLabel: string;
  rows: readonly StandingRowItem[];
};

/** Editorial football standings table with zone cutoffs, responsive columns, and favorite highlights. */
export function StandingsTable({
  leagueCode,
  leagueName,
  seasonLabel,
  rows,
}: StandingsTableProps) {
  return (
    <SurfacePanel>
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">
          {leagueName} {seasonLabel} 순위표
        </caption>
        <thead>
          <tr className="whitespace-nowrap border-b border-border-subtle bg-surface-subtle/65 font-mono text-[11px] font-semibold text-muted-foreground">
            <th
              scope="col"
              className="w-9 py-2.5 pr-0.5 pl-1.5 text-center sm:w-12 sm:pr-2 sm:pl-3"
            >
              순위
            </th>
            <th scope="col" className="py-2.5 pr-1 pl-1.5 text-left sm:px-3">
              팀
            </th>
            <th
              scope="col"
              className="w-8 px-0.5 py-2.5 text-center sm:w-11 sm:px-2"
            >
              경기
            </th>
            <th
              scope="col"
              className="w-[22px] px-0 py-2.5 text-center sm:w-10 sm:px-2"
            >
              승
            </th>
            <th
              scope="col"
              className="w-[22px] px-0 py-2.5 text-center sm:w-10 sm:px-2"
            >
              무
            </th>
            <th
              scope="col"
              className="w-[22px] px-0 py-2.5 text-center sm:w-10 sm:px-2"
            >
              패
            </th>
            <th
              scope="col"
              className="hidden px-2 py-2.5 text-center sm:table-cell sm:w-11"
            >
              득
            </th>
            <th
              scope="col"
              className="hidden px-2 py-2.5 text-center sm:table-cell sm:w-11"
            >
              실
            </th>
            <th
              scope="col"
              className="w-8 px-0.5 py-2.5 text-center sm:w-12 sm:px-2"
            >
              득실
            </th>
            <th
              scope="col"
              className="w-9 py-2.5 pr-1.5 pl-0.5 text-center text-foreground sm:w-14 sm:px-2"
            >
              승점
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const zone = getStandingZoneForPosition(leagueCode, row.position);
            const prevRow = index > 0 ? rows[index - 1] : undefined;
            const prevZone = prevRow
              ? getStandingZoneForPosition(leagueCode, prevRow.position)
              : null;
            const isZoneBoundary =
              index > 0 && (zone?.type ?? null) !== (prevZone?.type ?? null);

            return (
              <StandingTableRow
                key={row.id}
                row={row}
                zone={zone}
                isFirstRow={index === 0}
                isZoneBoundary={isZoneBoundary}
              />
            );
          })}
        </tbody>
      </table>
    </SurfacePanel>
  );
}
