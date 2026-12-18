"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import type { Sport } from "@/lib/db/schema";
import {
  DEFAULT_HOME_SECTION_PREFERENCES,
  getHomeSectionServerSnapshot,
  getHomeSectionSnapshot,
  moveHomeSport,
  resetHomeSectionPreferences,
  subscribeHomeSectionPreferences,
  toggleHomeFeaturedVisibility,
  toggleHomeSportVisibility,
} from "../store";

/** Subscribe to client localStorage home sport section preferences with hydration-safe SSR defaults. */
export const useHomeSectionPreferences = () => {
  const { preferences, hiddenSportSet, visibleSports } = useSyncExternalStore(
    subscribeHomeSectionPreferences,
    getHomeSectionSnapshot,
    getHomeSectionServerSnapshot,
  );
  const isHydrated = useIsHydrated();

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
