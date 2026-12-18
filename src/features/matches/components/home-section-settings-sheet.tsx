"use client";

import { useId } from "react";
import { ArrowDown, ArrowUp, RotateCcw, SlidersHorizontal } from "lucide-react";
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
import { SPORT_CODES, SPORT_META } from "@/lib/sports";
import { cn } from "@/lib/utils";
import { useHomeSectionPreferences } from "../hooks/use-home-section-preferences";

/** Sheet dialog for configuring visible sports and section order on the home page. */
export function HomeSectionSettingsSheet() {
  const {
    order,
    visibleCount,
    hiddenCount,
    isHydrated,
    isCustomized,
    shouldShowFeatured,
    isSportVisible,
    toggleSportVisibility,
    toggleFeaturedVisibility,
    moveSport,
    resetPreferences,
  } = useHomeSectionPreferences();

  const sectionsHeadingId = useId();
  const featuredHeadingId = useId();
  const helperTextId = useId();
  const displayOrder = isHydrated ? order : SPORT_CODES;
  const displayVisibleCount = isHydrated ? visibleCount : SPORT_CODES.length;
  const displayShouldShowFeatured = isHydrated ? shouldShowFeatured : true;

  const triggerAriaLabel = !isHydrated
    ? "홈 섹션 설정"
    : hiddenCount > 0 && !shouldShowFeatured
      ? `홈 섹션 설정 (${hiddenCount}개 숨김, AI 추천 경기 숨김)`
      : hiddenCount > 0
        ? `홈 섹션 설정 (${hiddenCount}개 숨김)`
        : !shouldShowFeatured
          ? "홈 섹션 설정 (AI 추천 경기 숨김)"
          : "홈 섹션 설정";

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium"
          aria-label={triggerAriaLabel}
        >
          <SlidersHorizontal
            className={cn(
              "size-3.5",
              isHydrated && isCustomized
                ? "text-foreground"
                : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          <span>섹션 설정</span>
          {isHydrated ? (
            hiddenCount > 0 ? (
              <Badge
                variant="secondary"
                className="border-transparent tabular-nums"
              >
                {visibleCount}/{order.length}
              </Badge>
            ) : isCustomized ? (
              <span
                className="size-1.5 rounded-full bg-primary"
                aria-hidden="true"
              />
            ) : null
          ) : null}
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="w-full max-w-md">
        <SheetHeader>
          <SheetTitle className="text-base font-bold text-foreground">
            홈 섹션 설정
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-muted-foreground">
            홈 화면에 표시할 종목과 순서, AI 추천 경기 표시 여부를 설정할 수
            있습니다. 숨긴 종목은 상단 진행 중 영역과 AI 추천 경기에서도
            제외됩니다.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section aria-labelledby={sectionsHeadingId} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id={sectionsHeadingId}
                className="text-sm font-semibold text-foreground"
              >
                종목 표시 및 순서
              </h3>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {displayVisibleCount}/{displayOrder.length} 표시
              </span>
            </div>

            <ol className="space-y-2">
              {displayOrder.map((sport, index) => {
                const sportMeta = SPORT_META[sport];
                const isVisible = isHydrated ? isSportVisible(sport) : true;
                const isFirst = index === 0;
                const isLast = index === displayOrder.length - 1;
                const isLastVisible = isVisible && displayVisibleCount <= 1;

                return (
                  <li
                    key={sport}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                      isVisible
                        ? "border-border bg-surface"
                        : "border-border-subtle bg-surface-subtle/60",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">
                        {index + 1}
                      </span>
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          sport === "football" ? "bg-football" : "bg-lol",
                          !isVisible && "opacity-40",
                        )}
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          "truncate text-sm font-medium",
                          isVisible
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {sportMeta.label}
                      </span>
                      {!isVisible ? (
                        <Badge
                          variant="secondary"
                          size="xs"
                          className="text-muted-foreground"
                        >
                          숨김
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        disabled={!isHydrated || isFirst}
                        aria-label={`${sportMeta.label} 위로 이동`}
                        onClick={() => moveSport(sport, "up")}
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-foreground"
                        disabled={!isHydrated || isLast}
                        aria-label={`${sportMeta.label} 아래로 이동`}
                        onClick={() => moveSport(sport, "down")}
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <span
                        className="mx-1 h-4 w-px bg-border"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isVisible}
                        aria-label={`${sportMeta.label} 섹션 표시`}
                        aria-describedby={
                          isLastVisible ? helperTextId : undefined
                        }
                        disabled={!isHydrated || isLastVisible}
                        title={
                          isLastVisible
                            ? "최소 1개 종목은 표시되어야 합니다"
                            : undefined
                        }
                        onClick={() => toggleSportVisibility(sport)}
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
                          isVisible
                            ? "border-transparent bg-primary"
                            : "border-transparent bg-muted-foreground/70",
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none block size-3.5 rounded-full bg-surface shadow-xs transition-transform motion-reduce:transition-none",
                            isVisible ? "translate-x-4.5" : "translate-x-0.5",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>

            <p
              id={helperTextId}
              className="text-xs leading-relaxed text-muted-foreground"
            >
              최소 1개 종목은 항상 표시됩니다. 숨긴 종목의 즐겨찾기한 팀 경기는
              그대로 유지됩니다.
            </p>
          </section>

          <section aria-labelledby={featuredHeadingId} className="space-y-3">
            <h3
              id={featuredHeadingId}
              className="text-sm font-semibold text-foreground"
            >
              AI 추천 경기
            </h3>

            <div
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                displayShouldShowFeatured
                  ? "border-border bg-surface"
                  : "border-border-subtle bg-surface-subtle/60",
              )}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-medium",
                      displayShouldShowFeatured
                        ? "text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    AI 추천 경기 표시
                  </span>
                  {!displayShouldShowFeatured ? (
                    <Badge
                      variant="secondary"
                      size="xs"
                      className="text-muted-foreground"
                    >
                      숨김
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs leading-snug text-muted-foreground">
                  진행 중 영역 아래에 이번 주 주목 경기를 카드로 표시합니다.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={displayShouldShowFeatured}
                aria-label="AI 추천 경기 표시"
                disabled={!isHydrated}
                onClick={toggleFeaturedVisibility}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
                  displayShouldShowFeatured
                    ? "border-transparent bg-primary"
                    : "border-transparent bg-muted-foreground/70",
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none block size-3.5 rounded-full bg-surface shadow-xs transition-transform motion-reduce:transition-none",
                    displayShouldShowFeatured
                      ? "translate-x-4.5"
                      : "translate-x-0.5",
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>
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
              disabled={!isHydrated || !isCustomized}
              onClick={resetPreferences}
              className="shrink-0 gap-1.5 border-border bg-surface text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>기본값 복원</span>
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
