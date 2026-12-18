"use client";

import { memo } from "react";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { MatchCardItem } from "../types";
import {
  formatCompactKstDate,
  getMatchDisplayState,
  getScoreToneClass,
} from "../utils";
import { LeagueEmblem, TeamEmblem } from "./emblem";

export type MatchRowProps = {
  match: MatchCardItem;
  shouldShowDate?: boolean;
  shouldShowLeague?: boolean;
};

/** High-density editorial 1-row scoreboard item designed to live inside a divided panel. */
export const MatchRow = memo(function MatchRow({
  match,
  shouldShowDate = false,
  shouldShowLeague = false,
}: MatchRowProps) {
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

  return (
    <div
      className={cn(
        "group/match px-3.5 py-3 transition-colors duration-150 ease-out hover:bg-surface-subtle/60 sm:px-4 sm:py-2.5",
        isLive &&
          "border-l-[3px] border-l-live bg-live-surface/40 hover:bg-live-surface/65",
      )}
    >
      <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[112px_1fr_88px_1fr_124px] sm:gap-y-0">
        {/* Cell 1: Time / Live status */}
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 text-[11px] sm:block">
          {isLive ? (
            <>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-mono text-[11px] font-semibold tracking-wider text-live sm:gap-1.5">
                <span
                  className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                  aria-hidden="true"
                />
                LIVE
              </span>
              {match.statusDetail ? (
                <span className="truncate font-mono text-[11px] font-medium text-live/90 tabular-nums sm:block">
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
                  "shrink-0 whitespace-nowrap font-mono text-[12px] tracking-tight tabular-nums sm:block sm:text-[13px] sm:leading-tight",
                  isCanceled
                    ? "text-muted-foreground line-through"
                    : isFinished
                      ? "text-muted-foreground"
                      : "font-semibold text-foreground",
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
                    "truncate font-mono text-[11px] text-muted-foreground tabular-nums sm:block",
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
                        isPostponed && "font-medium text-postponed",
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
                  className="truncate text-[11px] font-medium text-muted-foreground"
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
                className="truncate text-[11px] font-medium text-muted-foreground"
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
            size={22}
          />
          <span
            className={cn(
              "truncate text-[13.5px] tracking-tight sm:text-right sm:text-[14px]",
              homeNameClass,
            )}
          >
            {match.homeTeamName}
          </span>
          {!isHomeTbd ? (
            <FavoriteToggleButton
              sport={match.sport}
              externalTeamId={match.homeTeamId}
              teamName={match.homeTeamName}
              size="sm"
              shouldRevealOnGroupHover
            />
          ) : null}
        </div>

        {/* Cell 4: Score / VS */}
        <div className="col-start-3 row-start-2 row-span-2 flex flex-col items-end justify-center gap-1.5 tabular-nums sm:col-start-3 sm:row-start-1 sm:row-span-1 sm:flex-row sm:items-center sm:justify-center sm:gap-0">
          {hasNumericScore ? (
            isLive ? (
              <span className="flex flex-col items-end gap-1.5 font-display text-[19px] leading-5 font-bold text-live tabular-nums sm:inline-flex sm:flex-row sm:items-center sm:gap-1.5 sm:rounded-[3px] sm:border sm:border-live-border sm:bg-live-surface sm:px-2 sm:py-1 sm:text-[21px] sm:leading-none">
                <span>{match.homeScore}</span>
                <span aria-hidden="true" className="hidden sm:inline">
                  :
                </span>
                <span>{match.awayScore}</span>
              </span>
            ) : (
              <span className="flex flex-col items-end gap-1.5 font-display text-[19px] leading-5 tracking-tight tabular-nums sm:inline-flex sm:flex-row sm:items-center sm:gap-1.5 sm:text-[22px] sm:leading-none">
                <span className={getScoreToneClass(isHomeWinner, isAwayWinner)}>
                  {match.homeScore}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden text-muted-foreground/60 sm:inline"
                >
                  :
                </span>
                <span className={getScoreToneClass(isAwayWinner, isHomeWinner)}>
                  {match.awayScore}
                </span>
              </span>
            )
          ) : (
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-foreground">
              VS
            </span>
          )}
        </div>

        {/* Cell 5: Away Team */}
        <div className="col-start-1 col-span-2 row-start-3 flex min-w-0 items-center justify-start gap-2 sm:col-start-4 sm:col-span-1 sm:row-start-1">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={22}
          />
          <span
            className={cn(
              "truncate text-[13.5px] tracking-tight sm:text-[14px]",
              awayNameClass,
            )}
          >
            {match.awayTeamName}
          </span>
          {!isAwayTbd ? (
            <FavoriteToggleButton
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
