"use client";

import type { Sport } from "@/lib/db/schema";
import { createLocalStorageStore, isPlainRecord } from "@/lib/local-storage-store";
import { SPORT_CODES } from "@/lib/sports";
import type { HomeSectionDirection, HomeSectionPreferences } from "./types";

export const HOME_SECTIONS_STORAGE_KEY = "sports-schedule:home-sections:v1";

export const DEFAULT_HOME_SECTION_PREFERENCES: HomeSectionPreferences = {
  version: 1,
  order: [...SPORT_CODES],
  hiddenSports: [],
  shouldShowFeatured: true,
};

export type HomeSectionSnapshot = {
  preferences: HomeSectionPreferences;
  hiddenSportSet: ReadonlySet<Sport>;
  visibleSports: Sport[];
};

const EMPTY_HIDDEN_SPORT_SET: ReadonlySet<Sport> = new Set<Sport>();
const VALID_SPORT_SET: ReadonlySet<string> = new Set(SPORT_CODES);
const DEFAULT_SNAPSHOT: HomeSectionSnapshot = {
  preferences: DEFAULT_HOME_SECTION_PREFERENCES,
  hiddenSportSet: EMPTY_HIDDEN_SPORT_SET,
  visibleSports: [...SPORT_CODES],
};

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

const parseHomeSectionSnapshot = (parsed: unknown): HomeSectionSnapshot => {
  if (
    !isPlainRecord(parsed) ||
    parsed.version !== 1 ||
    !Array.isArray(parsed.order) ||
    !Array.isArray(parsed.hiddenSports)
  ) {
    return DEFAULT_SNAPSHOT;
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
    typeof parsed.shouldShowFeatured === "boolean" ? parsed.shouldShowFeatured : true;

  if (isDefaultPreferences(order, hiddenSports, shouldShowFeatured)) {
    return DEFAULT_SNAPSHOT;
  }

  const hiddenSportSet: ReadonlySet<Sport> =
    hiddenSports.length === 0 ? EMPTY_HIDDEN_SPORT_SET : new Set(hiddenSports);
  return {
    preferences: { version: 1, order, hiddenSports, shouldShowFeatured },
    hiddenSportSet,
    visibleSports: order.filter((sport) => !hiddenSportSet.has(sport)),
  };
};

const store = createLocalStorageStore<HomeSectionSnapshot, HomeSectionPreferences>({
  storageKey: HOME_SECTIONS_STORAGE_KEY,
  defaultSnapshot: DEFAULT_SNAPSHOT,
  parse: parseHomeSectionSnapshot,
  serialize: (snapshot) => (snapshot === DEFAULT_SNAPSHOT ? null : snapshot.preferences),
  logPrefix: "[home-sections]",
});

export const subscribeHomeSectionPreferences = store.subscribe;
export const getHomeSectionSnapshot = store.getSnapshot;
export const getHomeSectionServerSnapshot = store.getServerSnapshot;

const updatePreferences = (
  patch: Partial<Pick<HomeSectionPreferences, "order" | "hiddenSports" | "shouldShowFeatured">>,
): void => {
  const { preferences } = store.getSnapshot();
  store.setSnapshot(parseHomeSectionSnapshot({ ...preferences, ...patch }));
};

export const toggleHomeSportVisibility = (sport: Sport): void => {
  const { preferences, hiddenSportSet, visibleSports } = store.getSnapshot();
  if (hiddenSportSet.has(sport)) {
    updatePreferences({
      hiddenSports: preferences.hiddenSports.filter((item) => item !== sport),
    });
    return;
  }
  if (visibleSports.length <= 1) return;

  updatePreferences({ hiddenSports: [...preferences.hiddenSports, sport] });
};

export const toggleHomeFeaturedVisibility = (): void => {
  updatePreferences({ shouldShowFeatured: !store.getSnapshot().preferences.shouldShowFeatured });
};

export const moveHomeSport = (sport: Sport, direction: HomeSectionDirection): void => {
  const { preferences } = store.getSnapshot();
  const index = preferences.order.indexOf(sport);
  if (index === -1) return;

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= preferences.order.length) return;

  const nextOrder = [...preferences.order];
  const current = nextOrder[index];
  const target = nextOrder[targetIndex];
  if (!current || !target) return;

  nextOrder[index] = target;
  nextOrder[targetIndex] = current;
  updatePreferences({ order: nextOrder });
};

export const resetHomeSectionPreferences = (): void => {
  const current = store.getSnapshot();
  store.setSnapshot(DEFAULT_SNAPSHOT, { shouldNotify: current !== DEFAULT_SNAPSHOT });
};
