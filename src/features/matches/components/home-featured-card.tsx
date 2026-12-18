"use client";

import { memo } from "react";
import { Badge } from "@/components/ui/badge";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { FeaturedMatchItem } from "../types";
import {
  formatCompactKstDate,
  getMatchDisplayState,
  getScoreToneClass,
} from "../utils";
import { LeagueEmblem, TeamEmblem } from "./emblem";

export type HomeFeaturedCardProps = {
  match: FeaturedMatchItem;
};

/** Editorial AI-curated featured match card with live score updates and one-line pick reason. */
export const HomeFeaturedCard = memo(function HomeFeaturedCard({
  match,
}: HomeFeaturedCardProps) {
  const {
    isLive,
    isFinished,
    isPostponed,
    isCanceled,
    hasNumericScore,
    isHomeWinner,
    isAwayWinner,
    isHomeTbd,
    isAwayTbd,
    homeNameClass,
    awayNameClass,
  } = getMatchDisplayState(match);

  const dateTimeLabel = `${formatCompactKstDate(match.matchDateKst)} ${getKstTimeString(match.startTimeIso)}`;
  const metaTitle = match.round
    ? `${match.leagueName} · ${match.round}`
    : match.leagueName;

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-sm border bg-surface transition-colors duration-150 ease-out",
        isLive
          ? "border-live-border border-t-2 border-t-live bg-live-surface/25 hover:bg-live-surface/40"
          : match.sport === "football"
            ? "border-border border-t-2 border-t-football hover:border-x-foreground/30 hover:border-b-foreground/30"
            : "border-border border-t-2 border-t-lol hover:border-x-foreground/30 hover:border-b-foreground/30",
      )}
    >
      {/* Top meta bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <LeagueEmblem
            leagueCode={match.leagueCode}
            leagueName={match.leagueName}
            logoUrl={match.leagueLogoUrl}
            size={15}
          />
          <span
            className="truncate text-[11px] font-semibold text-muted-foreground"
            title={metaTitle}
          >
            {match.leagueName}
            {match.round ? ` · ${match.round}` : ""}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isLive ? (
            <Badge variant="live" size="xs">
              <span
                className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>LIVE</span>
              {match.statusDetail ? (
                <span className="tabular-nums font-medium">
                  {match.statusDetail}
                </span>
              ) : null}
            </Badge>
          ) : isFinished ? (
            <Badge
              variant="secondary"
              size="xs"
              className="text-muted-foreground"
            >
              종료
            </Badge>
          ) : isPostponed ? (
            <Badge variant="secondary" size="xs">
              연기
            </Badge>
          ) : isCanceled ? (
            <Badge
              variant="secondary"
              size="xs"
              className="line-through text-muted-foreground"
            >
              취소
            </Badge>
          ) : null}

          <time
            dateTime={match.startTimeIso}
            className="font-mono tabular-nums text-[11px] font-medium text-muted-foreground"
          >
            {dateTimeLabel}
          </time>
        </div>
      </div>

      {/* Matchup body */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 px-4 py-4">
        <div className="flex min-w-0 items-center justify-end gap-1.5">
          {!isHomeTbd ? (
            <FavoriteToggleButton
              sport={match.sport}
              externalTeamId={match.homeTeamId}
              teamName={match.homeTeamName}
              size="sm"
            />
          ) : null}
          <span
            className={cn(
              "truncate text-right text-[13.5px] tracking-tight sm:text-[15px]",
              homeNameClass,
            )}
            title={match.homeTeamName}
          >
            {match.homeTeamName}
          </span>
          <TeamEmblem
            name={match.homeTeamName}
            logoUrl={match.homeTeamLogo}
            size={28}
          />
        </div>

        <div className="flex shrink-0 items-center justify-center px-1 tabular-nums">
          {hasNumericScore ? (
            isLive ? (
              <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-live-border bg-live-surface px-2.5 py-1 font-display text-[22px] leading-none font-bold text-live tabular-nums">
                <span>{match.homeScore}</span>
                <span aria-hidden="true">:</span>
                <span>{match.awayScore}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-display text-[24px] leading-none tabular-nums tracking-tight">
                <span className={getScoreToneClass(isHomeWinner, isAwayWinner)}>
                  {match.homeScore}
                </span>
                <span
                  aria-hidden="true"
                  className="text-muted-foreground/60"
                >
                  :
                </span>
                <span className={getScoreToneClass(isAwayWinner, isHomeWinner)}>
                  {match.awayScore}
                </span>
              </span>
            )
          ) : (
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase text-muted-foreground">
              VS
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-start gap-1.5">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={28}
          />
          <span
            className={cn(
              "truncate text-[13.5px] tracking-tight sm:text-[15px]",
              awayNameClass,
            )}
            title={match.awayTeamName}
          >
            {match.awayTeamName}
          </span>
          {!isAwayTbd ? (
            <FavoriteToggleButton
              sport={match.sport}
              externalTeamId={match.awayTeamId}
              teamName={match.awayTeamName}
              size="sm"
            />
          ) : null}
        </div>
      </div>

      {/* Bottom AI editorial pick reason */}
      <div className="mt-auto border-t border-border-subtle px-4 py-3">
        <p className="line-clamp-2 border-l-2 border-foreground/30 pl-2.5 text-xs font-medium leading-relaxed text-foreground/90">
          {match.featuredReason}
        </p>
      </div>
    </article>
  );
});
