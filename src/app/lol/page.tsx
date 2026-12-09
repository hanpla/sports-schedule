import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { LolMonthView } from "@/features/matches/components/lol-month-view";
import {
  getLolMonthMatches,
  getNearestMatchHint,
} from "@/features/matches/queries";
import { parseLeagueFilterForSport } from "@/features/matches/utils";
import {
  formatKstMonthString,
  getDaysInMonth,
  getKstDateString,
  getKstMonthString,
  getKstYearMonth,
} from "@/lib/date";
import { LolMonthSkeleton } from "./loading";

const MIN_YEAR = 2020;
const MAX_YEAR = 2035;

export const metadata: Metadata = {
  title: "리그 오브 레전드 일정 | 스포츠 일정",
};

type SearchParamRecord = Record<string, string | string[] | undefined>;

type LolPageProps = {
  searchParams: Promise<SearchParamRecord>;
};

const getSingleParam = (
  value: string | string[] | undefined,
): string | undefined => {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
};

const parseYearParam = (
  raw: string | undefined,
  fallbackYear: number,
): number => {
  if (!raw || !/^\d{4}$/.test(raw.trim())) {
    return fallbackYear;
  }

  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < MIN_YEAR || parsed > MAX_YEAR) {
    return fallbackYear;
  }

  return parsed;
};

const parseMonthParam = (
  raw: string | undefined,
  fallbackMonth: number,
): number => {
  if (!raw || !/^\d{1,2}$/.test(raw.trim())) {
    return fallbackMonth;
  }

  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
    return fallbackMonth;
  }

  return parsed;
};

async function LolMonthContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const resolved = await searchParams;
  await io();

  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);
  const currentKst = getKstYearMonth(now);

  const selectedYear = parseYearParam(
    getSingleParam(resolved.year),
    currentKst.year,
  );
  const selectedMonth = parseMonthParam(
    getSingleParam(resolved.month),
    currentKst.month,
  );
  const selectedMonthKst = formatKstMonthString(selectedYear, selectedMonth);
  const selectedLeague = parseLeagueFilterForSport(
    "lol",
    getSingleParam(resolved.league),
  );

  const monthMatches = await getLolMonthMatches(
    selectedMonthKst,
    todayMonthKst,
  );

  const filteredMatches =
    selectedLeague === "all"
      ? monthMatches
      : monthMatches.filter((match) => match.leagueCode === selectedLeague);

  let nearestMatchHint = null;
  if (filteredMatches.length === 0) {
    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
    const monthEndDate = `${selectedMonthKst}-${String(daysInMonth).padStart(2, "0")}`;
    nearestMatchHint = await getNearestMatchHint(
      "lol",
      monthEndDate,
      selectedLeague === "all" ? undefined : selectedLeague,
    );
  }

  return (
    <LolMonthView
      initialMatches={filteredMatches}
      selectedYear={selectedYear}
      selectedMonth={selectedMonth}
      selectedMonthKst={selectedMonthKst}
      currentKstYear={currentKst.year}
      currentKstMonth={currentKst.month}
      todayKst={todayKst}
      selectedLeague={selectedLeague}
      nearestMatchHint={nearestMatchHint}
    />
  );
}

export default function LolPage({ searchParams }: LolPageProps) {
  return (
    <div>
      <h1 className="sr-only">리그 오브 레전드 일정</h1>

      <Suspense fallback={<LolMonthSkeleton />}>
        <LolMonthContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
