import { getKstTimeString } from "@/lib/date";
import type { Sport } from "@/lib/db/schema";

import type { FeaturedCandidateMatch } from "./types";

export const MAX_FEATURED_PER_SPORT = 2;
export const VERTEX_AI_TIMEOUT_MS = 25_000;

const SPORT_LABELS: Record<Sport, string> = {
  football: "해외축구",
  lol: "리그 오브 레전드(LoL)",
};

const SPORT_CRITERIA: Record<Sport, string> = {
  football: [
    "- 코리안리거 소속 팀 경기 및 코리안리거 맞대결, 복귀전·선발 출전 이슈",
    "- UCL 녹아웃/토너먼트 및 주요 컵 대회 빅매치",
    "- 리그 우승·챔피언스리그 진출권·강등권 분수령 매치",
    "- 전통 라이벌/더비 매치(북런던 더비, 엘 클라시코, 데어 클라시커 등)",
    "- 최근 화제 경기(감독 교체, 연승·연패 탈출 등)",
  ].join("\n"),
  lol: [
    "- 국제전(롤드컵, MSI, FST, EWC) 주요 대진 및 LCK 팀 출전 경기",
    "- LCK 플레이오프·결승·상위권 맞대결 및 국내 인기 라이벌전(통신사 더비, 젠티전 등)",
    "- 최근 로스터 변동·연승 기록·리매치 등 화제성이 높은 경기",
  ].join("\n"),
};

const SPORT_REASON_EXAMPLES: Record<Sport, string> = {
  football: '"레알 마드리드 vs 맨시티, 토너먼트 진출이 걸린 단두대 매치!"',
  lol: '"T1 vs 젠지, 결승 직행 티켓을 건 자존심 대결!"',
};

export const buildFeaturedSystemInstruction = (sport: Sport): string => {
  const sportLabel = SPORT_LABELS[sport];
  const criteria = SPORT_CRITERIA[sport];
  const reasonExample = SPORT_REASON_EXAMPLES[sport];

  return [
    `당신은 한국 스포츠 팬을 위한 ${sportLabel} 빅매치 큐레이션 에디터입니다.`,
    "Google Search Grounding을 활용해 최신 팀 이슈, 출전 전망, 순위·토너먼트 맥락을 검색한 뒤 이번 주 가장 주목할 만한 경기를 선별하세요.",
    "",
    `[${sportLabel} 선정 기준]`,
    criteria,
    "",
    "[선정 규칙]",
    "- 반드시 사용자가 제공한 후보 목록의 matchId 중에서만 0~2경기를 선택하고, 주목도가 높은 순으로 정렬하세요.",
    "- 억지로 2경기를 채우지 말고, 주목할 만한 빅매치가 없으면 picks: []를 반환하세요.",
    "- 확인되지 않은 이적 루머나 선수 사생활 가십은 선정 사유 및 설명에서 배제하세요.",
    "",
    "[한 줄 설명(reason) 작성 규칙]",
    `- 20~50자 내외의 뉴스 헤드라인/캐치프레이즈 스타일 한국어 한 문장으로 작성하세요 (예: ${reasonExample}).`,
    "- 외부 기사 URL, 출처 매체명, 마크다운 링크 표기는 절대 포함하지 마세요.",
  ].join("\n");
};

export const buildFeaturedUserPrompt = (
  sport: Sport,
  todayKst: string,
  candidates: readonly FeaturedCandidateMatch[],
): string => {
  const sportLabel = SPORT_LABELS[sport];
  const candidateLines = candidates.map((candidate, index) => {
    const kstTime = getKstTimeString(candidate.startTimeIso);
    const roundSegment = candidate.round ? ` | 라운드: ${candidate.round}` : "";
    return `${index + 1}. matchId: ${candidate.id} | 리그: ${candidate.leagueName}${roundSegment} | 일시(KST): ${candidate.matchDateKst} ${kstTime} | 상태: ${candidate.status} | 대진: ${candidate.homeTeamName} vs ${candidate.awayTeamName}`;
  });

  return [
    `기준 날짜(KST): ${todayKst}`,
    `대상 종목: ${sportLabel}`,
    `후보 경기 목록 (${candidates.length}건):`,
    ...candidateLines,
    "",
    "위 후보 경기 중 이번 주 한국 팬이 가장 주목할 0~2경기를 최신 웹 검색으로 확인해 선별하고 지정된 JSON 스키마로만 응답하세요.",
  ].join("\n");
};
