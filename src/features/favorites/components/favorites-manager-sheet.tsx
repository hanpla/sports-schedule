"use client";

import { useId } from "react";
import { Star, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  LEAGUES,
  LEAGUES_BY_SPORT,
  SPORT_CODES,
  SPORT_META,
} from "@/features/matches/constants";
import { cn } from "@/lib/utils";
import { useFavorites } from "../hooks/use-favorites";
import {
  getFavoriteTeamFallbackName,
  parseTeamKey,
} from "../utils";

export type FavoritesManagerSheetProps = {
  triggerVariant?: "sidebar" | "mobile";
};

/** Sheet dialog for managing favorited leagues and teams stored in localStorage. */
export function FavoritesManagerSheet({
  triggerVariant = "sidebar",
}: FavoritesManagerSheetProps) {
  const {
    favorites,
    teamLabels,
    isHydrated,
    totalCount,
    isLeagueFavorite,
    toggleLeague,
    removeTeam,
    clearAll,
  } = useFavorites();

  const leaguesHeadingId = useId();
  const teamsHeadingId = useId();
  const displayCount = isHydrated ? totalCount : 0;
  const leagueCount = isHydrated ? favorites.leagueCodes.length : 0;
  const savedTeamKeys = isHydrated ? favorites.teamKeys : [];

  return (
    <Sheet>
      <SheetTrigger asChild>
        {triggerVariant === "mobile" ? (
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 border-border bg-surface px-2.5 text-xs font-medium text-foreground"
            aria-label={`내 즐겨찾기 관리 (${displayCount}개)`}
          >
            <Star
              className={cn(
                "size-3.5",
                displayCount > 0 ? "text-favorite" : "text-slate-400",
              )}
              fill={displayCount > 0 ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>즐겨찾기</span>
            <Badge
              variant="secondary"
              className={cn(
                "min-w-[1.375rem] justify-center px-1.5 py-0 text-[11px] tabular-nums",
                displayCount > 0
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-border bg-surface-subtle text-muted-foreground",
              )}
            >
              {displayCount}
            </Badge>
          </Button>
        ) : (
          <Button
            variant="outline"
            className="h-10 w-full justify-between border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-surface-subtle"
            aria-label={`내 즐겨찾기 관리 (${displayCount}개)`}
          >
            <span className="flex items-center gap-2">
              <Star
                className={cn(
                  "size-4",
                  displayCount > 0 ? "text-favorite" : "text-slate-400",
                )}
                fill={displayCount > 0 ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span>내 즐겨찾기 관리</span>
            </span>
            <Badge
              variant="secondary"
              className={cn(
                "min-w-[1.5rem] justify-center px-1.5 py-0.5 text-xs tabular-nums",
                displayCount > 0
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-border bg-surface-subtle text-muted-foreground",
              )}
            >
              {displayCount}
            </Badge>
          </Button>
        )}
      </SheetTrigger>

      <SheetContent side="right" className="w-full max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <Star
              className="size-4 text-favorite"
              fill="currentColor"
              aria-hidden="true"
            />
            <span>내 즐겨찾기 관리</span>
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-muted-foreground">
            즐겨찾기한 리그와 팀의 경기를 홈 화면과 일정 목록에서 빠르게 모아볼 수
            있습니다.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section aria-labelledby={leaguesHeadingId} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id={leaguesHeadingId}
                className="text-sm font-semibold text-foreground"
              >
                리그 즐겨찾기
              </h3>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {leagueCount}/{LEAGUES.length}
              </span>
            </div>

            <div className="space-y-4">
              {SPORT_CODES.map((sport) => {
                const sportMeta = SPORT_META[sport];
                const leagues = LEAGUES_BY_SPORT[sport];

                return (
                  <div key={sport} className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          sport === "football" ? "bg-football" : "bg-lol",
                        )}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-muted-foreground">
                        {sportMeta.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {leagues.map((league) => {
                        const isSelected =
                          isHydrated && isLeagueFavorite(league.code);

                        return (
                          <button
                            key={league.code}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => toggleLeague(league.code)}
                            className={cn(
                              "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                              isSelected
                                ? "border-amber-300 bg-amber-50/70 font-semibold text-foreground"
                                : "border-border bg-surface font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
                            )}
                          >
                            <span className="truncate">{league.name}</span>
                            <Star
                              className={cn(
                                "size-3.5 shrink-0",
                                isSelected ? "text-favorite" : "text-slate-300",
                              )}
                              fill={isSelected ? "currentColor" : "none"}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-labelledby={teamsHeadingId} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id={teamsHeadingId}
                className="text-sm font-semibold text-foreground"
              >
                즐겨찾기한 팀
              </h3>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {savedTeamKeys.length}
              </span>
            </div>

            {savedTeamKeys.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-surface-subtle/60 px-4 py-5 text-center">
                <Star
                  className="mx-auto size-5 text-slate-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  아직 즐겨찾기한 팀이 없습니다.
                  <br />
                  경기 카드의 팀 이름 옆 별표 아이콘을 누르면 추가됩니다.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {savedTeamKeys.map((teamKey) => {
                  const parsed = parseTeamKey(teamKey);
                  const sport = parsed?.sport;
                  const sportLabel = sport
                    ? SPORT_META[sport].shortLabel
                    : "팀";
                  const displayName =
                    teamLabels[teamKey] ??
                    (parsed
                      ? getFavoriteTeamFallbackName(
                          parsed.sport,
                          parsed.externalTeamId,
                        )
                      : teamKey);

                  return (
                    <li
                      key={teamKey}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            "shrink-0 px-1.5 py-0 text-[11px] font-semibold",
                            sport === "football" &&
                              "border-emerald-200 bg-emerald-50/70 text-football",
                            sport === "lol" &&
                              "border-blue-200 bg-blue-50/70 text-lol",
                          )}
                        >
                          {sportLabel}
                        </Badge>
                        <span className="truncate text-sm font-medium text-foreground">
                          {displayName}
                        </span>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label={`${displayName} 즐겨찾기 삭제`}
                        onClick={() => removeTeam(teamKey)}
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <SheetFooter className="bg-surface-subtle/50">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] leading-snug text-muted-foreground">
              즐겨찾기 정보는 현재 브라우저(localStorage)에만 저장됩니다.
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={!isHydrated || displayCount === 0}
              onClick={clearAll}
              className="shrink-0 gap-1.5 border-border bg-surface text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>전체 초기화</span>
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
