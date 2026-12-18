export type LocalStorageStoreOptions<TSnapshot, TRaw> = {
  storageKey: string;
  defaultSnapshot: TSnapshot;
  parse: (parsedJson: unknown) => TSnapshot;
  serialize: (snapshot: TSnapshot) => TRaw | null;
  onExternalSync?: () => void;
  hasExternalListeners?: () => boolean;
  logPrefix: string;
};

export type LocalStorageStore<TSnapshot> = {
  getSnapshot: () => TSnapshot;
  getServerSnapshot: () => TSnapshot;
  subscribe: (listener: () => void) => () => void;
  setSnapshot: (next: TSnapshot, options?: { shouldNotify?: boolean }) => void;
  refreshStorageListener: () => void;
};

export const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Create a lazy, cross-tab synced localStorage external store with SSR-safe defaults. */
export const createLocalStorageStore = <TSnapshot, TRaw>(
  options: LocalStorageStoreOptions<TSnapshot, TRaw>,
): LocalStorageStore<TSnapshot> => {
  const {
    storageKey,
    defaultSnapshot,
    parse,
    serialize,
    onExternalSync,
    hasExternalListeners,
    logPrefix,
  } = options;

  const listeners = new Set<() => void>();
  let isLoaded = false;
  let isStorageListenerAttached = false;
  let snapshot = defaultSnapshot;

  const warnDev = (action: string, error: unknown): void => {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`${logPrefix} Failed to ${action} ${storageKey}.`, error);
    }
  };

  const readParsedStorage = (): unknown => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      warnDev("read", error);
      return null;
    }
  };

  const persistSnapshot = (next: TSnapshot): void => {
    if (typeof window === "undefined") return;
    const serialized = serialize(next);
    try {
      if (serialized === null) {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(storageKey, JSON.stringify(serialized));
      }
    } catch (error) {
      warnDev("persist", error);
    }
  };

  const ensureLoaded = (): void => {
    if (isLoaded || typeof window === "undefined") return;
    isLoaded = true;
    snapshot = parse(readParsedStorage());
  };

  const notifyListeners = (): void => {
    for (const listener of listeners) listener();
  };

  const handleStorageEvent = (event: StorageEvent): void => {
    if (event.key !== null && event.key !== storageKey) return;
    isLoaded = false;
    ensureLoaded();
    notifyListeners();
    onExternalSync?.();
  };

  const refreshStorageListener = (): void => {
    if (typeof window === "undefined") return;
    const hasAny = listeners.size > 0 || (hasExternalListeners?.() ?? false);
    if (hasAny && !isStorageListenerAttached) {
      window.addEventListener("storage", handleStorageEvent);
      isStorageListenerAttached = true;
    } else if (!hasAny && isStorageListenerAttached) {
      window.removeEventListener("storage", handleStorageEvent);
      isStorageListenerAttached = false;
    }
  };

  return {
    getSnapshot: () => {
      ensureLoaded();
      return snapshot;
    },
    getServerSnapshot: () => defaultSnapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      refreshStorageListener();
      return () => {
        listeners.delete(listener);
        refreshStorageListener();
      };
    },
    setSnapshot: (next, setOptions) => {
      isLoaded = true;
      snapshot = next;
      persistSnapshot(next);
      if (setOptions?.shouldNotify !== false) {
        notifyListeners();
      }
    },
    refreshStorageListener,
  };
};
