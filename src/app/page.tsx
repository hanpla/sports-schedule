import { Suspense } from "react";
import { connection } from "next/server";
import { HomeWeekView } from "@/features/matches/components/home-week-view";
import {
  getNearestMatchHint,
  getWeekMatches,
} from "@/features/matches/queries";
import { getKstDateString, getKstWeekDates } from "@/lib/date";
import { HomeWeekSkeleton } from "./loading";

async function HomeWeekContent() {
  await connection();

  const now = new Date();
  const todayKst = getKstDateString(now);
  const weekDates = getKstWeekDates(now);
  const lastWeekDate = weekDates[weekDates.length - 1] ?? todayKst;

  const [initialMatches, footballNextHint, lolNextHint] = await Promise.all([
    getWeekMatches(weekDates),
    getNearestMatchHint("football", lastWeekDate),
    getNearestMatchHint("lol", lastWeekDate),
  ]);

  return (
    <HomeWeekView
      initialMatches={initialMatches}
      weekDates={weekDates}
      todayKst={todayKst}
      footballNextHint={footballNextHint}
      lolNextHint={lolNextHint}
    />
  );
}

export default function HomePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          KST 기준 통합 스코어보드
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          이번 주 경기 일정
        </h1>
        <p className="text-sm text-muted-foreground">
          오늘부터 7일간(KST) 진행되는 해외축구와 리그 오브 레전드 경기를
          모아봅니다.
        </p>
      </header>

      <Suspense fallback={<HomeWeekSkeleton />}>
        <HomeWeekContent />
      </Suspense>
    </div>
  );
}
