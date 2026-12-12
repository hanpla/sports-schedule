import type { LeagueCode, Sport } from "@/lib/db/schema";
import { SPORT_CODES } from "@/features/matches/constants";
import type { FavoritesStorage, TeamKey } from "./types";

/** Build a stable composite key for a team scoped by sport. */
export const makeTeamKey = (sport: Sport, externalTeamId: string): TeamKey =>
  `${sport}:${externalTeamId}`;

/** Parse a stored team key back into sport and external team ID. */
export const parseTeamKey = (
  teamKey: string,
): { sport: Sport; externalTeamId: string } | null => {
  const separatorIndex = teamKey.indexOf(":");
  if (separatorIndex <= 0) {
    return null;
  }

  const sportPart = teamKey.slice(0, separatorIndex);
  const externalTeamId = teamKey.slice(separatorIndex + 1);
  if (externalTeamId.length === 0) {
    return null;
  }

  const sport = SPORT_CODES.find((value) => value === sportPart);
  if (!sport) {
    return null;
  }

  return { sport, externalTeamId };
};

/** Determine whether a match belongs to any favorited league or team. */
export const isMatchFavorited = (
  match: {
    sport: Sport;
    leagueCode: LeagueCode;
    homeTeamId: string;
    awayTeamId: string;
  },
  favorites: FavoritesStorage,
): boolean => {
  if (favorites.leagueCodes.includes(match.leagueCode)) {
    return true;
  }

  const homeKey = makeTeamKey(match.sport, match.homeTeamId);
  const awayKey = makeTeamKey(match.sport, match.awayTeamId);

  return (
    favorites.teamKeys.includes(homeKey) ||
    favorites.teamKeys.includes(awayKey)
  );
};

/** Determine whether either team in a match is favorited using O(1) Set lookups. */
export const isMatchTeamFavoritedWithSet = (
  match: {
    sport: Sport;
    homeTeamId: string;
    awayTeamId: string;
  },
  teamKeySet: ReadonlySet<string>,
): boolean =>
  teamKeySet.has(makeTeamKey(match.sport, match.homeTeamId)) ||
  teamKeySet.has(makeTeamKey(match.sport, match.awayTeamId));

/** Determine whether a match belongs to any favorited league or team using O(1) Set lookups. */
export const isMatchFavoritedWithSets = (
  match: {
    sport: Sport;
    leagueCode: LeagueCode;
    homeTeamId: string;
    awayTeamId: string;
  },
  leagueSet: ReadonlySet<LeagueCode>,
  teamKeySet: ReadonlySet<string>,
): boolean => {
  if (leagueSet.has(match.leagueCode)) {
    return true;
  }

  return isMatchTeamFavoritedWithSet(match, teamKeySet);
};

/** Return whether the user has saved at least one league or team favorite. */
export const hasAnyFavorites = (favorites: FavoritesStorage): boolean =>
  favorites.leagueCodes.length > 0 || favorites.teamKeys.length > 0;

/** Count total favorited leagues and teams. */
export const getFavoritesCount = (favorites: FavoritesStorage): number =>
  favorites.leagueCodes.length + favorites.teamKeys.length;

/** Provide a readable fallback team label when no cached team name exists. */
export const getFavoriteTeamFallbackName = (
  sport: Sport,
  externalTeamId: string,
): string =>
  sport === "football"
    ? `해외축구 팀 #${externalTeamId}`
    : `LoL 팀 #${externalTeamId}`;
