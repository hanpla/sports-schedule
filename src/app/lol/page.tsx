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

function LolMonthSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="LoL 일정 불러오는 중"
      className="space-y-5"
    >
      <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
          <div className="h-8 w-16 animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
        <div className="flex gap-1.5 border-t border-border/70 pt-2.5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-7 w-16 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-0.5">
        <div className="h-5 w-44 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-4 w-28 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 2 }, (_, groupIndex) => (
          <div key={groupIndex} className="space-y-2.5">
            <div className="h-6 w-32 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-lg border border-border bg-surface motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-lg border border-border bg-surface motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}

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
    <div className="space-y-5">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-4 w-1 rounded-full bg-lol"
          />
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            League of Legends · KST
          </p>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          리그 오브 레전드 일정
        </h1>
        <p className="text-sm text-muted-foreground">
          LCK · MSI · EWC · 롤드컵 월별 경기 일정과 스코어를 한국 시간(KST)
          기준으로 확인하세요.
        </p>
      </header>

      <Suspense fallback={<LolMonthSkeleton />}>
        <LolMonthContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
