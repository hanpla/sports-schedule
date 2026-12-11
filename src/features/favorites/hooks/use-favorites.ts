"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import {
  clearAllFavorites,
  type FavoriteSets,
  getFavoriteSets,
  getFavoritesServerSnapshot,
  getFavoritesSnapshot,
  getTeamLabelsServerSnapshot,
  getTeamLabelsSnapshot,
  isFavoriteKeyActive,
  removeLeagueFavorite,
  removeTeamFavorite,
  subscribeFavoriteKey,
  subscribeFavorites,
  toggleLeagueFavorite,
  toggleTeamFavorite,
} from "../store";
import { getFavoritesCount, hasAnyFavorites, makeTeamKey } from "../utils";

const EMPTY_FAVORITE_SETS: FavoriteSets = {
  leagueSet: new Set<LeagueCode>(),
  teamKeySet: new Set<string>(),
};

const subscribeHydrationNoop = (): (() => void) => () => {};
const getHydratedClientSnapshot = (): boolean => true;
const getHydratedServerSnapshot = (): boolean => false;
const getFavoriteSetsServerSnapshot = (): FavoriteSets => EMPTY_FAVORITE_SETS;
const getIsFavoriteServerSnapshot = (): boolean => false;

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

  const { leagueSet, teamKeySet } = useSyncExternalStore(
    subscribeFavorites,
    getFavoriteSets,
    getFavoriteSetsServerSnapshot,
  );

  const isHydrated = useSyncExternalStore(
    subscribeHydrationNoop,
    getHydratedClientSnapshot,
    getHydratedServerSnapshot,
  );

  const hasFavorites = hasAnyFavorites(favorites);
  const totalCount = getFavoritesCount(favorites);

  const isLeagueFavorite = useCallback(
    (leagueCode: LeagueCode): boolean => leagueSet.has(leagueCode),
    [leagueSet],
  );

  const isTeamFavorite = useCallback(
    (sport: Sport, externalTeamId: string): boolean =>
      teamKeySet.has(makeTeamKey(sport, externalTeamId)),
    [teamKeySet],
  );

  return {
    favorites,
    teamLabels,
    leagueSet,
    teamKeySet,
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

/** Subscribe selectively to a single favorite key ("league:<code>" or "team:<sport>:<id>"). */
export const useIsFavorite = (key: string): boolean => {
  const subscribe = useCallback(
    (listener: () => void) => subscribeFavoriteKey(key, listener),
    [key],
  );
  const getSnapshot = useCallback(() => isFavoriteKeyActive(key), [key]);

  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getIsFavoriteServerSnapshot,
  );
};
