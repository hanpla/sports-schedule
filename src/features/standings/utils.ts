import { formatKstUpdatedTime, getKstDateString } from "@/lib/date";
import {
  DEFAULT_FOOTBALL_STANDING_LEAGUE,
  FOOTBALL_STANDING_LEAGUE_ORDER,
  STANDING_ZONE_RULES_BY_LEAGUE,
} from "./constants";
import type { FootballStandingLeagueCode, StandingZoneRule } from "./types";

const FOUR_DIGIT_YEAR_REGEX = /^\d{4}$/;

export const isFootballStandingLeagueCode = (
  value: string,
): value is FootballStandingLeagueCode =>
  FOOTBALL_STANDING_LEAGUE_ORDER.some((code) => code === value);

export const parseFootballStandingLeague = (
  value: string | undefined | null,
): FootballStandingLeagueCode => {
  if (!value) {
    return DEFAULT_FOOTBALL_STANDING_LEAGUE;
  }

  return isFootballStandingLeagueCode(value)
    ? value
    : DEFAULT_FOOTBALL_STANDING_LEAGUE;
};

export const buildFootballStandingsHref = (
  league: FootballStandingLeagueCode,
): string =>
  league === DEFAULT_FOOTBALL_STANDING_LEAGUE
    ? "/football/standings"
    : `/football/standings?league=${league}`;

export const formatSeasonLabel = (
  season: string,
  seasonStartDate: string | null,
  seasonEndDate: string | null,
): string => {
  const startYear = seasonStartDate?.slice(0, 4) ?? "";
  const endYear = seasonEndDate?.slice(0, 4) ?? "";

  if (
    FOUR_DIGIT_YEAR_REGEX.test(startYear) &&
    FOUR_DIGIT_YEAR_REGEX.test(endYear) &&
    startYear !== endYear
  ) {
    return `${startYear}-${endYear.slice(2)} 시즌`;
  }

  return `${season} 시즌`;
};

export const formatGoalDifference = (diff: number): string => {
  if (diff > 0) {
    return `+${diff}`;
  }
  return String(diff);
};

export const getStandingZoneForPosition = (
  leagueCode: FootballStandingLeagueCode,
  position: number,
): StandingZoneRule | null => {
  const rules = STANDING_ZONE_RULES_BY_LEAGUE[leagueCode];
  return (
    rules.find(
      (rule) => position >= rule.minPosition && position <= rule.maxPosition,
    ) ?? null
  );
};

export const formatStandingsUpdatedKst = (updatedAtIso: string): string => {
  const dateKst = getKstDateString(new Date(updatedAtIso));
  const monthDay = `${dateKst.slice(5, 7)}.${dateKst.slice(8, 10)}`;
  return `${monthDay} ${formatKstUpdatedTime(updatedAtIso)}`;
};
