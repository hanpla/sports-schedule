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
          className="h-8 gap-1.5 rounded-sm px-2.5 text-xs font-semibold"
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
                className="border-transparent font-mono tabular-nums"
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
          <SheetTitle>홈 섹션 설정</SheetTitle>
          <SheetDescription>
            홈 화면에 표시할 종목과 순서, AI 추천 경기 표시 여부를 설정할 수
            있습니다. 숨긴 종목은 상단 진행 중 영역과 AI 추천 경기에서도
            제외됩니다.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section aria-labelledby={sectionsHeadingId} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id={sectionsHeadingId}
                className="text-xs font-bold tracking-tight text-foreground"
              >
                종목 표시 및 순서
              </h3>
              <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                {displayVisibleCount}/{displayOrder.length} 표시
              </span>
            </div>

            <ol className="divide-y divide-border-subtle border-y border-border">
              {displayOrder.map((sport, index) => {
                const sportMeta = SPORT_META[sport];
                const isVisible = isHydrated ? isSportVisible(sport) : true;
                const isFirst = index === 0;
                const isLast = index === displayOrder.length - 1;
                const isLastVisible = isVisible && displayVisibleCount <= 1;

                return (
                  <li
                    key={sport}
                    className="flex items-center justify-between gap-3 py-3 transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-4 shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                        {index + 1}
                      </span>
                      <span
                        className={cn(
                          "h-3.5 w-[3px] shrink-0",
                          sport === "football" ? "bg-football" : "bg-lol",
                          !isVisible && "opacity-45",
                        )}
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          "truncate text-sm font-medium text-foreground",
                          !isVisible && "opacity-75",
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
                        className="size-7 rounded-sm text-muted-foreground hover:text-foreground"
                        disabled={!isHydrated || isFirst}
                        aria-label={`${sportMeta.label} 위로 이동`}
                        onClick={() => moveSport(sport, "up")}
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-sm text-muted-foreground hover:text-foreground"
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
                      <SettingsSwitch
                        checked={isVisible}
                        disabled={!isHydrated || isLastVisible}
                        ariaLabel={`${sportMeta.label} 섹션 표시`}
                        ariaDescribedBy={
                          isLastVisible ? helperTextId : undefined
                        }
                        title={
                          isLastVisible
                            ? "최소 1개 종목은 표시되어야 합니다"
                            : undefined
                        }
                        onToggle={() => toggleSportVisibility(sport)}
                      />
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
              className="text-xs font-bold tracking-tight text-foreground"
            >
              AI 추천 경기
            </h3>

            <div className="flex items-center justify-between gap-3 border-y border-border py-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-medium text-foreground",
                      !displayShouldShowFeatured && "opacity-75",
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

              <SettingsSwitch
                checked={displayShouldShowFeatured}
                disabled={!isHydrated}
                ariaLabel="AI 추천 경기 표시"
                onToggle={toggleFeaturedVisibility}
              />
            </div>
          </section>
        </div>

        <SheetFooter>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] leading-snug text-muted-foreground">
              이 기기의 브라우저에만 저장됩니다.
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={!isHydrated || !isCustomized}
              onClick={resetPreferences}
              className="shrink-0 gap-1.5 rounded-sm border-border bg-surface text-xs font-medium text-muted-foreground hover:text-foreground"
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

type SettingsSwitchProps = {
  checked: boolean;
  disabled: boolean;
  ariaLabel: string;
  ariaDescribedBy?: string;
  title?: string;
  onToggle: () => void;
};

function SettingsSwitch({
  checked,
  disabled,
  ariaLabel,
  ariaDescribedBy,
  title,
  onToggle,
}: SettingsSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
      title={title}
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45 forced-colors:border-[ButtonText]",
        checked
          ? "border-primary bg-primary"
          : "border-foreground/50 bg-surface-muted",
      )}
    >
      <span
        className={cn(
          "pointer-events-none block size-3.5 rounded-full transition-transform motion-reduce:transition-none",
          checked
            ? "translate-x-4.5 bg-surface"
            : "translate-x-0.5 bg-muted-foreground",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
