import { cn } from "@/lib/utils";
import {
  STANDING_ZONE_BAR_CLASS,
  STANDING_ZONE_RULES_BY_LEAGUE,
} from "../constants";
import type { FootballStandingLeagueCode, StandingZoneRule } from "../types";

export type StandingsLegendProps = {
  leagueCode: FootballStandingLeagueCode;
};

const formatZoneRankRange = (rule: StandingZoneRule): string =>
  rule.minPosition === rule.maxPosition
    ? `${rule.minPosition}위`
    : `${rule.minPosition}–${rule.maxPosition}위`;

/** Compact qualification and relegation zone legend strip displayed beneath the standings table. */
export function StandingsLegend({ leagueCode }: StandingsLegendProps) {
  const rules = STANDING_ZONE_RULES_BY_LEAGUE[leagueCode];

  return (
    <ul
      aria-label="순위권 안내"
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-muted-foreground"
    >
      {rules.map((rule) => (
        <li key={`${rule.type}-${rule.minPosition}`} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "h-3 w-[3px] shrink-0 rounded-[1px]",
              STANDING_ZONE_BAR_CLASS[rule.type],
            )}
          />
          <span className="font-mono font-medium tabular-nums text-foreground">
            {formatZoneRankRange(rule)}
          </span>
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}
