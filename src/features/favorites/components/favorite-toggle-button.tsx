"use client";

import { memo, type MouseEvent } from "react";
import { Star } from "lucide-react";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import { LEAGUE_BY_CODE } from "@/features/matches/constants";
import { cn } from "@/lib/utils";
import { useIsFavorite } from "../hooks/use-favorites";
import { toggleLeagueFavorite, toggleTeamFavorite } from "../store";
import { makeTeamKey } from "../utils";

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
  shouldRevealOnGroupHover?: boolean;
  className?: string;
};

/** Compact accessible star button for toggling a league or team favorite. */
export const FavoriteToggleButton = memo(function FavoriteToggleButton(
  props: FavoriteToggleButtonProps,
) {
  const { size = "sm", shouldRevealOnGroupHover = false, className } = props;

  const key =
    props.kind === "league"
      ? `league:${props.leagueCode}`
      : `team:${makeTeamKey(props.sport, props.externalTeamId)}`;

  const isActive = useIsFavorite(key);

  const targetName =
    props.kind === "league"
      ? (props.label ?? LEAGUE_BY_CODE[props.leagueCode].name)
      : (props.label ?? props.teamName ?? "팀");

  const ariaLabel = `${targetName} 즐겨찾기 ${isActive ? "해제" : "추가"}`;

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();

    if (props.kind === "league") {
      toggleLeagueFavorite(props.leagueCode);
      return;
    }

    toggleTeamFavorite(props.sport, props.externalTeamId, props.teamName);
  };

  return (
    <button
      type="button"
      aria-pressed={isActive}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={handleClick}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md transition-[color,background-color,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        size === "sm" ? "size-7 sm:size-6" : "size-8",
        isActive
          ? "opacity-100 text-favorite hover:bg-favorite-surface"
          : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
        shouldRevealOnGroupHover &&
          !isActive &&
          "opacity-75 sm:opacity-0 sm:group-hover/match:opacity-100 sm:group-focus-within/match:opacity-100 focus-visible:opacity-100",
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
});
