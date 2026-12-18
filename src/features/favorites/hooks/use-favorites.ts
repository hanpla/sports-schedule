"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Sport } from "@/lib/db/schema";
import {
  clearAllFavorites,
  getFavoritesServerSnapshot,
  getFavoritesSnapshot,
  getFavoriteTeamKeySet,
  getFavoriteTeamKeySetServerSnapshot,
  getTeamLabelsServerSnapshot,
  getTeamLabelsSnapshot,
  isFavoriteKeyActive,
  removeTeamFavorite,
  subscribeFavoriteKey,
  subscribeFavorites,
  toggleTeamFavorite,
} from "../store";
import { getFavoritesCount, hasAnyFavorites, makeTeamKey } from "../utils";

const subscribeHydrationNoop = (): (() => void) => () => {};
const getHydratedClientSnapshot = (): boolean => true;
const getHydratedServerSnapshot = (): boolean => false;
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

  const teamKeySet = useSyncExternalStore(
    subscribeFavorites,
    getFavoriteTeamKeySet,
    getFavoriteTeamKeySetServerSnapshot,
  );

  const isHydrated = useSyncExternalStore(
    subscribeHydrationNoop,
    getHydratedClientSnapshot,
    getHydratedServerSnapshot,
  );

  const hasFavorites = hasAnyFavorites(favorites);
  const totalCount = getFavoritesCount(favorites);

  const isTeamFavorite = useCallback(
    (sport: Sport, externalTeamId: string): boolean =>
      teamKeySet.has(makeTeamKey(sport, externalTeamId)),
    [teamKeySet],
  );

  return {
    favorites,
    teamLabels,
    teamKeySet,
    isHydrated,
    hasFavorites,
    totalCount,
    isTeamFavorite,
    toggleTeam: toggleTeamFavorite,
    removeTeam: removeTeamFavorite,
    clearAll: clearAllFavorites,
  };
};

/** Subscribe selectively to a single favorited team key ("<sport>:<id>"). */
export const useIsFavorite = (teamKey: string): boolean => {
  const subscribe = useCallback(
    (listener: () => void) => subscribeFavoriteKey(teamKey, listener),
    [teamKey],
  );
  const getSnapshot = useCallback(
    () => isFavoriteKeyActive(teamKey),
    [teamKey],
  );

  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getIsFavoriteServerSnapshot,
  );
};
