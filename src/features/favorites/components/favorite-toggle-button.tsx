"use client";

import { memo, type MouseEvent } from "react";
import { Star } from "lucide-react";
import type { Sport } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { useIsFavorite } from "../hooks/use-favorites";
import { toggleTeamFavorite } from "../store";
import { makeTeamKey } from "../utils";

export type FavoriteToggleButtonProps = {
  sport: Sport;
  externalTeamId: string;
  teamName?: string;
  label?: string;
  size?: "sm" | "md";
  shouldRevealOnGroupHover?: boolean;
  className?: string;
};

/** Compact accessible star button for toggling a team favorite. */
export const FavoriteToggleButton = memo(function FavoriteToggleButton({
  sport,
  externalTeamId,
  teamName,
  label,
  size = "sm",
  shouldRevealOnGroupHover = false,
  className,
}: FavoriteToggleButtonProps) {
  const teamKey = makeTeamKey(sport, externalTeamId);
  const isActive = useIsFavorite(teamKey);
  const targetName = label ?? teamName ?? "팀";
  const ariaLabel = `${targetName} 즐겨찾기 ${isActive ? "해제" : "추가"}`;

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    toggleTeamFavorite(sport, externalTeamId, teamName);
  };

  return (
    <button
      type="button"
      aria-pressed={isActive}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={handleClick}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm transition-[color,background-color,opacity] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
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
