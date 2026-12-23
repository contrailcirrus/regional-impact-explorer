/**
 * The visitor's country as Cloudflare sees it, from the dashboard Worker's
 * `/geo` endpoint (`worker/index.ts`). Used to pick the initial country; the
 * browser-locale guess (`guessUserCountry`) is the fallback.
 */

/** Same-origin path the Worker answers with `{"country": "FR" | null}`. */
export const VISITOR_COUNTRY_PATH = '/geo';

/**
 * How long the dashboard waits for `/geo` before falling back to the locale.
 * It runs alongside the `/years` request the dashboard already waits for, so
 * normally it adds no delay.
 */
export const VISITOR_COUNTRY_TIMEOUT_MS = 1500;

/**
 * Cloudflare country codes that are not countries: `XX` (unknown) and `T1`
 * (Tor exit node).
 */
const NON_COUNTRY_CODES: ReadonlySet<string> = new Set(['XX', 'T1']);

/**
 * Returns `country` as an upper-case ISO 3166-1 alpha-2 code, or null when it
 * is missing, malformed or one of Cloudflare's non-country codes.
 */
export function normalizeVisitorCountry(country: unknown): string | null {
  if (typeof country !== 'string') return null;
  const code = country.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || NON_COUNTRY_CODES.has(code)) return null;
  return code;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

let lookup: Promise<string | null> | null = null;

/**
 * Asks `/geo` for the visitor's country, once per page load. Resolves to null
 * (never rejects) when there is no answer within `timeoutMs`: e.g. on the Vite
 * dev server, which has no Worker and serves `index.html` for `/geo`.
 */
export function lookupVisitorCountry(
  fetchImpl: FetchLike = (input, init) => fetch(input, init),
  timeoutMs: number = VISITOR_COUNTRY_TIMEOUT_MS
): Promise<string | null> {
  lookup ??= (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(VISITOR_COUNTRY_PATH, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const body: unknown = await response.json();
      return typeof body === 'object' && body !== null
        ? normalizeVisitorCountry((body as { country?: unknown }).country)
        : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();
  return lookup;
}

/** Forgets the memoized lookup so each test starts fresh. */
export function resetVisitorCountryLookupForTesting(): void {
  lookup = null;
}
