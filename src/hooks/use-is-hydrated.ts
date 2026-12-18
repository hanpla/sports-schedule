"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = (): (() => void) => () => {};
const getClientTrue = (): boolean => true;
const getServerFalse = (): boolean => false;

/** Return true on the client after hydration and false during SSR. */
export const useIsHydrated = (): boolean =>
  useSyncExternalStore(subscribeNoop, getClientTrue, getServerFalse);
