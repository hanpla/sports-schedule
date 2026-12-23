import type {
  FootballStandingLeagueCode,
  StandingZoneRule,
  StandingZoneType,
} from "./types";

export const FOOTBALL_STANDING_LEAGUE_ORDER: readonly FootballStandingLeagueCode[] =
  ["epl", "laliga", "bundesliga", "ucl"];

export const DEFAULT_FOOTBALL_STANDING_LEAGUE: FootballStandingLeagueCode = "epl";

export const STANDING_ZONE_RULES_BY_LEAGUE: Record<
  FootballStandingLeagueCode,
  readonly StandingZoneRule[]
> = {
  epl: [
    { type: "ucl", label: "UCL 진출", minPosition: 1, maxPosition: 4 },
    { type: "europa", label: "유로파리그", minPosition: 5, maxPosition: 5 },
    { type: "relegation", label: "강등권", minPosition: 18, maxPosition: 20 },
  ],
  laliga: [
    { type: "ucl", label: "UCL 진출", minPosition: 1, maxPosition: 4 },
    { type: "europa", label: "유로파리그", minPosition: 5, maxPosition: 5 },
    {
      type: "conference",
      label: "컨퍼런스리그",
      minPosition: 6,
      maxPosition: 6,
    },
    { type: "relegation", label: "강등권", minPosition: 18, maxPosition: 20 },
  ],
  bundesliga: [
    { type: "ucl", label: "UCL 진출", minPosition: 1, maxPosition: 4 },
    { type: "europa", label: "유로파리그", minPosition: 5, maxPosition: 5 },
    {
      type: "conference",
      label: "컨퍼런스리그",
      minPosition: 6,
      maxPosition: 6,
    },
    {
      type: "playoff",
      label: "승강 플레이오프",
      minPosition: 16,
      maxPosition: 16,
    },
    { type: "relegation", label: "강등권", minPosition: 17, maxPosition: 18 },
  ],
  ucl: [
    { type: "ucl", label: "16강 직행", minPosition: 1, maxPosition: 8 },
    { type: "playoff", label: "플레이오프", minPosition: 9, maxPosition: 24 },
    { type: "relegation", label: "탈락", minPosition: 25, maxPosition: 36 },
  ],
};

export const STANDING_ZONE_BAR_CLASS: Record<StandingZoneType, string> = {
  ucl: "bg-zone-ucl",
  europa: "bg-zone-europa",
  conference: "bg-zone-conference",
  playoff: "bg-zone-playoff",
  relegation: "bg-zone-relegation",
};
