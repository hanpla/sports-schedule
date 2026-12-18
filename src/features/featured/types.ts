import type { LeagueCode, Sport } from "@/lib/db/schema";

export type FeaturedCandidateMatch = {
  id: string;
  sport: Sport;
  leagueCode: LeagueCode;
  leagueName: string;
  round: string | null;
  homeTeamName: string;
  awayTeamName: string;
  status: "SCHEDULED" | "LIVE";
  startTimeIso: string;
  matchDateKst: string;
};

export type FeaturedSelection = {
  matchId: string;
  rank: 1 | 2;
  reason: string;
};

export type SportFeaturedReport = {
  sport: Sport;
  ok: boolean;
  candidateCount: number;
  selectedCount: number;
  clearedCount: number;
  isAiCalled: boolean;
  isSkipped?: boolean;
  error?: string;
};

export type FeaturedCurationRunResult = {
  ok: boolean;
  job: "sync-featured";
  durationMs: number;
  reports: SportFeaturedReport[];
  revalidatedTags: string[];
};
