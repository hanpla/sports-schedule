"use client";

import type { Sport } from "@/lib/db/schema";
import { SPORT_CODES } from "@/lib/sports";
import type { HomeSectionDirection, HomeSectionPreferences } from "./types";

export const HOME_SECTIONS_STORAGE_KEY = "sports-schedule:home-sections:v1";

export const DEFAULT_HOME_SECTION_PREFERENCES: HomeSectionPreferences = {
  version: 1,
  order: [...SPORT_CODES],
  hiddenSports: [],
  shouldShowFeatured: true,
};

const EMPTY_HIDDEN_SPORT_SET: ReadonlySet<Sport> = new Set<Sport>();
const VALID_SPORT_SET: ReadonlySet<string> = new Set(SPORT_CODES);
const listeners = new Set<() => void>();

let isLoaded = false;
let isStorageListenerAttached = false;
let preferencesState: HomeSectionPreferences = DEFAULT_HOME_SECTION_PREFERENCES;
let hiddenSportSetState: ReadonlySet<Sport> = EMPTY_HIDDEN_SPORT_SET;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSport = (value: unknown): value is Sport =>
  typeof value === "string" && VALID_SPORT_SET.has(value);

const isDefaultPreferences = (
  order: readonly Sport[],
  hiddenSports: readonly Sport[],
  shouldShowFeatured: boolean,
): boolean =>
  shouldShowFeatured &&
  hiddenSports.length === 0 &&
  order.length === SPORT_CODES.length &&
  order.every((sport, idx) => sport === SPORT_CODES[idx]);

const safeReadJson = (storageKey: string): unknown => {
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[home-sections] Failed to read ${storageKey}.`, error);
    }
    return null;
  }
};

const persistJson = (key: string, value: unknown, shouldRemove: boolean): void => {
  if (typeof window === "undefined") return;
  try {
    if (shouldRemove) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[home-sections] Failed to persist ${key}.`, error);
    }
  }
};

const parseHomeSectionPreferences = (parsed: unknown): HomeSectionPreferences => {
  if (
    !isRecord(parsed) ||
    parsed.version !== 1 ||
    !Array.isArray(parsed.order) ||
    !Array.isArray(parsed.hiddenSports)
  ) {
    return DEFAULT_HOME_SECTION_PREFERENCES;
  }

  const seenOrder = new Set<Sport>();
  const order: Sport[] = [];
  for (const item of parsed.order) {
    if (isSport(item) && !seenOrder.has(item)) {
      seenOrder.add(item);
      order.push(item);
    }
  }
  for (const sport of SPORT_CODES) {
    if (!seenOrder.has(sport)) {
      seenOrder.add(sport);
      order.push(sport);
    }
  }

  let hiddenSports = Array.from(new Set(parsed.hiddenSports.filter(isSport)));
  const firstSport = order[0];
  if (hiddenSports.length >= order.length && order.length > 0 && firstSport) {
    hiddenSports = hiddenSports.filter((sport) => sport !== firstSport);
  }

  const shouldShowFeatured =
    typeof parsed.shouldShowFeatured === "boolean"
      ? parsed.shouldShowFeatured
      : true;

  if (isDefaultPreferences(order, hiddenSports, shouldShowFeatured)) {
    return DEFAULT_HOME_SECTION_PREFERENCES;
  }

  return { version: 1, order, hiddenSports, shouldShowFeatured };
};

const ensureLoaded = (): void => {
  if (isLoaded || typeof window === "undefined") return;
  isLoaded = true;
  preferencesState = parseHomeSectionPreferences(safeReadJson(HOME_SECTIONS_STORAGE_KEY));
  hiddenSportSetState =
    preferencesState.hiddenSports.length === 0
      ? EMPTY_HIDDEN_SPORT_SET
      : new Set(preferencesState.hiddenSports);
};

const commitPreferences = (next: HomeSectionPreferences): void => {
  const normalized = parseHomeSectionPreferences(next);
  const isDefault = normalized === DEFAULT_HOME_SECTION_PREFERENCES;
  preferencesState = isDefault ? DEFAULT_HOME_SECTION_PREFERENCES : normalized;
  hiddenSportSetState =
    isDefault || normalized.hiddenSports.length === 0
      ? EMPTY_HIDDEN_SPORT_SET
      : new Set(normalized.hiddenSports);
  persistJson(HOME_SECTIONS_STORAGE_KEY, preferencesState, isDefault);
};

const notifyListeners = (): void => {
  for (const listener of listeners) listener();
};

const handleStorageEvent = (event: StorageEvent): void => {
  if (event.key !== null && event.key !== HOME_SECTIONS_STORAGE_KEY) return;
  isLoaded = false;
  ensureLoaded();
  notifyListeners();
};

const updateStorageListener = (): void => {
  if (typeof window === "undefined") return;
  const hasAny = listeners.size > 0;
  if (hasAny && !isStorageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    isStorageListenerAttached = true;
  } else if (!hasAny && isStorageListenerAttached) {
    window.removeEventListener("storage", handleStorageEvent);
    isStorageListenerAttached = false;
  }
};

export const subscribeHomeSectionPreferences = (listener: () => void): (() => void) => {
  listeners.add(listener);
  updateStorageListener();
  return () => {
    listeners.delete(listener);
    updateStorageListener();
  };
};

export const getHomeSectionPreferencesSnapshot = (): HomeSectionPreferences => {
  ensureLoaded();
  return preferencesState;
};

export const getHomeSectionPreferencesServerSnapshot = (): HomeSectionPreferences =>
  DEFAULT_HOME_SECTION_PREFERENCES;

export const getHiddenSportSetSnapshot = (): ReadonlySet<Sport> => {
  ensureLoaded();
  return hiddenSportSetState;
};

export const getHiddenSportSetServerSnapshot = (): ReadonlySet<Sport> => EMPTY_HIDDEN_SPORT_SET;

export const toggleHomeSportVisibility = (sport: Sport): void => {
  ensureLoaded();
  if (hiddenSportSetState.has(sport)) {
    commitPreferences({
      version: 1,
      order: preferencesState.order,
      hiddenSports: preferencesState.hiddenSports.filter((item) => item !== sport),
      shouldShowFeatured: preferencesState.shouldShowFeatured,
    });
    notifyListeners();
    return;
  }

  const visibleCount = preferencesState.order.length - hiddenSportSetState.size;
  if (visibleCount <= 1) return;

  commitPreferences({
    version: 1,
    order: preferencesState.order,
    hiddenSports: [...preferencesState.hiddenSports, sport],
    shouldShowFeatured: preferencesState.shouldShowFeatured,
  });
  notifyListeners();
};

export const toggleHomeFeaturedVisibility = (): void => {
  ensureLoaded();
  commitPreferences({
    version: 1,
    order: preferencesState.order,
    hiddenSports: preferencesState.hiddenSports,
    shouldShowFeatured: !preferencesState.shouldShowFeatured,
  });
  notifyListeners();
};

export const moveHomeSport = (sport: Sport, direction: HomeSectionDirection): void => {
  ensureLoaded();
  const index = preferencesState.order.indexOf(sport);
  if (index === -1) return;

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= preferencesState.order.length) return;

  const nextOrder = [...preferencesState.order];
  const current = nextOrder[index];
  const target = nextOrder[targetIndex];
  if (!current || !target) return;

  nextOrder[index] = target;
  nextOrder[targetIndex] = current;

  commitPreferences({
    version: 1,
    order: nextOrder,
    hiddenSports: preferencesState.hiddenSports,
    shouldShowFeatured: preferencesState.shouldShowFeatured,
  });
  notifyListeners();
};

export const resetHomeSectionPreferences = (): void => {
  ensureLoaded();
  const didChange = preferencesState !== DEFAULT_HOME_SECTION_PREFERENCES;
  commitPreferences(DEFAULT_HOME_SECTION_PREFERENCES);
  if (didChange) {
    notifyListeners();
  }
};
