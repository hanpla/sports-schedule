"use client";

import { memo } from "react";
import { Badge } from "@/components/ui/badge";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString, getKstWeekdayLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { FeaturedMatchItem } from "../types";
import { LeagueEmblem, TeamEmblem } from "./emblem";

export type HomeFeaturedCardProps = {
  match: FeaturedMatchItem;
};

const formatFeaturedKstDateTime = (
  matchDateKst: string,
  startTimeIso: string,
): string => {
  const monthDay = `${matchDateKst.slice(5, 7)}/${matchDateKst.slice(8, 10)}`;
  const weekday = getKstWeekdayLabel(matchDateKst);
  const kickoffTime = getKstTimeString(startTimeIso);
  return `${monthDay} (${weekday}) ${kickoffTime}`;
};

const getScoreToneClass = (
  isTeamWinner: boolean,
  isOpponentWinner: boolean,
): string => {
  if (isTeamWinner) {
    return "font-bold text-foreground";
  }
  if (isOpponentWinner) {
    return "font-normal text-muted-foreground";
  }
  return "font-semibold text-foreground";
};

/** Editorial AI-curated featured match card with live score updates and one-line pick reason. */
export const HomeFeaturedCard = memo(function HomeFeaturedCard({
  match,
}: HomeFeaturedCardProps) {
  const isLive = match.status === "LIVE";
  const isFinished = match.status === "FINISHED";
  const isPostponed = match.status === "POSTPONED";
  const isCanceled = match.status === "CANCELED";
  const hasNumericScore =
    (isLive || isFinished) &&
    match.homeScore !== null &&
    match.awayScore !== null;

  const homeScore = match.homeScore ?? 0;
  const awayScore = match.awayScore ?? 0;
  const isHomeWinner = isFinished && hasNumericScore && homeScore > awayScore;
  const isAwayWinner = isFinished && hasNumericScore && awayScore > homeScore;

  const isHomeTbd = match.homeTeamId.toLowerCase() === "tbd";
  const isAwayTbd = match.awayTeamId.toLowerCase() === "tbd";

  const dateTimeLabel = formatFeaturedKstDateTime(
    match.matchDateKst,
    match.startTimeIso,
  );
  const metaTitle = match.round
    ? `${match.leagueName} · ${match.round}`
    : match.leagueName;

  const homeNameClass = isHomeWinner
    ? "font-bold text-foreground"
    : isFinished && isAwayWinner
      ? "font-normal text-muted-foreground"
      : "font-medium text-foreground";

  const awayNameClass = isAwayWinner
    ? "font-bold text-foreground"
    : isFinished && isHomeWinner
      ? "font-normal text-muted-foreground"
      : "font-medium text-foreground";

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-surface transition-colors",
        isLive ? "border-live-border bg-live-surface/25" : "border-border",
      )}
    >
      {/* Top meta bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              match.sport === "football" ? "bg-football" : "bg-lol",
            )}
            aria-hidden="true"
          />
          <LeagueEmblem
            leagueCode={match.leagueCode}
            leagueName={match.leagueName}
            logoUrl={match.leagueLogoUrl}
            size={15}
          />
          <span
            className="truncate text-[11px] font-medium text-muted-foreground"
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
            <Badge variant="secondary" size="xs" className="text-muted-foreground">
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
            className="tabular-nums text-[11px] font-medium text-muted-foreground"
          >
            {dateTimeLabel}
          </time>
        </div>
      </div>

      {/* Matchup body */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center justify-end gap-1.5">
          {!isHomeTbd ? (
            <FavoriteToggleButton
              kind="team"
              sport={match.sport}
              externalTeamId={match.homeTeamId}
              teamName={match.homeTeamName}
              size="sm"
            />
          ) : null}
          <span
            className={cn(
              "truncate text-right text-[13px] sm:text-sm",
              homeNameClass,
            )}
            title={match.homeTeamName}
          >
            {match.homeTeamName}
          </span>
          <TeamEmblem
            name={match.homeTeamName}
            logoUrl={match.homeTeamLogo}
            size={24}
          />
        </div>

        <div className="flex shrink-0 items-center justify-center px-1 tabular-nums">
          {hasNumericScore ? (
            isLive ? (
              <span className="inline-flex items-center gap-1 rounded border border-live-border bg-live-surface px-2 py-0.5 text-sm font-bold text-live">
                <span>{match.homeScore}</span>
                <span aria-hidden="true">:</span>
                <span>{match.awayScore}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[15px]">
                <span className={getScoreToneClass(isHomeWinner, isAwayWinner)}>
                  {match.homeScore}
                </span>
                <span
                  aria-hidden="true"
                  className="text-xs text-muted-foreground/60"
                >
                  :
                </span>
                <span className={getScoreToneClass(isAwayWinner, isHomeWinner)}>
                  {match.awayScore}
                </span>
              </span>
            )
          ) : (
            <span className="text-xs font-semibold text-muted-foreground">
              vs
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-start gap-1.5">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={24}
          />
          <span
            className={cn("truncate text-[13px] sm:text-sm", awayNameClass)}
            title={match.awayTeamName}
          >
            {match.awayTeamName}
          </span>
          {!isAwayTbd ? (
            <FavoriteToggleButton
              kind="team"
              sport={match.sport}
              externalTeamId={match.awayTeamId}
              teamName={match.awayTeamName}
              size="sm"
            />
          ) : null}
        </div>
      </div>

      {/* Bottom AI one-line reason */}
      <div className="mt-auto border-t border-border-subtle bg-surface-subtle/50 px-3.5 py-2.5">
        <p className="line-clamp-2 text-xs font-medium leading-relaxed text-foreground">
          {match.featuredReason}
        </p>
      </div>
    </article>
  );
});
