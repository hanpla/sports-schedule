import type { Metadata } from "next";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { LolMonthView } from "@/features/matches/components/lol-month-view";
import {
  getLolMonthMatches,
  getNearestMatchHint,
} from "@/features/matches/queries";
import type { LeagueFilterValue } from "@/features/matches/types";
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

async function CachedLolMonthContent({
  requestedYear,
  requestedMonth,
  selectedLeague,
}: {
  requestedYear: number | undefined;
  requestedMonth: number | undefined;
  selectedLeague: LeagueFilterValue;
}) {
  "use cache";

  const now = new Date();
  const todayKst = getKstDateString(now);
  const todayMonthKst = getKstMonthString(now);
  const currentKst = getKstYearMonth(now);

  const selectedYear = requestedYear ?? currentKst.year;
  const selectedMonth = requestedMonth ?? currentKst.month;
  const selectedMonthKst = formatKstMonthString(selectedYear, selectedMonth);

  if (selectedMonthKst < todayMonthKst) {
    cacheLife("days");
  } else {
    cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  }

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

async function LolMonthContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const resolved = await searchParams;
  const requestedYear = parseOptionalYearParam(getSingleParam(resolved.year));
  const requestedMonth = parseOptionalMonthParam(
    getSingleParam(resolved.month),
  );
  const selectedLeague = parseLeagueFilterForSport(
    "lol",
    getSingleParam(resolved.league),
  );

  return (
    <CachedLolMonthContent
      requestedYear={requestedYear}
      requestedMonth={requestedMonth}
      selectedLeague={selectedLeague}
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
