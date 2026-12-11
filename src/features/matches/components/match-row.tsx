"use client";

import { memo } from "react";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString, getKstWeekdayLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { MatchCardItem } from "../types";
import { LeagueEmblem, TeamEmblem } from "./emblem";

export type MatchRowProps = {
  match: MatchCardItem;
  shouldShowDate?: boolean;
  shouldShowLeague?: boolean;
};

const formatCompactKstDate = (matchDateKst: string): string => {
  const monthDay = `${matchDateKst.slice(5, 7)}/${matchDateKst.slice(8, 10)}`;
  const weekday = getKstWeekdayLabel(matchDateKst);
  return `${monthDay} (${weekday})`;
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

/** High-density editorial 1-row scoreboard item designed to live inside a divided panel. */
export const MatchRow = memo(function MatchRow({
  match,
  shouldShowDate = false,
  shouldShowLeague = false,
}: MatchRowProps) {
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

  const kickoffTime = getKstTimeString(match.startTimeIso);
  const compactDate = shouldShowDate
    ? formatCompactKstDate(match.matchDateKst)
    : null;
  const statusLabel = isPostponed
    ? "연기"
    : isCanceled
      ? "취소"
      : isFinished
        ? "종료"
        : null;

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
    <div
      className={cn(
        "group/match px-3.5 py-2.5 transition-colors hover:bg-surface-subtle/50 sm:px-4",
        isLive &&
          "border-l-2 border-l-live bg-live-surface/35 hover:bg-live-surface/55",
      )}
    >
      <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[100px_1fr_76px_1fr_112px] sm:gap-y-0">
        {/* Cell 1: Time / Live status */}
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 text-[11px] sm:block">
          {isLive ? (
            <>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-live sm:gap-1.5 sm:font-bold">
                <span
                  className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                  aria-hidden="true"
                />
                LIVE
              </span>
              {match.statusDetail ? (
                <span className="truncate font-semibold text-live tabular-nums sm:block sm:font-medium sm:text-live/90">
                  <span className="sm:hidden">· </span>
                  {match.statusDetail}
                </span>
              ) : null}
            </>
          ) : (
            <>
              <time
                dateTime={match.startTimeIso}
                className={cn(
                  "shrink-0 whitespace-nowrap tabular-nums font-medium sm:block sm:text-[13px] sm:leading-tight",
                  isCanceled
                    ? "text-muted-foreground line-through"
                    : isFinished
                      ? "text-muted-foreground"
                      : "text-foreground sm:font-semibold",
                )}
              >
                {compactDate ? (
                  <span className="sm:hidden">{compactDate} · </span>
                ) : null}
                {kickoffTime}
              </time>
              {compactDate || statusLabel ? (
                <span
                  className={cn(
                    "truncate tabular-nums text-[11px] text-muted-foreground sm:block",
                    !statusLabel && "hidden sm:block",
                  )}
                >
                  {compactDate ? (
                    <span className="hidden sm:inline">{compactDate}</span>
                  ) : null}
                  {compactDate && statusLabel ? (
                    <span className="hidden sm:inline"> · </span>
                  ) : null}
                  {statusLabel ? (
                    <span
                      className={cn(
                        isPostponed && "font-medium text-amber-800",
                        isCanceled && "line-through sm:no-underline",
                      )}
                    >
                      {statusLabel}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </>
          )}
        </div>

        {/* Cell 2: Meta / League */}
        {shouldShowLeague || match.round ? (
          <div className="col-start-2 col-span-2 row-start-1 flex min-w-0 items-center justify-end gap-1 text-right sm:col-start-5 sm:col-span-1 sm:row-start-1 sm:gap-1.5">
            {shouldShowLeague ? (
              <>
                <LeagueEmblem
                  leagueCode={match.leagueCode}
                  leagueName={match.leagueName}
                  logoUrl={match.leagueLogoUrl}
                  size={15}
                />
                <span
                  className="truncate text-[11px] text-muted-foreground sm:font-medium"
                  title={
                    match.round
                      ? `${match.leagueName} · ${match.round}`
                      : match.leagueName
                  }
                >
                  {match.leagueName}
                  {match.round ? (
                    <span className="sm:hidden"> · {match.round}</span>
                  ) : null}
                </span>
              </>
            ) : (
              <span
                className="truncate text-[11px] text-muted-foreground"
                title={match.round ?? undefined}
              >
                {match.round}
              </span>
            )}
          </div>
        ) : null}

        {/* Cell 3: Home Team */}
        <div className="col-start-1 col-span-2 row-start-2 flex min-w-0 items-center gap-2 sm:col-start-2 sm:col-span-1 sm:row-start-1 sm:flex-row-reverse">
          <TeamEmblem
            name={match.homeTeamName}
            logoUrl={match.homeTeamLogo}
            size={20}
          />
          <span
            className={cn(
              "truncate text-[13px] sm:text-right sm:text-[13.5px]",
              homeNameClass,
            )}
          >
            {match.homeTeamName}
          </span>
          {!isHomeTbd ? (
            <FavoriteToggleButton
              kind="team"
              sport={match.sport}
              externalTeamId={match.homeTeamId}
              teamName={match.homeTeamName}
              size="sm"
              shouldRevealOnGroupHover
            />
          ) : null}
        </div>

        {/* Cell 4: Score / vs */}
        <div className="col-start-3 row-start-2 row-span-2 flex flex-col items-end justify-center gap-1.5 tabular-nums sm:col-start-3 sm:row-start-1 sm:row-span-1 sm:flex-row sm:items-center sm:justify-center sm:gap-0">
          {hasNumericScore ? (
            isLive ? (
              <span className="flex flex-col items-end gap-1.5 text-sm font-bold text-live sm:inline-flex sm:flex-row sm:items-center sm:gap-1 sm:rounded sm:border sm:border-live-border sm:bg-live-surface sm:px-2 sm:py-0.5">
                <span className="leading-5 sm:leading-normal">
                  {match.homeScore}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  :
                </span>
                <span className="leading-5 sm:leading-normal">
                  {match.awayScore}
                </span>
              </span>
            ) : (
              <span className="flex flex-col items-end gap-1.5 text-sm sm:inline-flex sm:flex-row sm:items-center sm:gap-1.5 sm:text-[15px]">
                <span
                  className={cn(
                    "leading-5 sm:leading-normal",
                    getScoreToneClass(isHomeWinner, isAwayWinner),
                  )}
                >
                  {match.homeScore}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden text-xs text-muted-foreground/60 sm:inline"
                >
                  :
                </span>
                <span
                  className={cn(
                    "leading-5 sm:leading-normal",
                    getScoreToneClass(isAwayWinner, isHomeWinner),
                  )}
                >
                  {match.awayScore}
                </span>
              </span>
            )
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
              vs
            </span>
          )}
        </div>

        {/* Cell 5: Away Team */}
        <div className="col-start-1 col-span-2 row-start-3 flex min-w-0 items-center justify-start gap-2 sm:col-start-4 sm:col-span-1 sm:row-start-1">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={20}
          />
          <span
            className={cn("truncate text-[13px] sm:text-[13.5px]", awayNameClass)}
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
              shouldRevealOnGroupHover
            />
          ) : null}
        </div>
      </div>
    </div>
  );
});
