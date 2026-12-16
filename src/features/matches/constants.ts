import type { LeagueCode, MatchStatus } from "@/lib/db/schema";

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
