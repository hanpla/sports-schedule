import type {
  LeagueCode,
  MatchStatus,
  Provider,
  Sport,
} from "@/lib/db/schema";

export const SPORT_CODES = [
  "football",
  "lol",
] as const satisfies readonly Sport[];

export const LEAGUE_CODES = [
  "epl",
  "laliga",
  "bundesliga",
  "ucl",
  "lck",
  "fst",
  "msi",
  "ewc",
  "worlds",
] as const satisfies readonly LeagueCode[];

export type SportMeta = {
  code: Sport;
  label: string;
  shortLabel: string;
};

export type LeagueMeta = {
  code: LeagueCode;
  sport: Sport;
  name: string;
  shortName: string;
  provider: Provider;
  externalLeagueId: string;
  priority: number;
  hasExternalLogo: boolean;
};

export const SPORT_META: Record<Sport, SportMeta> = {
  football: {
    code: "football",
    label: "해외축구",
    shortLabel: "축구",
  },
  lol: {
    code: "lol",
    label: "리그 오브 레전드",
    shortLabel: "LoL",
  },
};

export const LEAGUE_BY_CODE: Record<LeagueCode, LeagueMeta> = {
  ucl: {
    code: "ucl",
    sport: "football",
    name: "UCL",
    shortName: "UCL",
    provider: "football-data",
    externalLeagueId: "CL",
    priority: 5,
    hasExternalLogo: true,
  },
  epl: {
    code: "epl",
    sport: "football",
    name: "EPL",
    shortName: "EPL",
    provider: "football-data",
    externalLeagueId: "PL",
    priority: 10,
    hasExternalLogo: true,
  },
  laliga: {
    code: "laliga",
    sport: "football",
    name: "라리가",
    shortName: "라리가",
    provider: "football-data",
    externalLeagueId: "PD",
    priority: 20,
    hasExternalLogo: true,
  },
  bundesliga: {
    code: "bundesliga",
    sport: "football",
    name: "분데스리가",
    shortName: "분데스리가",
    provider: "football-data",
    externalLeagueId: "BL1",
    priority: 30,
    hasExternalLogo: true,
  },
  worlds: {
    code: "worlds",
    sport: "lol",
    name: "롤드컵",
    shortName: "롤드컵",
    provider: "pandascore",
    externalLeagueId: "297",
    priority: 1,
    hasExternalLogo: true,
  },
  msi: {
    code: "msi",
    sport: "lol",
    name: "MSI",
    shortName: "MSI",
    provider: "pandascore",
    externalLeagueId: "300",
    priority: 12,
    hasExternalLogo: true,
  },
  fst: {
    code: "fst",
    sport: "lol",
    name: "퍼스트 스탠드",
    shortName: "FST",
    provider: "pandascore",
    externalLeagueId: "5369",
    priority: 13,
    hasExternalLogo: true,
  },
  lck: {
    code: "lck",
    sport: "lol",
    name: "LCK",
    shortName: "LCK",
    provider: "pandascore",
    externalLeagueId: "293",
    priority: 15,
    hasExternalLogo: true,
  },
  ewc: {
    code: "ewc",
    sport: "lol",
    name: "EWC",
    shortName: "EWC",
    provider: "pandascore",
    externalLeagueId: "5262",
    priority: 25,
    hasExternalLogo: false,
  },
};

export const LEAGUES: readonly LeagueMeta[] = [
  LEAGUE_BY_CODE.ucl,
  LEAGUE_BY_CODE.epl,
  LEAGUE_BY_CODE.laliga,
  LEAGUE_BY_CODE.bundesliga,
  LEAGUE_BY_CODE.worlds,
  LEAGUE_BY_CODE.msi,
  LEAGUE_BY_CODE.fst,
  LEAGUE_BY_CODE.lck,
  LEAGUE_BY_CODE.ewc,
];

export const LEAGUES_BY_SPORT: Record<Sport, readonly LeagueMeta[]> = {
  football: [
    LEAGUE_BY_CODE.ucl,
    LEAGUE_BY_CODE.epl,
    LEAGUE_BY_CODE.laliga,
    LEAGUE_BY_CODE.bundesliga,
  ],
  lol: [
    LEAGUE_BY_CODE.worlds,
    LEAGUE_BY_CODE.msi,
    LEAGUE_BY_CODE.fst,
    LEAGUE_BY_CODE.lck,
    LEAGUE_BY_CODE.ewc,
  ],
};

export const FOOTBALL_COMPETITION_CODE_MAP: Record<string, LeagueCode> = {
  PL: "epl",
  PD: "laliga",
  BL1: "bundesliga",
  CL: "ucl",
};

export const PANDASCORE_LEAGUE_ID_MAP: Record<string, LeagueCode> = {
  "293": "lck",
  "5369": "fst",
  "300": "msi",
  "5262": "ewc",
  "297": "worlds",
};

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  SCHEDULED: "예정",
  LIVE: "진행 중",
  FINISHED: "종료",
  POSTPONED: "연기",
  CANCELED: "취소",
};
