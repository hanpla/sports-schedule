export type FootballStandingLeagueCode = "epl" | "laliga" | "bundesliga" | "ucl";

export type StandingZoneType =
  | "ucl"
  | "europa"
  | "conference"
  | "playoff"
  | "relegation";

export type StandingZoneRule = {
  type: StandingZoneType;
  label: string;
  minPosition: number;
  maxPosition: number;
};

export type StandingRowItem = {
  id: string;
  leagueCode: FootballStandingLeagueCode;
  season: string;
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
  updatedAtIso: string;
};

export type LeagueStandingsGroup = {
  leagueCode: FootballStandingLeagueCode;
  leagueName: string;
  leagueLogoUrl: string | null;
  season: string;
  seasonLabel: string;
  currentMatchday: number | null;
  stage: string;
  updatedAtIso: string | null;
  rows: StandingRowItem[];
};

export type FootballStandingsByLeague = Partial<
  Record<FootballStandingLeagueCode, LeagueStandingsGroup>
>;
