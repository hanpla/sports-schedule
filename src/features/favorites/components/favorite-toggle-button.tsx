"use client";

import type { MouseEvent } from "react";
import { Star } from "lucide-react";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import { LEAGUE_BY_CODE } from "@/features/matches/constants";
import { cn } from "@/lib/utils";
import { useFavorites } from "../hooks/use-favorites";

type FavoriteToggleTarget =
  | {
      kind: "league";
      leagueCode: LeagueCode;
      label?: string;
    }
  | {
      kind: "team";
      sport: Sport;
      externalTeamId: string;
      teamName?: string;
      label?: string;
    };

export type FavoriteToggleButtonProps = FavoriteToggleTarget & {
  size?: "sm" | "md";
  className?: string;
};

/** Compact accessible star button for toggling a league or team favorite. */
export function FavoriteToggleButton(props: FavoriteToggleButtonProps) {
  const { size = "sm", className } = props;
  const { isHydrated, isLeagueFavorite, isTeamFavorite, toggleLeague, toggleTeam } =
    useFavorites();

  const isActive =
    isHydrated &&
    (props.kind === "league"
      ? isLeagueFavorite(props.leagueCode)
      : isTeamFavorite(props.sport, props.externalTeamId));

  const targetName =
    props.kind === "league"
      ? (props.label ?? LEAGUE_BY_CODE[props.leagueCode].name)
      : (props.label ?? props.teamName ?? "팀");

  const ariaLabel = `${targetName} 즐겨찾기 ${isActive ? "해제" : "추가"}`;

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();

    if (props.kind === "league") {
      toggleLeague(props.leagueCode);
      return;
    }

    toggleTeam(props.sport, props.externalTeamId, props.teamName);
  };

  return (
    <button
      type="button"
      aria-pressed={isActive}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={handleClick}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
        size === "sm" ? "size-7" : "size-8",
        isActive
          ? "text-favorite hover:bg-amber-50"
          : "text-slate-500 hover:bg-surface-subtle hover:text-slate-700",
        className,
      )}
    >
      <Star
        className={size === "sm" ? "size-3.5" : "size-4"}
        fill={isActive ? "currentColor" : "none"}
        strokeWidth={2}
        aria-hidden="true"
      />
    </button>
  );
}
