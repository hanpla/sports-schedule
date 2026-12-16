import type { MatchStatus } from "@/lib/db/schema";

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  SCHEDULED: "예정",
  LIVE: "진행 중",
  FINISHED: "종료",
  POSTPONED: "연기",
  CANCELED: "취소",
};
