import type { Metadata } from "next";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { FootballDayView } from "@/features/matches/components/football-day-view";
import {
  getFootballDayMatches,
  getFootballMonthCalendar,
  getNearestMatchHint,
} from "@/features/matches/queries";
import type {
  FootballCalendarDaySummary,
  LeagueFilterValue,
} from "@/features/matches/types";
import { parseLeagueFilterForSport } from "@/features/matches/utils";
import {
  getKstDateString,
  getKstMonthString,
  getKstSundayWeekDates,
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

async function CachedFootballDayContent({
  requestedDate,
  selectedLeague,
}: {
  requestedDate: string | undefined;
  selectedLeague: LeagueFilterValue;
}) {
  "use cache";

  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);

  const selectedDate = requestedDate ?? todayKst;
  const selectedMonthKst = selectedDate.slice(0, 7);

  if (selectedDate < todayKst) {
    cacheLife("days");
  } else {
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  }

  const leagueFilter = selectedLeague === "all" ? undefined : selectedLeague;
  const weekDates = getKstSundayWeekDates(selectedDate);
  const calendarMonths = Array.from(
    new Set([selectedMonthKst, ...weekDates.map((date) => date.slice(0, 7))]),
  );

  const [dayMatches, monthCalendars] = await Promise.all([
    getFootballDayMatches(selectedDate, todayKst),
    Promise.all(
      calendarMonths.map((month) =>
        getFootballMonthCalendar(month, todayMonthKst, leagueFilter),
      ),
    ),
  ]);

  const calendarByDate: Record<string, FootballCalendarDaySummary> = {};
  for (const monthCalendar of monthCalendars) {
    Object.assign(calendarByDate, monthCalendar);
  }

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

async function FootballDayContent({ searchParams }: FootballPageProps) {
  const resolved = await searchParams;
  const rawDate = getSingleParam(resolved.date);
  const requestedDate =
    rawDate && isValidDateString(rawDate) ? rawDate : undefined;
  const selectedLeague = parseLeagueFilterForSport(
    "football",
    getSingleParam(resolved.league),
  );

  return (
    <CachedFootballDayContent
      requestedDate={requestedDate}
      selectedLeague={selectedLeague}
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
