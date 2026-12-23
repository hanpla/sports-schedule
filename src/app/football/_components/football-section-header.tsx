"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  buildFootballStandingsHref,
  isFootballStandingLeagueCode,
} from "@/features/standings/utils";
import { cn } from "@/lib/utils";

export type FootballSectionTab = "schedule" | "standings";

export type FootballSectionHeaderProps = {
  activeTab: FootballSectionTab;
};

/** Shared editorial masthead and schedule/standings view switcher for football routes. */
export function FootballSectionHeader({
  activeTab,
}: FootballSectionHeaderProps) {
  const searchParams = useSearchParams();
  const rawLeague = searchParams.get("league");
  const carriedLeague =
    rawLeague && isFootballStandingLeagueCode(rawLeague) ? rawLeague : null;

  const scheduleHref = carriedLeague
    ? `/football?league=${carriedLeague}`
    : "/football";
  const standingsHref = carriedLeague
    ? buildFootballStandingsHref(carriedLeague)
    : "/football/standings";

  const tabs: ReadonlyArray<{
    id: FootballSectionTab;
    label: string;
    href: string;
  }> = [
    { id: "schedule", label: "일정", href: scheduleHref },
    { id: "standings", label: "순위표", href: standingsHref },
  ];

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5 border-b-2 border-border-strong pb-3.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className="h-5 w-[3px] shrink-0 self-center bg-football"
          aria-hidden="true"
        />
        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          해외축구
        </h1>
        <span className="font-mono text-xs font-medium text-muted-foreground">
          EPL · 라리가 · 분데스리가 · UCL
        </span>
      </div>

      <nav
        aria-label="해외축구 보기 전환"
        className="inline-flex shrink-0 items-center rounded-sm border border-border bg-surface-subtle p-0.5"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch={true}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex items-center justify-center rounded-[2px] px-3 py-1 text-xs whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                isActive
                  ? "bg-primary font-semibold text-primary-foreground shadow-2xs forced-colors:border forced-colors:border-[Highlight]"
                  : "font-medium text-muted-foreground hover:bg-surface/70 hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
