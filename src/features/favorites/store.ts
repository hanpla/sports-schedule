"use client";

import type { LeagueCode, Sport } from "@/lib/db/schema";
import {
  FAVORITE_TEAM_LABELS_KEY,
  FAVORITES_STORAGE_KEY,
  favoritesStorageSchema,
  favoriteTeamLabelsSchema,
} from "./schema";
import type { FavoritesStorage } from "./types";
import { makeTeamKey } from "./utils";

export const EMPTY_FAVORITES: FavoritesStorage = {
  version: 1,
  leagueCodes: [],
  teamKeys: [],
};

export const EMPTY_TEAM_LABELS: Record<string, string> = {};

const listeners = new Set<() => void>();

let cachedFavorites: FavoritesStorage | null = null;
let cachedRawFavorites: string | null = null;
let cachedTeamLabels: Record<string, string> | null = null;
let cachedRawTeamLabels: string | null = null;
let isStorageListenerAttached = false;
let isStorageAvailable = true;

const logStorageError = (context: string, error: unknown): void => {
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[favorites] ${context}`, error);
  }
};

const notifyListeners = (): void => {
  for (const listener of listeners) {
    listener();
  }
};

const invalidateCache = (): void => {
  cachedFavorites = null;
  cachedRawFavorites = null;
  cachedTeamLabels = null;
  cachedRawTeamLabels = null;
};

const handleStorageEvent = (event: StorageEvent): void => {
  if (
    event.key !== null &&
    event.key !== FAVORITES_STORAGE_KEY &&
    event.key !== FAVORITE_TEAM_LABELS_KEY
  ) {
    return;
  }

  isStorageAvailable = true;
  invalidateCache();
  notifyListeners();
};

const readFavoritesFromStorage = (): FavoritesStorage => {
  if (typeof window === "undefined") {
    return EMPTY_FAVORITES;
  }

  if (!isStorageAvailable) {
    return cachedFavorites ?? EMPTY_FAVORITES;
  }

  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw === null) {
      cachedRawFavorites = null;
      cachedFavorites = EMPTY_FAVORITES;
      return EMPTY_FAVORITES;
    }

    if (cachedFavorites !== null && raw === cachedRawFavorites) {
      return cachedFavorites;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const parsed = favoritesStorageSchema.safeParse(parsedJson);
    if (!parsed.success) {
      cachedRawFavorites = raw;
      cachedFavorites = EMPTY_FAVORITES;
      return EMPTY_FAVORITES;
    }

    const normalized: FavoritesStorage = {
      version: 1,
      leagueCodes: Array.from(new Set(parsed.data.leagueCodes)),
      teamKeys: Array.from(new Set(parsed.data.teamKeys)),
    };

    cachedRawFavorites = raw;
    cachedFavorites = normalized;
    return normalized;
  } catch (error) {
    logStorageError("Failed to read favorites from localStorage.", error);
    cachedRawFavorites = null;
    cachedFavorites = EMPTY_FAVORITES;
    return EMPTY_FAVORITES;
  }
};

const readTeamLabelsFromStorage = (): Record<string, string> => {
  if (typeof window === "undefined") {
    return EMPTY_TEAM_LABELS;
  }

  if (!isStorageAvailable) {
    return cachedTeamLabels ?? EMPTY_TEAM_LABELS;
  }

  try {
    const raw = window.localStorage.getItem(FAVORITE_TEAM_LABELS_KEY);
    if (raw === null) {
      cachedRawTeamLabels = null;
      cachedTeamLabels = EMPTY_TEAM_LABELS;
      return EMPTY_TEAM_LABELS;
    }

    if (cachedTeamLabels !== null && raw === cachedRawTeamLabels) {
      return cachedTeamLabels;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const parsed = favoriteTeamLabelsSchema.safeParse(parsedJson);
    if (!parsed.success) {
      cachedRawTeamLabels = raw;
      cachedTeamLabels = EMPTY_TEAM_LABELS;
      return EMPTY_TEAM_LABELS;
    }

    cachedRawTeamLabels = raw;
    cachedTeamLabels = parsed.data;
    return parsed.data;
  } catch (error) {
    logStorageError("Failed to read team labels from localStorage.", error);
    cachedRawTeamLabels = null;
    cachedTeamLabels = EMPTY_TEAM_LABELS;
    return EMPTY_TEAM_LABELS;
  }
};

const writeFavorites = (next: FavoritesStorage): void => {
  const normalized: FavoritesStorage = {
    version: 1,
    leagueCodes: Array.from(new Set(next.leagueCodes)),
    teamKeys: Array.from(new Set(next.teamKeys)),
  };

  if (
    normalized.leagueCodes.length === 0 &&
    normalized.teamKeys.length === 0
  ) {
    cachedFavorites = EMPTY_FAVORITES;
    cachedRawFavorites = null;

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(FAVORITES_STORAGE_KEY);
      } catch (error) {
        isStorageAvailable = false;
        logStorageError("Failed to clear favorites in localStorage.", error);
      }
    }
    return;
  }

  const serialized = JSON.stringify(normalized);
  cachedFavorites = normalized;
  cachedRawFavorites = serialized;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, serialized);
    } catch (error) {
      isStorageAvailable = false;
      logStorageError("Failed to persist favorites in localStorage.", error);
    }
  }
};

const writeTeamLabels = (nextLabels: Record<string, string>): void => {
  const entries = Object.entries(nextLabels);
  if (entries.length === 0) {
    cachedTeamLabels = EMPTY_TEAM_LABELS;
    cachedRawTeamLabels = null;

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(FAVORITE_TEAM_LABELS_KEY);
      } catch (error) {
        isStorageAvailable = false;
        logStorageError("Failed to clear team labels in localStorage.", error);
      }
    }
    return;
  }

  const serialized = JSON.stringify(nextLabels);
  cachedTeamLabels = nextLabels;
  cachedRawTeamLabels = serialized;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAVORITE_TEAM_LABELS_KEY, serialized);
    } catch (error) {
      isStorageAvailable = false;
      logStorageError("Failed to persist team labels in localStorage.", error);
    }
  }
};

/** Subscribe to client-side favorite changes including cross-tab storage events. */
export const subscribeFavorites = (listener: () => void): (() => void) => {
  listeners.add(listener);

  if (!isStorageListenerAttached && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
    isStorageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      isStorageListenerAttached &&
      typeof window !== "undefined"
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      isStorageListenerAttached = false;
    }
  };
};

export const getFavoritesSnapshot = (): FavoritesStorage =>
  readFavoritesFromStorage();

export const getFavoritesServerSnapshot = (): FavoritesStorage =>
  EMPTY_FAVORITES;

export const getTeamLabelsSnapshot = (): Record<string, string> =>
  readTeamLabelsFromStorage();

export const getTeamLabelsServerSnapshot = (): Record<string, string> =>
  EMPTY_TEAM_LABELS;

/** Toggle a league code in favorites. */
export const toggleLeagueFavorite = (leagueCode: LeagueCode): void => {
  const current = readFavoritesFromStorage();
  const hasLeague = current.leagueCodes.includes(leagueCode);
  const leagueCodes = hasLeague
    ? current.leagueCodes.filter((code) => code !== leagueCode)
    : [...current.leagueCodes, leagueCode];

  writeFavorites({
    version: 1,
    leagueCodes,
    teamKeys: current.teamKeys,
  });
  notifyListeners();
};

/** Toggle a team in favorites and optionally cache its display name. */
export const toggleTeamFavorite = (
  sport: Sport,
  externalTeamId: string,
  teamName?: string,
): void => {
  const teamKey = makeTeamKey(sport, externalTeamId);
  const current = readFavoritesFromStorage();
  const currentLabels = readTeamLabelsFromStorage();
  const hasTeam = current.teamKeys.includes(teamKey);

  if (hasTeam) {
    const nextLabels = { ...currentLabels };
    delete nextLabels[teamKey];
    writeFavorites({
      version: 1,
      leagueCodes: current.leagueCodes,
      teamKeys: current.teamKeys.filter((key) => key !== teamKey),
    });
    writeTeamLabels(nextLabels);
    notifyListeners();
    return;
  }

  const trimmedName = teamName?.trim();
  if (trimmedName && trimmedName.length > 0) {
    writeTeamLabels({
      ...currentLabels,
      [teamKey]: trimmedName,
    });
  }

  writeFavorites({
    version: 1,
    leagueCodes: current.leagueCodes,
    teamKeys: [...current.teamKeys, teamKey],
  });
  notifyListeners();
};

/** Remove a specific league code from favorites. */
export const removeLeagueFavorite = (leagueCode: LeagueCode): void => {
  const current = readFavoritesFromStorage();
  if (!current.leagueCodes.includes(leagueCode)) {
    return;
  }

  writeFavorites({
    version: 1,
    leagueCodes: current.leagueCodes.filter((code) => code !== leagueCode),
    teamKeys: current.teamKeys,
  });
  notifyListeners();
};

/** Remove a specific team key from favorites and its cached label. */
export const removeTeamFavorite = (teamKey: string): void => {
  const current = readFavoritesFromStorage();
  const currentLabels = readTeamLabelsFromStorage();
  const hasTeam = current.teamKeys.includes(teamKey);
  const hasLabel = Object.prototype.hasOwnProperty.call(currentLabels, teamKey);

  if (!hasTeam && !hasLabel) {
    return;
  }

  if (hasTeam) {
    writeFavorites({
      version: 1,
      leagueCodes: current.leagueCodes,
      teamKeys: current.teamKeys.filter((key) => key !== teamKey),
    });
  }

  if (hasLabel) {
    const nextLabels = { ...currentLabels };
    delete nextLabels[teamKey];
    writeTeamLabels(nextLabels);
  }

  notifyListeners();
};

/** Remove all saved leagues, teams, and cached team labels. */
export const clearAllFavorites = (): void => {
  writeFavorites(EMPTY_FAVORITES);
  writeTeamLabels(EMPTY_TEAM_LABELS);
  notifyListeners();
};
