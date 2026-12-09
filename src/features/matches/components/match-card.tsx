"use client";

import { Badge } from "@/components/ui/badge";
import { FavoriteToggleButton } from "@/features/favorites/components/favorite-toggle-button";
import { getKstTimeString, getKstWeekdayLabel } from "@/lib/date";
import type { MatchStatus } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { MATCH_STATUS_LABELS } from "../constants";
import type { MatchCardItem } from "../types";
import { LeagueEmblem } from "./league-emblem";
import { TeamEmblem } from "./team-emblem";

export type MatchCardProps = {
  match: MatchCardItem;
  shouldShowDate?: boolean;
};

const formatCompactKstDate = (matchDateKst: string): string => {
  const monthDay = `${matchDateKst.slice(5, 7)}/${matchDateKst.slice(8, 10)}`;
  const weekday = getKstWeekdayLabel(matchDateKst);
  return `${monthDay} (${weekday})`;
};

const getStatusBadgeProps = (
  status: MatchStatus,
): {
  variant: "live" | "outline" | "secondary";
  className?: string;
} => {
  switch (status) {
    case "LIVE":
      return { variant: "live" };
    case "SCHEDULED":
      return {
        variant: "outline",
        className: "border-border bg-surface text-slate-700",
      };
    case "FINISHED":
      return {
        variant: "secondary",
        className: "border-border bg-surface-subtle text-muted-foreground",
      };
    case "POSTPONED":
      return {
        variant: "outline",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "CANCELED":
      return {
        variant: "secondary",
        className:
          "border-border bg-surface-muted text-muted-foreground line-through",
      };
  }
};

/** Self-contained scoreboard match card (no click navigation per PRD FR-04). */
export function MatchCard({ match, shouldShowDate = false }: MatchCardProps) {
  const isLive = match.status === "LIVE";
  const isFinished = match.status === "FINISHED";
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
  const statusBadgeProps = getStatusBadgeProps(match.status);

  return (
    <article
      className={cn(
        "rounded-lg border border-border bg-surface px-3.5 py-3 transition-colors sm:px-4",
        isLive && "border-l-2 border-l-live",
      )}
    >
      {/* Top metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <LeagueEmblem
            leagueCode={match.leagueCode}
            leagueName={match.leagueName}
            logoUrl={match.leagueLogoUrl}
            size={18}
          />
          <span className="text-xs font-semibold text-foreground">
            {match.leagueName}
          </span>
          <FavoriteToggleButton
            kind="league"
            leagueCode={match.leagueCode}
            label={match.leagueName}
            size="sm"
          />
          {match.round ? (
            <span className="truncate rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {match.round}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {match.statusDetail ? (
            <span className="text-xs font-medium text-muted-foreground">
              {match.statusDetail}
            </span>
          ) : null}
          {isLive ? (
            <Badge variant="live" className="gap-1.5">
              <span
                className="size-1.5 animate-pulse rounded-full bg-live motion-reduce:animate-none"
                aria-hidden="true"
              />
              LIVE
            </Badge>
          ) : (
            <Badge
              variant={statusBadgeProps.variant}
              className={statusBadgeProps.className}
            >
              {MATCH_STATUS_LABELS[match.status]}
            </Badge>
          )}
        </div>
      </div>

      {/* Scoreboard body: stacked 2-row teams on mobile, centered horizontal scoreboard on sm+ */}
      <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[96px_1fr_76px_1fr]">
        {/* Time / optional date */}
        <div className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground sm:col-span-1 sm:col-start-1 sm:row-start-1 sm:flex-col sm:items-start sm:gap-0.5">
          <time
            dateTime={match.startTimeIso}
            className="tabular-nums text-sm font-semibold text-foreground"
          >
            {kickoffTime}
          </time>
          {compactDate ? (
            <span className="tabular-nums text-[11px] text-muted-foreground">
              {compactDate}
            </span>
          ) : null}
        </div>

        {/* Team A (Home in football, neutral Team A in LoL) */}
        <div className="col-start-1 row-start-2 flex min-w-0 items-center gap-2 sm:col-start-2 sm:row-start-1 sm:flex-row-reverse sm:text-right">
          <TeamEmblem
            name={match.homeTeamName}
            logoUrl={match.homeTeamLogo}
            size={24}
          />
          <span
            className={cn(
              "truncate text-sm",
              isHomeWinner
                ? "font-bold text-foreground"
                : isFinished && isAwayWinner
                  ? "font-medium text-muted-foreground"
                  : "font-semibold text-foreground",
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
            />
          ) : null}
        </div>

        {/* Score or vs */}
        <div className="col-start-2 row-start-2 row-span-2 flex flex-col items-end justify-center gap-2 sm:col-start-3 sm:row-start-1 sm:row-span-1 sm:flex-row sm:items-center sm:justify-center sm:gap-1.5">
          {hasNumericScore ? (
            <>
              <span
                className={cn(
                  "tabular-nums text-base leading-6 sm:text-lg",
                  isLive
                    ? "font-bold text-foreground"
                    : isHomeWinner
                      ? "font-bold text-foreground"
                      : isAwayWinner
                        ? "font-medium text-muted-foreground"
                        : "font-semibold text-foreground",
                )}
              >
                {match.homeScore}
              </span>
              <span
                aria-hidden="true"
                className="hidden text-sm font-medium text-muted-foreground sm:inline"
              >
                :
              </span>
              <span
                className={cn(
                  "tabular-nums text-base leading-6 sm:text-lg",
                  isLive
                    ? "font-bold text-foreground"
                    : isAwayWinner
                      ? "font-bold text-foreground"
                      : isHomeWinner
                        ? "font-medium text-muted-foreground"
                        : "font-semibold text-foreground",
                )}
              >
                {match.awayScore}
              </span>
            </>
          ) : (
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              vs
            </span>
          )}
        </div>

        {/* Team B (Away in football, neutral Team B in LoL) */}
        <div className="col-start-1 row-start-3 flex min-w-0 items-center gap-2 sm:col-start-4 sm:row-start-1">
          <TeamEmblem
            name={match.awayTeamName}
            logoUrl={match.awayTeamLogo}
            size={24}
          />
          <span
            className={cn(
              "truncate text-sm",
              isAwayWinner
                ? "font-bold text-foreground"
                : isFinished && isHomeWinner
                  ? "font-medium text-muted-foreground"
                  : "font-semibold text-foreground",
            )}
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
    </article>
  );
}
