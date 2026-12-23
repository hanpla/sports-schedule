import type { Metadata } from "next";
import { cacheLife } from "next/cache";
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
import { FootballSectionHeader } from "./_components/football-section-header";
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

async function getCachedFootballMonthPayload(
  requestedMonthsKey: string | undefined,
) {
  "use cache";
  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);

  const loadedMonths = requestedMonthsKey
    ? requestedMonthsKey.split(",")
    : Array.from(
        new Set([
          todayMonthKst,
          ...getKstSundayWeekDates(todayKst).map((d) => d.slice(0, 7)),
        ]),
      ).sort();

  const lastLoadedMonth = loadedMonths[loadedMonths.length - 1] ?? todayMonthKst;
  if (lastLoadedMonth < todayMonthKst) {
    cacheLife("days");
  } else {
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  }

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

  return {
    todayKst,
    loadedMonths,
    initialMonthMatches: monthMatchGroups.flat(),
    nearestHintsByLeague,
  };
}

async function FootballDayContent({ searchParams }: FootballPageProps) {
  const resolved = await searchParams;
  const rawDate = getSingleSearchParam(resolved.date);
  const requestedDate =
    rawDate && isValidDateString(rawDate) ? rawDate : undefined;
  const selectedLeague = parseLeagueFilterForSport(
    "football",
    getSingleSearchParam(resolved.league),
  );
  const requestedMonthsKey = requestedDate
    ? Array.from(
        new Set([
          requestedDate.slice(0, 7),
          ...getKstSundayWeekDates(requestedDate).map((d) => d.slice(0, 7)),
        ]),
      )
        .sort()
        .join(",")
    : undefined;

  const payload = await getCachedFootballMonthPayload(requestedMonthsKey);
  const selectedDate = requestedDate ?? payload.todayKst;

  return (
    <div className="space-y-6">
      <FootballSectionHeader activeTab="schedule" />
      <FootballDayView
        key={payload.loadedMonths.join(",")}
        initialSelectedDate={selectedDate}
        initialSelectedLeague={selectedLeague}
        todayKst={payload.todayKst}
        loadedMonths={payload.loadedMonths}
        initialMonthMatches={payload.initialMonthMatches}
        nearestHintsByLeague={payload.nearestHintsByLeague}
      />
    </div>
  );
}

/** Football daily schedule page (`/football?date=YYYY-MM-DD&league=...`). */
export default function FootballPage({ searchParams }: FootballPageProps) {
  return (
    <Suspense fallback={<FootballDaySkeleton />}>
      <FootballDayContent searchParams={searchParams} />
    </Suspense>
  );
}
