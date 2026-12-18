import type { Metadata } from "next";
import { Suspense } from "react";
import { FootballDayView } from "@/features/matches/components/football-day-view";
import {
  getSportMonthMatches,
  getSportNearestMatchHints,
} from "@/features/matches/queries";
import {
  getSingleSearchParam,
  parseLeagueFilterForSport,
} from "@/features/matches/utils";
import {
  getDaysInMonth,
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

async function FootballDayContent({ searchParams }: FootballPageProps) {
  const resolved = await searchParams;
  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);

  const rawDate = getSingleSearchParam(resolved.date);
  const selectedDate = rawDate && isValidDateString(rawDate) ? rawDate : todayKst;
  const selectedLeague = parseLeagueFilterForSport(
    "football",
    getSingleSearchParam(resolved.league),
  );
  const selectedMonthKst = selectedDate.slice(0, 7);
  const weekDates = getKstSundayWeekDates(selectedDate);
  const loadedMonths = Array.from(
    new Set([selectedMonthKst, ...weekDates.map((d) => d.slice(0, 7))]),
  ).sort();

  const lastLoadedMonth =
    loadedMonths[loadedMonths.length - 1] ?? selectedMonthKst;
  const lastLoadedYear = Number(lastLoadedMonth.slice(0, 4));
  const lastLoadedMonthNum = Number(lastLoadedMonth.slice(5, 7));
  const lastLoadedMonthEnd = `${lastLoadedMonth}-${String(getDaysInMonth(lastLoadedYear, lastLoadedMonthNum)).padStart(2, "0")}`;

  const [monthMatchGroups, nearestHintsByLeague] = await Promise.all([
    Promise.all(
      loadedMonths.map((month) =>
        getSportMonthMatches("football", month, todayMonthKst),
      ),
    ),
    getSportNearestMatchHints("football", lastLoadedMonthEnd),
  ]);
  const initialMonthMatches = monthMatchGroups.flat();

  return (
    <FootballDayView
      key={loadedMonths.join(",")}
      initialSelectedDate={selectedDate}
      initialSelectedLeague={selectedLeague}
      todayKst={todayKst}
      loadedMonths={loadedMonths}
      initialMonthMatches={initialMonthMatches}
      nearestHintsByLeague={nearestHintsByLeague}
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
