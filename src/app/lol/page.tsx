import type { Metadata } from "next";
import { Suspense } from "react";
import { LolMonthView } from "@/features/matches/components/lol-month-view";
import {
  getSportMonthMatches,
  getSportNearestMatchHints,
} from "@/features/matches/queries";
import {
  getSingleSearchParam,
  parseLeagueFilterForSport,
} from "@/features/matches/utils";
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

const parseOptionalYearParam = (raw: string | undefined): number | undefined => {
  if (!raw || !/^\d{4}$/.test(raw.trim())) {
    return undefined;
  }

  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < MIN_YEAR || parsed > MAX_YEAR) {
    return undefined;
  }

  return parsed;
};

const parseOptionalMonthParam = (raw: string | undefined): number | undefined => {
  if (!raw || !/^\d{1,2}$/.test(raw.trim())) {
    return undefined;
  }

  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
    return undefined;
  }

  return parsed;
};

async function LolMonthContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const resolved = await searchParams;
  const requestedYear = parseOptionalYearParam(
    getSingleSearchParam(resolved.year),
  );
  const requestedMonth = parseOptionalMonthParam(
    getSingleSearchParam(resolved.month),
  );
  const selectedLeague = parseLeagueFilterForSport(
    "lol",
    getSingleSearchParam(resolved.league),
  );

  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);
  const currentKst = getKstYearMonth(now);

  const selectedYear = requestedYear ?? currentKst.year;
  const selectedMonth = requestedMonth ?? currentKst.month;
  const selectedMonthKst = formatKstMonthString(selectedYear, selectedMonth);
  const monthEndDate = `${selectedMonthKst}-${String(getDaysInMonth(selectedYear, selectedMonth)).padStart(2, "0")}`;

  const [monthMatches, nearestHintsByLeague] = await Promise.all([
    getSportMonthMatches("lol", selectedMonthKst, todayMonthKst),
    getSportNearestMatchHints("lol", monthEndDate),
  ]);

  return (
    <LolMonthView
      key={selectedMonthKst}
      initialMatches={monthMatches}
      selectedYear={selectedYear}
      selectedMonth={selectedMonth}
      selectedMonthKst={selectedMonthKst}
      currentKstYear={currentKst.year}
      currentKstMonth={currentKst.month}
      todayKst={todayKst}
      initialSelectedLeague={selectedLeague}
      nearestHintsByLeague={nearestHintsByLeague}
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
