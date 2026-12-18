import type { LeagueCode, MatchStatus, Sport } from "@/lib/db/schema";

export type MatchCardItem = {
  id: string;
  sport: Sport;
  leagueCode: LeagueCode;
  leagueName: string;
  leagueLogoUrl: string | null;
  season: string;
  round: string | null;
  homeTeamId: string;
  homeTeamName: string;
  homeTeamLogo: string | null;
  awayTeamId: string;
  awayTeamName: string;
  awayTeamLogo: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  statusDetail: string | null;
  startTimeIso: string;
  matchDateKst: string;
  matchMonthKst: string;
  updatedAtIso: string;
};

export type LiveMatchPatch = {
  id: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  statusDetail: string | null;
  updatedAtIso: string;
};

export type LiveMatchesResponse = {
  matches: LiveMatchPatch[];
  checkedAtIso: string;
};

export type FootballCalendarDaySummary = {
  date: string;
  count: number;
  hasLive: boolean;
};

export type NearestMatchHint = {
  direction: "next" | "latest";
  matchDateKst: string;
  matchMonthKst: string;
};

export type LeagueFilterValue = "all" | LeagueCode;

export type HomeSectionDirection = "up" | "down";

export type FeaturedMatchItem = MatchCardItem & {
  featuredRank: number;
  featuredReason: string;
  featuredUpdatedAtIso: string | null;
};

export type HomeSectionPreferences = {
  version: 1;
  order: Sport[];
  hiddenSports: Sport[];
  shouldShowFeatured: boolean;
};
