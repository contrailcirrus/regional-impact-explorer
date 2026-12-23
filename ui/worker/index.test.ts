import { describe, expect, it, vi } from 'vitest';
import worker, { type WorkerEnv, type WorkerRequest } from './index';

const makeRequest = (path: string, country?: unknown): WorkerRequest =>
  Object.assign(new Request(`https://regional.example${path}`), {
    cf: country === undefined ? undefined : { country },
  });

const makeEnv = () => {
  const assetResponse = new Response('asset');
  const env: WorkerEnv = { ASSETS: { fetch: vi.fn(async () => assetResponse) } };
  return { env, assetResponse };
};

describe('dashboard worker', () => {
  it("answers /geo with the visitor's country, uncached", async () => {
    const { env } = makeEnv();
    const response = await worker.fetch(makeRequest('/geo', 'NO'), env);

    expect(await response.json()).toEqual({ country: 'NO' });
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it('answers null when Cloudflare has no country', async () => {
    const { env } = makeEnv();
    for (const country of [undefined, 'XX', 'T1']) {
      const response = await worker.fetch(makeRequest('/geo', country), env);
      expect(await response.json()).toEqual({ country: null });
    }
  });

  it('serves every other path from the static assets', async () => {
    const { env, assetResponse } = makeEnv();
    expect(await worker.fetch(makeRequest('/index.html', 'NO'), env)).toBe(assetResponse);
  });
});
