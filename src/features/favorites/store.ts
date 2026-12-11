"use client";

import { LEAGUE_CODES } from "@/features/matches/constants";
import type { LeagueCode, Sport } from "@/lib/db/schema";
import type { FavoritesStorage } from "./types";
import { makeTeamKey } from "./utils";

export const FAVORITES_STORAGE_KEY = "sports-schedule:favorites:v1";
export const FAVORITE_TEAM_LABELS_KEY = "sports-schedule:favorite-team-labels:v1";

export const EMPTY_FAVORITES: FavoritesStorage = { version: 1, leagueCodes: [], teamKeys: [] };
export const EMPTY_TEAM_LABELS: Record<string, string> = {};

export type FavoriteSets = {
  leagueSet: ReadonlySet<LeagueCode>;
  teamKeySet: ReadonlySet<string>;
};

const EMPTY_SETS: FavoriteSets = { leagueSet: new Set<LeagueCode>(), teamKeySet: new Set<string>() };
const VALID_LEAGUE_SET: ReadonlySet<string> = new Set(LEAGUE_CODES);
const listeners = new Set<() => void>();
const keyListeners = new Map<string, Set<() => void>>();

let isLoaded = false;
let isStorageListenerAttached = false;
let totalKeyListenerCount = 0;
let favoritesState: FavoritesStorage = EMPTY_FAVORITES;
let teamLabelsState: Record<string, string> = EMPTY_TEAM_LABELS;
let setsState: FavoriteSets = EMPTY_SETS;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLeagueCode = (value: unknown): value is LeagueCode =>
  typeof value === "string" && VALID_LEAGUE_SET.has(value);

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
  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.leagueCodes) || !Array.isArray(parsed.teamKeys)) {
    return EMPTY_FAVORITES;
  }
  const leagueCodes = Array.from(new Set(parsed.leagueCodes.filter(isLeagueCode)));
  const teamKeys = Array.from(new Set(parsed.teamKeys.filter((v): v is string => typeof v === "string")));
  return leagueCodes.length === 0 && teamKeys.length === 0 ? EMPTY_FAVORITES : { version: 1, leagueCodes, teamKeys };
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
  setsState = favoritesState === EMPTY_FAVORITES
    ? EMPTY_SETS
    : { leagueSet: new Set(favoritesState.leagueCodes), teamKeySet: new Set(favoritesState.teamKeys) };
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
  const isEmpty = next.leagueCodes.length === 0 && next.teamKeys.length === 0;
  favoritesState = isEmpty ? EMPTY_FAVORITES : next;
  setsState = isEmpty
    ? EMPTY_SETS
    : { leagueSet: new Set(favoritesState.leagueCodes), teamKeySet: new Set(favoritesState.teamKeys) };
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

export const getFavoriteSets = (): FavoriteSets => {
  ensureLoaded();
  return setsState;
};

export const isFavoriteKeyActive = (key: string): boolean => {
  ensureLoaded();
  if (key.startsWith("league:")) {
    const code = key.slice(7);
    return isLeagueCode(code) && setsState.leagueSet.has(code);
  }
  return key.startsWith("team:") && setsState.teamKeySet.has(key.slice(5));
};

export const removeLeagueFavorite = (leagueCode: LeagueCode): void => {
  ensureLoaded();
  if (!setsState.leagueSet.has(leagueCode)) return;
  commitFavorites({
    version: 1,
    leagueCodes: favoritesState.leagueCodes.filter((code) => code !== leagueCode),
    teamKeys: favoritesState.teamKeys,
  });
  notifyListeners(`league:${leagueCode}`);
};

export const toggleLeagueFavorite = (leagueCode: LeagueCode): void => {
  ensureLoaded();
  if (setsState.leagueSet.has(leagueCode)) {
    removeLeagueFavorite(leagueCode);
    return;
  }
  commitFavorites({
    version: 1,
    leagueCodes: [...favoritesState.leagueCodes, leagueCode],
    teamKeys: favoritesState.teamKeys,
  });
  notifyListeners(`league:${leagueCode}`);
};

export const removeTeamFavorite = (teamKey: string): void => {
  ensureLoaded();
  const hasTeam = setsState.teamKeySet.has(teamKey);
  const hasLabel = Object.prototype.hasOwnProperty.call(teamLabelsState, teamKey);
  if (!hasTeam && !hasLabel) return;
  if (hasTeam) {
    commitFavorites({
      version: 1,
      leagueCodes: favoritesState.leagueCodes,
      teamKeys: favoritesState.teamKeys.filter((key) => key !== teamKey),
    });
  }
  if (hasLabel) {
    const nextLabels = { ...teamLabelsState };
    delete nextLabels[teamKey];
    commitTeamLabels(nextLabels);
  }
  notifyListeners(`team:${teamKey}`);
};

export const toggleTeamFavorite = (sport: Sport, externalTeamId: string, teamName?: string): void => {
  ensureLoaded();
  const teamKey = makeTeamKey(sport, externalTeamId);
  if (setsState.teamKeySet.has(teamKey)) {
    removeTeamFavorite(teamKey);
    return;
  }
  const trimmedName = teamName?.trim();
  if (trimmedName) commitTeamLabels({ ...teamLabelsState, [teamKey]: trimmedName });
  commitFavorites({ version: 1, leagueCodes: favoritesState.leagueCodes, teamKeys: [...favoritesState.teamKeys, teamKey] });
  notifyListeners(`team:${teamKey}`);
};

export const clearAllFavorites = (): void => {
  ensureLoaded();
  commitFavorites(EMPTY_FAVORITES);
  commitTeamLabels(EMPTY_TEAM_LABELS);
  notifyListeners("*");
};
