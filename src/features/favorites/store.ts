"use client";

import type { Sport } from "@/lib/db/schema";
import { createLocalStorageStore, isPlainRecord } from "@/lib/local-storage-store";
import type { FavoritesStorage, FavoriteTeamMeta, TeamKey } from "./types";
import { getFavoriteTeamFallbackName, makeTeamKey, parseTeamKey } from "./utils";

export const FAVORITES_STORAGE_KEY = "sports-schedule:favorites:v2";
export const EMPTY_FAVORITES: FavoritesStorage = { version: 2, teams: [] };

export type FavoritesSnapshot = {
  favorites: FavoritesStorage;
  teamKeySet: ReadonlySet<string>;
};

const EMPTY_TEAM_KEY_SET: ReadonlySet<string> = new Set<string>();
const DEFAULT_SNAPSHOT: FavoritesSnapshot = {
  favorites: EMPTY_FAVORITES,
  teamKeySet: EMPTY_TEAM_KEY_SET,
};

const keyListeners = new Map<string, Set<() => void>>();
let totalKeyListenerCount = 0;

const toSnapshot = (teams: FavoriteTeamMeta[]): FavoritesSnapshot =>
  teams.length === 0
    ? DEFAULT_SNAPSHOT
    : {
        favorites: { version: 2, teams },
        teamKeySet: new Set(teams.map((team) => team.teamKey)),
      };

const parseFavoritesSnapshot = (parsed: unknown): FavoritesSnapshot => {
  if (!isPlainRecord(parsed) || parsed.version !== 2 || !Array.isArray(parsed.teams)) {
    return DEFAULT_SNAPSHOT;
  }

  const seen = new Set<TeamKey>();
  const teams: FavoriteTeamMeta[] = [];

  for (const item of parsed.teams) {
    if (!isPlainRecord(item) || typeof item.teamKey !== "string" || typeof item.name !== "string") {
      continue;
    }
    const parsedKey = parseTeamKey(item.teamKey);
    if (!parsedKey) continue;

    const teamKey = makeTeamKey(parsedKey.sport, parsedKey.externalTeamId);
    if (seen.has(teamKey)) continue;
    seen.add(teamKey);

    const name = item.name.trim() || getFavoriteTeamFallbackName(parsedKey.sport, parsedKey.externalTeamId);
    teams.push({ teamKey, sport: parsedKey.sport, name });
  }

  return toSnapshot(teams);
};

const notifyKeyListeners = (targetKey: string): void => {
  if (targetKey === "*") {
    for (const bucket of keyListeners.values()) {
      for (const listener of bucket) listener();
    }
    return;
  }
  const bucket = keyListeners.get(targetKey);
  if (bucket) {
    for (const listener of bucket) listener();
  }
};

const store = createLocalStorageStore<FavoritesSnapshot, FavoritesStorage>({
  storageKey: FAVORITES_STORAGE_KEY,
  defaultSnapshot: DEFAULT_SNAPSHOT,
  parse: parseFavoritesSnapshot,
  serialize: (snapshot) => (snapshot.favorites.teams.length === 0 ? null : snapshot.favorites),
  onExternalSync: () => notifyKeyListeners("*"),
  hasExternalListeners: () => totalKeyListenerCount > 0,
  logPrefix: "[favorites]",
});

export const subscribeFavorites = store.subscribe;
export const getFavoritesStateSnapshot = store.getSnapshot;
export const getFavoritesStateServerSnapshot = store.getServerSnapshot;

export const subscribeFavoriteKey = (teamKey: string, listener: () => void): (() => void) => {
  let bucket = keyListeners.get(teamKey);
  if (!bucket) {
    bucket = new Set();
    keyListeners.set(teamKey, bucket);
  }
  if (!bucket.has(listener)) {
    bucket.add(listener);
    totalKeyListenerCount += 1;
    store.refreshStorageListener();
  }
  return () => {
    const current = keyListeners.get(teamKey);
    if (current?.delete(listener)) {
      totalKeyListenerCount -= 1;
      if (current.size === 0) keyListeners.delete(teamKey);
      store.refreshStorageListener();
    }
  };
};

export const isFavoriteKeyActive = (teamKey: string): boolean =>
  store.getSnapshot().teamKeySet.has(teamKey);

export const removeTeamFavorite = (teamKey: string): void => {
  const current = store.getSnapshot();
  if (!current.teamKeySet.has(teamKey)) return;
  store.setSnapshot(
    toSnapshot(current.favorites.teams.filter((team) => team.teamKey !== teamKey)),
  );
  notifyKeyListeners(teamKey);
};

export const toggleTeamFavorite = (sport: Sport, externalTeamId: string, teamName?: string): void => {
  const current = store.getSnapshot();
  const teamKey = makeTeamKey(sport, externalTeamId);
  if (current.teamKeySet.has(teamKey)) {
    removeTeamFavorite(teamKey);
    return;
  }
  const name = teamName?.trim() || getFavoriteTeamFallbackName(sport, externalTeamId);
  store.setSnapshot(toSnapshot([...current.favorites.teams, { teamKey, sport, name }]));
  notifyKeyListeners(teamKey);
};

export const clearAllFavorites = (): void => {
  store.setSnapshot(DEFAULT_SNAPSHOT);
  notifyKeyListeners("*");
};
