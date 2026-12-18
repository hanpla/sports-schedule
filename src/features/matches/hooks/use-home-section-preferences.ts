"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Sport } from "@/lib/db/schema";
import {
  DEFAULT_HOME_SECTION_PREFERENCES,
  getHiddenSportSetServerSnapshot,
  getHiddenSportSetSnapshot,
  getHomeSectionPreferencesServerSnapshot,
  getHomeSectionPreferencesSnapshot,
  moveHomeSport,
  resetHomeSectionPreferences,
  subscribeHomeSectionPreferences,
  toggleHomeFeaturedVisibility,
  toggleHomeSportVisibility,
} from "../store";

const subscribeHydrationNoop = (): (() => void) => () => {};
const getHydratedClientSnapshot = (): boolean => true;
const getHydratedServerSnapshot = (): boolean => false;

/** Subscribe to client localStorage home sport section preferences with hydration-safe SSR defaults. */
export const useHomeSectionPreferences = () => {
  const preferences = useSyncExternalStore(
    subscribeHomeSectionPreferences,
    getHomeSectionPreferencesSnapshot,
    getHomeSectionPreferencesServerSnapshot,
  );

  const hiddenSportSet = useSyncExternalStore(
    subscribeHomeSectionPreferences,
    getHiddenSportSetSnapshot,
    getHiddenSportSetServerSnapshot,
  );

  const isHydrated = useSyncExternalStore(
    subscribeHydrationNoop,
    getHydratedClientSnapshot,
    getHydratedServerSnapshot,
  );

  const visibleSports = useMemo(
    () => preferences.order.filter((sport) => !hiddenSportSet.has(sport)),
    [preferences.order, hiddenSportSet],
  );

  const isSportVisible = useCallback(
    (sport: Sport): boolean => !hiddenSportSet.has(sport),
    [hiddenSportSet],
  );

  return {
    preferences,
    order: preferences.order,
    hiddenSportSet,
    visibleSports,
    visibleCount: visibleSports.length,
    hiddenCount: hiddenSportSet.size,
    isHydrated,
    isCustomized: preferences !== DEFAULT_HOME_SECTION_PREFERENCES,
    shouldShowFeatured: preferences.shouldShowFeatured,
    isSportVisible,
    toggleSportVisibility: toggleHomeSportVisibility,
    toggleFeaturedVisibility: toggleHomeFeaturedVisibility,
    moveSport: moveHomeSport,
    resetPreferences: resetHomeSectionPreferences,
  };
};
