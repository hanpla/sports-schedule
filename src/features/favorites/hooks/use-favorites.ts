"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import {
  clearAllFavorites,
  getFavoritesServerSnapshot,
  getFavoritesSnapshot,
  getTeamLabelsServerSnapshot,
  getTeamLabelsSnapshot,
  removeLeagueFavorite,
  removeTeamFavorite,
  subscribeFavorites,
  toggleLeagueFavorite,
  toggleTeamFavorite,
} from "../store";
import {
  getFavoritesCount,
  hasAnyFavorites,
  makeTeamKey,
} from "../utils";

const subscribeHydrationNoop = (): (() => void) => () => {};
const getHydratedClientSnapshot = (): boolean => true;
const getHydratedServerSnapshot = (): boolean => false;

/** Subscribe to client localStorage favorites with hydration-safe SSR defaults. */
export const useFavorites = () => {
  const favorites = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getFavoritesServerSnapshot,
  );

  const teamLabels = useSyncExternalStore(
    subscribeFavorites,
    getTeamLabelsSnapshot,
    getTeamLabelsServerSnapshot,
  );

  const isHydrated = useSyncExternalStore(
    subscribeHydrationNoop,
    getHydratedClientSnapshot,
    getHydratedServerSnapshot,
  );

  const hasFavorites = hasAnyFavorites(favorites);
  const totalCount = getFavoritesCount(favorites);

  const isLeagueFavorite = useCallback(
    (leagueCode: LeagueCode): boolean =>
      favorites.leagueCodes.includes(leagueCode),
    [favorites.leagueCodes],
  );

  const isTeamFavorite = useCallback(
    (sport: Sport, externalTeamId: string): boolean =>
      favorites.teamKeys.includes(makeTeamKey(sport, externalTeamId)),
    [favorites.teamKeys],
  );

  return {
    favorites,
    teamLabels,
    isHydrated,
    hasFavorites,
    totalCount,
    isLeagueFavorite,
    isTeamFavorite,
    toggleLeague: toggleLeagueFavorite,
    toggleTeam: toggleTeamFavorite,
    removeLeague: removeLeagueFavorite,
    removeTeam: removeTeamFavorite,
    clearAll: clearAllFavorites,
  };
};
