"use client";

import type { Sport } from "@/lib/db/schema";
import type { FavoritesStorage } from "./types";
import { makeTeamKey } from "./utils";

export const FAVORITES_STORAGE_KEY = "sports-schedule:favorites:v1";
export const FAVORITE_TEAM_LABELS_KEY = "sports-schedule:favorite-team-labels:v1";

export const EMPTY_FAVORITES: FavoritesStorage = { version: 1, teamKeys: [] };
export const EMPTY_TEAM_LABELS: Record<string, string> = {};

const EMPTY_TEAM_KEY_SET: ReadonlySet<string> = new Set<string>();
const listeners = new Set<() => void>();
const keyListeners = new Map<string, Set<() => void>>();

let isLoaded = false;
let isStorageListenerAttached = false;
let totalKeyListenerCount = 0;
let favoritesState: FavoritesStorage = EMPTY_FAVORITES;
let teamLabelsState: Record<string, string> = EMPTY_TEAM_LABELS;
let teamKeySetState: ReadonlySet<string> = EMPTY_TEAM_KEY_SET;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeReadJson = (storageKey: string): unknown => {
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    if (process.env.NODE_ENV !== "production") console.warn(`[favorites] Failed to read ${storageKey}.`, error);
    return null;
  }
};

const parseFavorites = (parsed: unknown): FavoritesStorage => {
  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.teamKeys)) {
    return EMPTY_FAVORITES;
  }
  const teamKeys = Array.from(new Set(parsed.teamKeys.filter((v): v is string => typeof v === "string")));
  return teamKeys.length === 0 ? EMPTY_FAVORITES : { version: 1, teamKeys };
};

const parseTeamLabels = (parsed: unknown): Record<string, string> => {
  if (!isRecord(parsed)) return EMPTY_TEAM_LABELS;
  const labels: Record<string, string> = {};
  let hasAny = false;
  for (const [key, val] of Object.entries(parsed)) {
    if (typeof val === "string") {
      labels[key] = val;
      hasAny = true;
    }
  }
  return hasAny ? labels : EMPTY_TEAM_LABELS;
};

const ensureLoaded = (): void => {
  if (isLoaded || typeof window === "undefined") return;
  isLoaded = true;
  favoritesState = parseFavorites(safeReadJson(FAVORITES_STORAGE_KEY));
  teamLabelsState = parseTeamLabels(safeReadJson(FAVORITE_TEAM_LABELS_KEY));
  teamKeySetState = favoritesState === EMPTY_FAVORITES
    ? EMPTY_TEAM_KEY_SET
    : new Set(favoritesState.teamKeys);
};

const persistJson = (key: string, value: unknown, shouldRemove: boolean): void => {
  if (typeof window === "undefined") return;
  try {
    if (shouldRemove) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    if (process.env.NODE_ENV !== "production") console.warn(`[favorites] Failed to persist ${key}.`, error);
  }
};

const commitFavorites = (next: FavoritesStorage): void => {
  const isEmpty = next.teamKeys.length === 0;
  favoritesState = isEmpty ? EMPTY_FAVORITES : next;
  teamKeySetState = isEmpty
    ? EMPTY_TEAM_KEY_SET
    : new Set(favoritesState.teamKeys);
  persistJson(FAVORITES_STORAGE_KEY, favoritesState, isEmpty);
};

const commitTeamLabels = (next: Record<string, string>): void => {
  const isEmpty = Object.keys(next).length === 0;
  teamLabelsState = isEmpty ? EMPTY_TEAM_LABELS : next;
  persistJson(FAVORITE_TEAM_LABELS_KEY, teamLabelsState, isEmpty);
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
  if (event.key !== null && event.key !== FAVORITES_STORAGE_KEY && event.key !== FAVORITE_TEAM_LABELS_KEY) return;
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

export const getTeamLabelsSnapshot = (): Record<string, string> => {
  ensureLoaded();
  return teamLabelsState;
};
export const getTeamLabelsServerSnapshot = (): Record<string, string> => EMPTY_TEAM_LABELS;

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
  const hasTeam = teamKeySetState.has(teamKey);
  const hasLabel = Object.prototype.hasOwnProperty.call(teamLabelsState, teamKey);
  if (!hasTeam && !hasLabel) return;
  if (hasTeam) {
    commitFavorites({
      version: 1,
      teamKeys: favoritesState.teamKeys.filter((key) => key !== teamKey),
    });
  }
  if (hasLabel) {
    const nextLabels = { ...teamLabelsState };
    delete nextLabels[teamKey];
    commitTeamLabels(nextLabels);
  }
  notifyListeners(teamKey);
};

export const toggleTeamFavorite = (sport: Sport, externalTeamId: string, teamName?: string): void => {
  ensureLoaded();
  const teamKey = makeTeamKey(sport, externalTeamId);
  if (teamKeySetState.has(teamKey)) {
    removeTeamFavorite(teamKey);
    return;
  }
  const trimmedName = teamName?.trim();
  if (trimmedName) commitTeamLabels({ ...teamLabelsState, [teamKey]: trimmedName });
  commitFavorites({ version: 1, teamKeys: [...favoritesState.teamKeys, teamKey] });
  notifyListeners(teamKey);
};

export const clearAllFavorites = (): void => {
  ensureLoaded();
  commitFavorites(EMPTY_FAVORITES);
  commitTeamLabels(EMPTY_TEAM_LABELS);
  notifyListeners("*");
};
