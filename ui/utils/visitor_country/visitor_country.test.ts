import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  lookupVisitorCountry,
  normalizeVisitorCountry,
  resetVisitorCountryLookupForTesting,
  VISITOR_COUNTRY_PATH,
} from './visitor_country';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('normalizeVisitorCountry', () => {
  it('accepts two-letter codes, upper-cased', () => {
    expect(normalizeVisitorCountry('FR')).toBe('FR');
    expect(normalizeVisitorCountry(' gb ')).toBe('GB');
  });

  it("rejects missing, malformed and Cloudflare's non-country codes", () => {
    for (const value of [undefined, null, '', 'FRA', 'F1', 42, 'XX', 'T1']) {
      expect(normalizeVisitorCountry(value)).toBeNull();
    }
  });
});

describe('lookupVisitorCountry', () => {
  afterEach(() => {
    resetVisitorCountryLookupForTesting();
    vi.useRealTimers();
  });

  it('returns the Worker country and asks only once per page load', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ country: 'de' }));

    expect(await lookupVisitorCountry(fetchImpl)).toBe('DE');
    expect(await lookupVisitorCountry(fetchImpl)).toBe('DE');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      VISITOR_COUNTRY_PATH,
      expect.objectContaining({ cache: 'no-store' })
    );
  });

  it('returns null for an unknown country or an error status', async () => {
    expect(await lookupVisitorCountry(async () => jsonResponse({ country: null }))).toBeNull();
    resetVisitorCountryLookupForTesting();
    expect(await lookupVisitorCountry(async () => jsonResponse({}, 500))).toBeNull();
  });

  it('returns null when /geo is not the Worker (dev server serves index.html)', async () => {
    const html = async () =>
      new Response('<!DOCTYPE html><html></html>', { headers: { 'content-type': 'text/html' } });
    expect(await lookupVisitorCountry(html)).toBeNull();
    resetVisitorCountryLookupForTesting();
    expect(
      await lookupVisitorCountry(async () => {
        throw new TypeError('Failed to fetch');
      })
    ).toBeNull();
  });

  it('gives up after the timeout', async () => {
    vi.useFakeTimers();
    const never = (_input: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError')));
      });

    const result = lookupVisitorCountry(never, 1500);
    await vi.advanceTimersByTimeAsync(1500);
    expect(await result).toBeNull();
  });
});
