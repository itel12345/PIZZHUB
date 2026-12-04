// src/lib/client-cache.ts
//
// ONE stale-while-revalidate cache for every client-side fetch in the app
// (menu, orders, notifications, addresses, ...), built on React's own
// useSyncExternalStore, so no extra library is needed.
//
// Behaviour:
//  * Revisit a page -> the cached data renders on the very first frame and
//    is revalidated silently in the background.
//  * A loading skeleton is shown ONLY while no data exists for that key yet
//    (`isLoading`); a background refresh never shows one (`isValidating`).
//  * Concurrent callers for the same key share one request.
//  * Hydration-safe: the server snapshot is always "no data", and persisted
//    (localStorage) data is read only after mount, never during render.
//
// Privacy rules:
//  * PUBLIC data (menu) may be persisted to localStorage.
//  * PRIVATE data (orders, addresses, notifications) lives in memory ONLY
//    and its key MUST be built with privateKey(userId, ...), so one
//    account can never be served another account's entry. clearPrivateCache()
//    wipes it on login/logout/account change.

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

export interface CacheEntry<T = unknown> {
  data: T | undefined;
  error: Error | null;
  updatedAt: number;
  isValidating: boolean;
}

type Fetcher<T> = () => Promise<T>;

const EMPTY: CacheEntry = { data: undefined, error: null, updatedAt: 0, isValidating: false };

export function createResourceCache() {
  const entries = new Map<string, CacheEntry>();
  const inflight = new Map<string, Promise<void>>();
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((listener) => listener());
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  function get<T>(key: string): CacheEntry<T> | undefined {
    return entries.get(key) as CacheEntry<T> | undefined;
  }

  function set(key: string, entry: CacheEntry) {
    entries.set(key, entry);
    notify();
  }

  /** Writes data directly (optimistic updates, or hydrating from storage). */
  function setData<T>(key: string, data: T) {
    const previous = entries.get(key) ?? EMPTY;
    set(key, { ...previous, data, error: null, updatedAt: Date.now() });
  }

  /**
   * Fetches and stores. Concurrent calls for one key share a single request.
   * A failure NEVER discards data we already have.
   */
  function revalidate<T>(key: string, fetcher: Fetcher<T>): Promise<void> {
    const existing = inflight.get(key);
    if (existing) return existing;

    const previous = entries.get(key) ?? EMPTY;
    set(key, { ...previous, isValidating: true });

    const run = (async () => {
      try {
        const data = await fetcher();
        set(key, { data, error: null, updatedAt: Date.now(), isValidating: false });
      } catch (error) {
        const current = entries.get(key) ?? EMPTY;
        set(key, {
          ...current,
          error: error instanceof Error ? error : new Error(String(error)),
          isValidating: false,
        });
      } finally {
        inflight.delete(key);
      }
    })();

    inflight.set(key, run);
    return run;
  }

  /** Marks entries stale-by-removal. Prefix match, e.g. "u:42:orders". */
  function invalidate(prefix: string) {
    let changed = false;
    for (const key of [...entries.keys()]) {
      if (key.startsWith(prefix)) {
        entries.delete(key);
        changed = true;
      }
    }
    if (changed) notify();
  }

  /** Drops every private (per-user) entry. */
  function clearPrivate() {
    invalidate(PRIVATE_PREFIX);
  }

  function clearAll() {
    entries.clear();
    inflight.clear();
    notify();
  }

  return { subscribe, get, set, setData, revalidate, invalidate, clearPrivate, clearAll };
}

const PRIVATE_PREFIX = "u:";

/** Key for per-user data. Always include the user id. */
export function privateKey(userId: string, name: string): string {
  return `${PRIVATE_PREFIX}${userId}:${name}`;
}

/** Key for data that is identical for every visitor. */
export function publicKey(name: string): string {
  return `public:${name}`;
}

export const resourceCache = createResourceCache();

export interface UseResourceOptions<T> {
  /** Data younger than this is not refetched on mount. Default 30s. */
  staleMs?: number;
  /** PUBLIC data only: also keep a copy in localStorage for the next visit. */
  persistKey?: string;
  /** Validates persisted data before it is trusted. */
  validate?: (value: unknown) => value is T;
  /** Max age of persisted data. Default 24h. */
  persistMaxAgeMs?: number;
}

export interface UseResourceResult<T> {
  data: T | undefined;
  error: Error | null;
  /** No data yet (nothing cached): the ONLY time a skeleton may show. */
  isLoading: boolean;
  /** A background refresh is running (never show a skeleton for this). */
  isValidating: boolean;
  refresh: () => Promise<void>;
}

export function useCachedResource<T>(
  key: string | null,
  fetcher: Fetcher<T>,
  options: UseResourceOptions<T> = {}
): UseResourceResult<T> {
  const { staleMs = 30_000, persistKey, validate, persistMaxAgeMs = 24 * 60 * 60 * 1000 } = options;

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const entry = useSyncExternalStore(
    resourceCache.subscribe,
    () => (key ? resourceCache.get<T>(key) : undefined),
    () => undefined // server + first client render: always "no data"
  );

  useEffect(() => {
    if (!key) return;
    let cancelled = false;

    // After mount only: seed from persisted PUBLIC data so a returning
    // visitor sees content instantly.
    if (persistKey && !resourceCache.get(key)?.data) {
      const persisted = readPersisted<T>(persistKey, persistMaxAgeMs, validate);
      if (persisted !== undefined) resourceCache.setData(key, persisted);
    }

    const current = resourceCache.get(key);
    const isFresh = current?.data !== undefined && Date.now() - current.updatedAt < staleMs;
    if (!isFresh) {
      void resourceCache.revalidate(key, () => fetcherRef.current()).then(() => {
        if (cancelled || !persistKey) return;
        const latest = resourceCache.get<T>(key);
        if (latest?.data !== undefined) writePersisted(persistKey, latest.data);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [key, staleMs, persistKey, persistMaxAgeMs, validate]);

  const refresh = useCallback(async () => {
    if (!key) return;
    await resourceCache.revalidate(key, () => fetcherRef.current());
  }, [key]);

  return {
    data: entry?.data,
    error: entry?.error ?? null,
    isLoading: key !== null && entry?.data === undefined && entry?.error == null,
    isValidating: entry?.isValidating ?? false,
    refresh,
  };
}

// ── persistence for PUBLIC data ────────────────────────────────────

interface Persisted<T> {
  savedAt: number;
  data: T;
}

export function readPersisted<T>(
  storageKey: string,
  maxAgeMs: number,
  validate?: (value: unknown) => value is T,
  now: number = Date.now()
): T | undefined {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<Persisted<unknown>>;
    if (typeof parsed.savedAt !== "number" || now - parsed.savedAt > maxAgeMs) return undefined;
    if (validate && !validate(parsed.data)) return undefined;
    return parsed.data as T;
  } catch {
    return undefined;
  }
}

export function writePersisted<T>(storageKey: string, data: T): void {
  try {
    const value: Persisted<T> = { savedAt: Date.now(), data };
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the cache is an optimisation only.
  }
}
