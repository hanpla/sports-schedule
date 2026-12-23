import type { Metadata } from "next";
import { Suspense } from "react";
import { getSingleSearchParam } from "@/features/matches/utils";
import { FootballStandingsView } from "@/features/standings/components/football-standings-view";
import { getFootballStandings } from "@/features/standings/queries";
import { parseFootballStandingLeague } from "@/features/standings/utils";
import { FootballSectionHeader } from "../_components/football-section-header";
import { FootballStandingsSkeleton } from "./loading";

export const metadata: Metadata = {
  title: "해외축구 순위표 | 스포츠 일정",
  description:
    "EPL, 라리가, 분데스리가, UEFA 챔피언스리그 최신 리그 순위표와 진출·강등권을 확인하세요.",
};

type FootballStandingsSearchParams = {
  league?: string | string[];
};

type FootballStandingsPageProps = {
  searchParams: Promise<FootballStandingsSearchParams>;
};

async function FootballStandingsContent({
  searchParams,
}: FootballStandingsPageProps) {
  const [resolved, standingsByLeague] = await Promise.all([
    searchParams,
    getFootballStandings(),
  ]);
  const selectedLeague = parseFootballStandingLeague(
    getSingleSearchParam(resolved.league),
  );

  return (
    <div className="space-y-6">
      <FootballSectionHeader activeTab="standings" />
      <FootballStandingsView
        initialSelectedLeague={selectedLeague}
        standingsByLeague={standingsByLeague}
      />
    </div>
  );
}

/** Football league standings page (`/football/standings?league=...`). */
export default function FootballStandingsPage({
  searchParams,
}: FootballStandingsPageProps) {
  return (
    <Suspense fallback={<FootballStandingsSkeleton />}>
      <FootballStandingsContent searchParams={searchParams} />
    </Suspense>
  );
}
