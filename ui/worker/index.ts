/**
 * Cloudflare Worker for the dashboard. Static files are served by Workers
 * static assets without running this script; `wrangler.jsonc` routes only
 * `VISITOR_COUNTRY_PATH` here (`assets.run_worker_first`).
 *
 * `/geo` returns the visitor's country, which Cloudflare derives from the
 * request's IP address (`request.cf.country`), so the dashboard can open on
 * it. Only the two-letter code leaves the Worker; the IP is not exposed.
 */

import {
  normalizeVisitorCountry,
  VISITOR_COUNTRY_PATH,
} from '../utils/visitor_country/visitor_country';

/** The Worker's bindings (`wrangler.jsonc`). */
export interface WorkerEnv {
  /** Workers static assets: the built dashboard in `dist/`. */
  readonly ASSETS: { fetch(request: Request): Promise<Response> };
}

/** The subset of Cloudflare's `request.cf` properties this Worker reads. */
export type WorkerRequest = Request & { readonly cf?: { readonly country?: unknown } };

/** Builds the `/geo` response: `{"country": "FR"}`, or `null` when unknown. */
export function visitorCountryResponse(request: WorkerRequest): Response {
  return new Response(JSON.stringify({ country: normalizeVisitorCountry(request.cf?.country) }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // Per visitor: never cache in the browser or a shared cache.
      'cache-control': 'private, no-store',
    },
  });
}

export default {
  async fetch(request: WorkerRequest, env: WorkerEnv): Promise<Response> {
    if (new URL(request.url).pathname === VISITOR_COUNTRY_PATH) {
      return visitorCountryResponse(request);
    }
    return env.ASSETS.fetch(request);
  },
};
