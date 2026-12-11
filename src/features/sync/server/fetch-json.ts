import "server-only";
import type { LeagueCode } from "@/lib/db/schema";
import type { LeagueLogoUpdate } from "../types";

const DEFAULT_REQUEST_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RETRIES = 2;
const MIN_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 20_000;

export type FetchJsonWithRetryOptions = {
  url: string;
  headers: HeadersInit;
  providerLabel: string;
  pathLabel: string;
  timeoutMs?: number;
  maxRetries?: number;
};

export const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

export const parseRetryAfterMs = (
  headerValue: string | null,
  attempt: number,
): number => {
  const fallbackMs = Math.min(2_000 * (attempt + 1), MAX_RETRY_DELAY_MS);
  if (!headerValue) {
    return fallbackMs;
  }

  const numericSeconds = Number(headerValue);
  if (Number.isFinite(numericSeconds) && numericSeconds > 0) {
    return Math.min(
      Math.max(numericSeconds * 1_000, MIN_RETRY_DELAY_MS),
      MAX_RETRY_DELAY_MS,
    );
  }

  const parsedTime = Date.parse(headerValue);
  if (!Number.isNaN(parsedTime)) {
    const deltaMs = parsedTime - Date.now();
    if (deltaMs > 0) {
      return Math.min(
        Math.max(deltaMs, MIN_RETRY_DELAY_MS),
        MAX_RETRY_DELAY_MS,
      );
    }
  }

  return fallbackMs;
};

/**
 * Fetches JSON with AbortController timeout and 429 Retry-After exponential backoff.
 */
export const fetchJsonWithRetry = async ({
  url,
  headers,
  providerLabel,
  pathLabel,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
}: FetchJsonWithRetryOptions): Promise<unknown> => {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status === 429 && attempt < maxRetries) {
        const delayMs = parseRetryAfterMs(
          response.headers.get("retry-after"),
          attempt,
        );
        await sleep(delayMs);
        continue;
      }

      if (!response.ok) {
        throw new Error(
          `${providerLabel} failed (${response.status}) for ${pathLabel}`,
        );
      }

      return await response.json();
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(
          `${providerLabel} timed out after ${timeoutMs}ms for ${pathLabel}`,
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error(`${providerLabel} exceeded retry limit for ${pathLabel}`);
};

export const toLogoUpdates = (
  logoMap: Map<LeagueCode, string>,
): LeagueLogoUpdate[] => {
  return Array.from(logoMap.entries()).map(([code, logoUrl]) => ({
    code,
    logoUrl,
  }));
};
