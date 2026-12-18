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
import { SPORT_META } from "@/lib/sports";
import { cn } from "@/lib/utils";
import { useFavorites } from "../hooks/use-favorites";
import {
  getFavoriteTeamFallbackName,
  parseTeamKey,
} from "../utils";

/** Sheet dialog for managing favorited teams. */
export function FavoritesManagerSheet() {
  const {
    favorites,
    teamLabels,
    isHydrated,
    totalCount,
    removeTeam,
    clearAll,
  } = useFavorites();

  const teamsHeadingId = useId();
  const displayCount = isHydrated ? totalCount : 0;
  const savedTeamKeys = isHydrated ? favorites.teamKeys : [];

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium"
          aria-label={`즐겨찾기 관리 (${displayCount}개)`}
        >
          <Star
            className={cn(
              "size-3.5",
              displayCount > 0 ? "text-favorite" : "text-muted-foreground",
            )}
            fill={displayCount > 0 ? "currentColor" : "none"}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">즐겨찾기</span>
          <Badge
            variant="secondary"
            className={cn(
              "border-transparent tabular-nums",
              displayCount === 0 && "text-muted-foreground",
            )}
          >
            {displayCount}
          </Badge>
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-full max-w-md">
        <SheetHeader>
          <SheetTitle className="text-base font-bold text-foreground">
            즐겨찾기
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-muted-foreground">
            관심 팀 경기를 홈에서 빠르게 모아볼 수 있습니다.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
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
              <div className="rounded-lg border border-border bg-surface-subtle/50 px-4 py-5 text-center">
                <Star
                  className="mx-auto size-5 text-muted-foreground/45"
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
                          variant="secondary"
                          className={cn(
                            "shrink-0 px-1.5 py-0 text-[11px] font-semibold",
                            sport === "football" && "text-football",
                            sport === "lol" && "text-lol",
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
              이 기기의 브라우저에만 저장됩니다.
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
