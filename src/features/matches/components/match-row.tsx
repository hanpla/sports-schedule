"use client";

import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString, getKstWeekdayLabel } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { MatchCardItem } from "../types";
import { LeagueEmblem } from "./league-emblem";
import { TeamEmblem } from "./team-emblem";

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

/** High-density editorial 1-row scoreboard item designed to live inside a divided panel. */
export function MatchRow({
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

  const renderDesktopSubline = () => {
    if (compactDate) {
      if (isPostponed) {
        return (
          <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
            {compactDate} · <span className="font-medium text-amber-800">연기</span>
          </span>
        );
      }
      if (isCanceled) {
        return (
          <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
            {compactDate} · 취소
          </span>
        );
      }
      if (isFinished) {
        return (
          <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
            {compactDate} · 종료
          </span>
        );
      }
      return (
        <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
          {compactDate}
        </span>
      );
    }

    if (isPostponed) {
      return (
        <span className="block truncate tabular-nums text-[11px] font-medium text-amber-800">
          연기
        </span>
      );
    }
    if (isCanceled) {
      return (
        <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
          취소
        </span>
      );
    }
    if (isFinished) {
      return (
        <span className="block truncate tabular-nums text-[11px] text-muted-foreground">
          종료
        </span>
      );
    }

    return null;
  };

  return (
    <div
      className={cn(
        "group/match px-3.5 py-2.5 transition-colors hover:bg-surface-subtle/50 sm:px-4",
        isLive &&
          "border-l-2 border-l-live bg-live-surface/35 hover:bg-live-surface/55",
      )}
    >
      {/* Mobile layout */}
      <div className="sm:hidden">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex min-w-0 items-center gap-1.5">
            {isLive ? (
              <span className="inline-flex items-center gap-1 font-semibold text-live">
                <span
                  className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                  aria-hidden="true"
                />
                LIVE{match.statusDetail ? ` · ${match.statusDetail}` : ""}
              </span>
            ) : (
              <>
                <time
                  dateTime={match.startTimeIso}
                  className={cn(
                    "tabular-nums font-medium",
                    isCanceled
                      ? "text-muted-foreground line-through"
                      : isFinished
                        ? "text-muted-foreground"
                        : "text-foreground",
                  )}
                >
                  {compactDate ? `${compactDate} · ${kickoffTime}` : kickoffTime}
                </time>
                {isPostponed ? (
                  <span className="font-medium text-amber-800">연기</span>
                ) : isCanceled ? (
                  <span className="text-muted-foreground line-through">취소</span>
                ) : isFinished ? (
                  <span className="text-muted-foreground">종료</span>
                ) : null}
              </>
            )}
          </div>

          {shouldShowLeague ? (
            <div className="flex min-w-0 items-center gap-1 text-muted-foreground">
              <LeagueEmblem
                leagueCode={match.leagueCode}
                leagueName={match.leagueName}
                logoUrl={match.leagueLogoUrl}
                size={14}
              />
              <span className="truncate">
                {match.round
                  ? `${match.leagueName} · ${match.round}`
                  : match.leagueName}
              </span>
            </div>
          ) : match.round ? (
            <span className="truncate text-muted-foreground">{match.round}</span>
          ) : null}
        </div>

        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5">
          <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-2">
            <TeamEmblem
              name={match.homeTeamName}
              logoUrl={match.homeTeamLogo}
              size={20}
            />
            <span className={cn("truncate text-[13px]", homeNameClass)}>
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

          <div className="col-start-1 row-start-2 flex min-w-0 items-center gap-2">
            <TeamEmblem
              name={match.awayTeamName}
              logoUrl={match.awayTeamLogo}
              size={20}
            />
            <span className={cn("truncate text-[13px]", awayNameClass)}>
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

          <div className="col-start-2 row-start-1 row-span-2 flex flex-col items-end justify-center gap-1.5 tabular-nums">
            {hasNumericScore ? (
              <>
                <span
                  className={cn(
                    "text-sm leading-5",
                    isLive
                      ? "font-bold text-live"
                      : isHomeWinner
                        ? "font-bold text-foreground"
                        : isAwayWinner
                          ? "font-normal text-muted-foreground"
                          : "font-semibold text-foreground",
                  )}
                >
                  {match.homeScore}
                </span>
                <span
                  className={cn(
                    "text-sm leading-5",
                    isLive
                      ? "font-bold text-live"
                      : isAwayWinner
                        ? "font-bold text-foreground"
                        : isHomeWinner
                          ? "font-normal text-muted-foreground"
                          : "font-semibold text-foreground",
                  )}
                >
                  {match.awayScore}
                </span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-muted-foreground">
                vs
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Desktop layout */}
      <div className="hidden sm:grid sm:grid-cols-[100px_1fr_76px_1fr_112px] sm:items-center sm:gap-x-3">
        {/* Col 1: Time / Live status */}
        <div className="min-w-0">
          {isLive ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-live">
                <span
                  className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                  aria-hidden="true"
                />
                LIVE
              </span>
              {match.statusDetail ? (
                <span className="block truncate text-[11px] font-medium text-live/90 tabular-nums">
                  {match.statusDetail}
                </span>
              ) : null}
            </>
          ) : (
            <>
              <time
                dateTime={match.startTimeIso}
                className={cn(
                  "block tabular-nums text-[13px] leading-tight",
                  isCanceled
                    ? "font-medium text-muted-foreground line-through"
                    : isFinished
                      ? "font-medium text-muted-foreground"
                      : "font-semibold text-foreground",
                )}
              >
                {kickoffTime}
              </time>
              {renderDesktopSubline()}
            </>
          )}
        </div>

        {/* Col 2: Home Team (right-aligned) */}
        <div className="flex min-w-0 items-center justify-end gap-2">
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
          <span className={cn("truncate text-right text-[13.5px]", homeNameClass)}>
            {match.homeTeamName}
          </span>
          <TeamEmblem
            name={match.homeTeamName}
            logoUrl={match.homeTeamLogo}
            size={20}
          />
        </div>

        {/* Col 3: Center Score / vs */}
        <div className="flex items-center justify-center tabular-nums">
          {hasNumericScore ? (
            isLive ? (
              <span className="inline-flex items-center gap-1 rounded border border-live-border bg-live-surface px-2 py-0.5 text-sm font-bold text-live">
                <span>{match.homeScore}</span>
                <span aria-hidden="true">:</span>
                <span>{match.awayScore}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[15px]">
                <span
                  className={
                    isHomeWinner
                      ? "font-bold text-foreground"
                      : isAwayWinner
                        ? "font-normal text-muted-foreground"
                        : "font-semibold text-foreground"
                  }
                >
                  {match.homeScore}
                </span>
                <span aria-hidden="true" className="text-xs text-muted-foreground/60">
                  :
                </span>
                <span
                  className={
                    isAwayWinner
                      ? "font-bold text-foreground"
                      : isHomeWinner
                        ? "font-normal text-muted-foreground"
                        : "font-semibold text-foreground"
                  }
                >
                  {match.awayScore}
                </span>
              </span>
            )
          ) : (
            <span className="text-xs font-medium text-muted-foreground">
              vs
            </span>
          )}
        </div>

        {/* Col 4: Away Team (left-aligned) */}
        <div className="flex min-w-0 items-center justify-start gap-2">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={20}
          />
          <span className={cn("truncate text-[13.5px]", awayNameClass)}>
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

        {/* Col 5: Right Meta */}
        <div className="flex min-w-0 items-center justify-end gap-1.5 text-right">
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
              </span>
            </>
          ) : match.round ? (
            <span
              className="truncate text-[11px] text-muted-foreground"
              title={match.round}
            >
              {match.round}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
