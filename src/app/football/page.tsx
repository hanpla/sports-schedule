import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { FootballDayView } from "@/features/matches/components/football-day-view";
import {
  getFootballDayMatches,
  getFootballMonthCalendar,
  getNearestMatchHint,
} from "@/features/matches/queries";
import { parseLeagueFilterForSport } from "@/features/matches/utils";
import {
  getKstDateString,
  getKstMonthString,
  isValidDateString,
} from "@/lib/date";
import { FootballDaySkeleton } from "./loading";

export const metadata: Metadata = {
  title: "해외축구 일정 | 스포츠 일정",
  description:
    "EPL, 라리가, 분데스리가, UEFA 챔피언스리그 일별 경기 일정과 스코어를 KST 기준으로 확인하세요.",
};

type FootballSearchParams = {
  date?: string | string[];
  league?: string | string[];
};

type FootballPageProps = {
  searchParams: Promise<FootballSearchParams>;
};

const getSingleParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

async function FootballDayContent({ searchParams }: FootballPageProps) {
  const resolved = await searchParams;
  await io();
  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);

  const rawDate = getSingleParam(resolved.date);
  const selectedDate =
    rawDate && isValidDateString(rawDate) ? rawDate : todayKst;
  const selectedMonthKst = selectedDate.slice(0, 7);

  const rawLeague = getSingleParam(resolved.league);
  const selectedLeague = parseLeagueFilterForSport("football", rawLeague);
  const leagueFilter = selectedLeague === "all" ? undefined : selectedLeague;

  const [dayMatches, calendarByDate] = await Promise.all([
    getFootballDayMatches(selectedDate, todayKst),
    getFootballMonthCalendar(selectedMonthKst, todayMonthKst, leagueFilter),
  ]);

  const filteredMatches =
    selectedLeague === "all"
      ? dayMatches
      : dayMatches.filter((match) => match.leagueCode === selectedLeague);

  const nearestMatchHint =
    filteredMatches.length === 0
      ? await getNearestMatchHint("football", selectedDate, leagueFilter)
      : null;

  return (
    <FootballDayView
      selectedDate={selectedDate}
      todayKst={todayKst}
      selectedLeague={selectedLeague}
      initialMatches={filteredMatches}
      calendarByDate={calendarByDate}
      nearestMatchHint={nearestMatchHint}
    />
  );
}

/** Football daily schedule page (`/football?date=YYYY-MM-DD&league=...`). */
export default function FootballPage({ searchParams }: FootballPageProps) {
  return (
    <div>
      <h1 className="sr-only">해외축구 일정</h1>

      <Suspense fallback={<FootballDaySkeleton />}>
        <FootballDayContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
