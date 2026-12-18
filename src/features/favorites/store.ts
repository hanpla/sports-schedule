"use client";

import type { Sport } from "@/lib/db/schema";
import type { FavoritesStorage, FavoriteTeamMeta, TeamKey } from "./types";
import { getFavoriteTeamFallbackName, makeTeamKey, parseTeamKey } from "./utils";

export const FAVORITES_STORAGE_KEY = "sports-schedule:favorites:v2";

const LEGACY_FAVORITES_V1_KEY = "sports-schedule:favorites:v1";
const LEGACY_TEAM_LABELS_V1_KEY = "sports-schedule:favorite-team-labels:v1";

export const EMPTY_FAVORITES: FavoritesStorage = { version: 2, teams: [] };

const EMPTY_TEAM_KEY_SET: ReadonlySet<string> = new Set<string>();
const listeners = new Set<() => void>();
const keyListeners = new Map<string, Set<() => void>>();

let isLoaded = false;
let isStorageListenerAttached = false;
let totalKeyListenerCount = 0;
let favoritesState: FavoritesStorage = EMPTY_FAVORITES;
let teamKeySetState: ReadonlySet<string> = EMPTY_TEAM_KEY_SET;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeReadRaw = (storageKey: string): string | null => {
  try {
    return window.localStorage.getItem(storageKey);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[favorites] Failed to read ${storageKey}.`, error);
    }
    return null;
  }
};

const safeRemoveKey = (storageKey: string): void => {
  try {
    window.localStorage.removeItem(storageKey);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[favorites] Failed to remove ${storageKey}.`, error);
    }
  }
};

const parseJsonString = (raw: string | null, storageKey: string): unknown => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[favorites] Failed to parse ${storageKey}.`, error);
    }
    return null;
  }
};

const parseFavoritesV2 = (parsed: unknown): FavoritesStorage => {
  if (!isRecord(parsed) || parsed.version !== 2 || !Array.isArray(parsed.teams)) {
    return EMPTY_FAVORITES;
  }

  const seen = new Set<TeamKey>();
  const teams: FavoriteTeamMeta[] = [];

  for (const item of parsed.teams) {
    if (!isRecord(item) || typeof item.teamKey !== "string" || typeof item.name !== "string") {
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

  return teams.length === 0 ? EMPTY_FAVORITES : { version: 2, teams };
};

const persistJson = (key: string, value: unknown, shouldRemove: boolean): boolean => {
  if (typeof window === "undefined") return false;
  try {
    if (shouldRemove) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    if (process.env.NODE_ENV !== "production") console.warn(`[favorites] Failed to persist ${key}.`, error);
    return false;
  }
};

const migrateLegacyV1 = (): FavoritesStorage => {
  const rawFavorites = safeReadRaw(LEGACY_FAVORITES_V1_KEY);
  const rawLabelsText = safeReadRaw(LEGACY_TEAM_LABELS_V1_KEY);
  if (rawFavorites === null && rawLabelsText === null) return EMPTY_FAVORITES;

  const v1 = parseJsonString(rawFavorites, LEGACY_FAVORITES_V1_KEY);
  const rawLabels = parseJsonString(rawLabelsText, LEGACY_TEAM_LABELS_V1_KEY);
  const labelsMap = isRecord(rawLabels) ? rawLabels : null;

  const teams: FavoriteTeamMeta[] = [];
  if (isRecord(v1) && v1.version === 1 && Array.isArray(v1.teamKeys)) {
    const seen = new Set<TeamKey>();
    for (const rawKey of v1.teamKeys) {
      if (typeof rawKey !== "string") continue;

      const parsedKey = parseTeamKey(rawKey);
      if (!parsedKey) continue;

      const teamKey = makeTeamKey(parsedKey.sport, parsedKey.externalTeamId);
      if (seen.has(teamKey)) continue;
      seen.add(teamKey);

      const rawLabel =
        labelsMap && Object.prototype.hasOwnProperty.call(labelsMap, rawKey)
          ? labelsMap[rawKey]
          : labelsMap && Object.prototype.hasOwnProperty.call(labelsMap, teamKey)
            ? labelsMap[teamKey]
            : undefined;
      const name =
        typeof rawLabel === "string" && rawLabel.trim()
          ? rawLabel.trim()
          : getFavoriteTeamFallbackName(parsedKey.sport, parsedKey.externalTeamId);

      teams.push({ teamKey, sport: parsedKey.sport, name });
    }
  }

  const migrated: FavoritesStorage = teams.length === 0 ? EMPTY_FAVORITES : { version: 2, teams };
  const canRemoveLegacy =
    teams.length === 0 || persistJson(FAVORITES_STORAGE_KEY, migrated, false);
  if (canRemoveLegacy) {
    safeRemoveKey(LEGACY_FAVORITES_V1_KEY);
    safeRemoveKey(LEGACY_TEAM_LABELS_V1_KEY);
  }
  return migrated;
};

const ensureLoaded = (): void => {
  if (isLoaded || typeof window === "undefined") return;
  isLoaded = true;
  const rawV2 = safeReadRaw(FAVORITES_STORAGE_KEY);
  favoritesState =
    rawV2 !== null
      ? parseFavoritesV2(parseJsonString(rawV2, FAVORITES_STORAGE_KEY))
      : migrateLegacyV1();
  teamKeySetState = favoritesState === EMPTY_FAVORITES
    ? EMPTY_TEAM_KEY_SET
    : new Set(favoritesState.teams.map((team) => team.teamKey));
};

const commitFavorites = (next: FavoritesStorage): void => {
  const isEmpty = next.teams.length === 0;
  favoritesState = isEmpty ? EMPTY_FAVORITES : next;
  teamKeySetState = isEmpty
    ? EMPTY_TEAM_KEY_SET
    : new Set(favoritesState.teams.map((team) => team.teamKey));
  persistJson(FAVORITES_STORAGE_KEY, favoritesState, isEmpty);
};

const notifyListeners = (targetKey?: string | "*"): void => {
  for (const listener of listeners) listener();
  if (targetKey === "*") {
    for (const bucket of keyListeners.values()) for (const listener of bucket) listener();
  } else if (targetKey) {
    const bucket = keyListeners.get(targetKey);
    if (bucket) for (const listener of bucket) listener();
  }
};

const handleStorageEvent = (event: StorageEvent): void => {
  if (event.key !== null && event.key !== FAVORITES_STORAGE_KEY) return;
  isLoaded = false;
  ensureLoaded();
  notifyListeners("*");
};

const updateStorageListener = (): void => {
  if (typeof window === "undefined") return;
  const hasAny = listeners.size > 0 || totalKeyListenerCount > 0;
  if (hasAny && !isStorageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    isStorageListenerAttached = true;
  } else if (!hasAny && isStorageListenerAttached) {
    window.removeEventListener("storage", handleStorageEvent);
    isStorageListenerAttached = false;
  }
};

export const subscribeFavorites = (listener: () => void): (() => void) => {
  listeners.add(listener);
  updateStorageListener();
  return () => {
    listeners.delete(listener);
    updateStorageListener();
  };
};

export const subscribeFavoriteKey = (key: string, listener: () => void): (() => void) => {
  let bucket = keyListeners.get(key);
  if (!bucket) {
    bucket = new Set();
    keyListeners.set(key, bucket);
  }
  if (!bucket.has(listener)) {
    bucket.add(listener);
    totalKeyListenerCount += 1;
    updateStorageListener();
  }
  return () => {
    const current = keyListeners.get(key);
    if (current?.delete(listener)) {
      totalKeyListenerCount -= 1;
      if (current.size === 0) keyListeners.delete(key);
      updateStorageListener();
    }
  };
};

export const getFavoritesSnapshot = (): FavoritesStorage => {
  ensureLoaded();
  return favoritesState;
};
export const getFavoritesServerSnapshot = (): FavoritesStorage => EMPTY_FAVORITES;

export const getFavoriteTeamKeySet = (): ReadonlySet<string> => {
  ensureLoaded();
  return teamKeySetState;
};
export const getFavoriteTeamKeySetServerSnapshot = (): ReadonlySet<string> => EMPTY_TEAM_KEY_SET;

export const isFavoriteKeyActive = (teamKey: string): boolean => {
  ensureLoaded();
  return teamKeySetState.has(teamKey);
};

export const removeTeamFavorite = (teamKey: string): void => {
  ensureLoaded();
  if (!teamKeySetState.has(teamKey)) return;
  commitFavorites({
    version: 2,
    teams: favoritesState.teams.filter((team) => team.teamKey !== teamKey),
  });
  notifyListeners(teamKey);
};

export const toggleTeamFavorite = (sport: Sport, externalTeamId: string, teamName?: string): void => {
  ensureLoaded();
  const teamKey = makeTeamKey(sport, externalTeamId);
  if (teamKeySetState.has(teamKey)) {
    removeTeamFavorite(teamKey);
    return;
  }
  const name = teamName?.trim() || getFavoriteTeamFallbackName(sport, externalTeamId);
  commitFavorites({ version: 2, teams: [...favoritesState.teams, { teamKey, sport, name }] });
  notifyListeners(teamKey);
};

export const clearAllFavorites = (): void => {
  ensureLoaded();
  commitFavorites(EMPTY_FAVORITES);
  notifyListeners("*");
};
