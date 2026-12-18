import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { HomeWeekView } from "@/features/matches/components/home-week-view";
import {
  getFeaturedMatches,
  getNearestMatchHint,
  getWeekMatches,
} from "@/features/matches/queries";
import { getKstDateString, getKstWeekDates } from "@/lib/date";
import { HomeWeekSkeleton } from "./loading";

async function HomeWeekContent() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });

  const now = new Date();
  const todayKst = getKstDateString(now);
  const weekDates = getKstWeekDates(now);
  const lastWeekDate = weekDates[weekDates.length - 1] ?? todayKst;

  const [initialMatches, initialFeaturedMatches] = await Promise.all([
    getWeekMatches(weekDates),
    getFeaturedMatches(),
  ]);

  const hasFootballMatches = initialMatches.some(
    (match) => match.sport === "football",
  );
  const hasLolMatches = initialMatches.some((match) => match.sport === "lol");

  const [footballNextHint, lolNextHint] = await Promise.all([
    hasFootballMatches
      ? Promise.resolve(null)
      : getNearestMatchHint("football", lastWeekDate),
    hasLolMatches
      ? Promise.resolve(null)
      : getNearestMatchHint("lol", lastWeekDate),
  ]);

  return (
    <HomeWeekView
      initialMatches={initialMatches}
      initialFeaturedMatches={initialFeaturedMatches}
      weekDates={weekDates}
      todayKst={todayKst}
      footballNextHint={footballNextHint}
      lolNextHint={lolNextHint}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeWeekSkeleton />}>
      <HomeWeekContent />
    </Suspense>
  );
}
