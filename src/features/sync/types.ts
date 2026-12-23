import type {
  LeagueCode,
  MatchStatus,
  Provider,
  Sport,
} from "@/lib/db/schema";

export type NormalizedMatchInput = {
  provider: Provider;
  sport: Sport;
  externalId: string;
  leagueCode: LeagueCode;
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
  startTime: Date;
  matchDateKst: string;
  matchMonthKst: string;
};

export type LeagueLogoUpdate = {
  code: LeagueCode;
  logoUrl: string;
};

export type AdapterFetchResult = {
  matches: NormalizedMatchInput[];
  leagueLogos: LeagueLogoUpdate[];
};

export type ChangedMatchTarget = {
  sport: Sport;
  leagueCode: LeagueCode;
  status: MatchStatus;
  matchDateKst: string;
  matchMonthKst: string;
  isFeatured: boolean;
};

export type NormalizedStandingInput = {
  leagueCode: LeagueCode;
  season: string;
  seasonStartDate: string | null;
  seasonEndDate: string | null;
  currentMatchday: number | null;
  stage: string;
  position: number;
  teamId: string;
  teamName: string;
  teamLogo: string | null;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
};

export type StandingsFetchResult = {
  standings: NormalizedStandingInput[];
  leagueLogos: LeagueLogoUpdate[];
};

export type StandingsSyncReport = {
  leagueCode: LeagueCode;
  ok: boolean;
  fetchedCount: number;
  upsertedCount: number;
  error?: string;
};

export type StandingsSyncRunResult = {
  ok: boolean;
  job: "sync-standings";
  durationMs: number;
  reports: StandingsSyncReport[];
  revalidatedTags: string[];
};

export type SportSyncReport = {
  sport: Sport;
  ok: boolean;
  fetchedCount: number;
  upsertedCount: number;
  changedCount: number;
  error?: string;
  isSkipped?: boolean;
};

export type SyncJobName = "sync-season" | "sync-schedule" | "sync-live";

export type SyncRunResult = {
  ok: boolean;
  job: SyncJobName;
  durationMs: number;
  reports: SportSyncReport[];
  revalidatedTags: string[];
  standingsSync?: StandingsSyncRunResult | null;
};
