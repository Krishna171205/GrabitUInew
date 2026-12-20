import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOCK_CAFES } from './mockCafes';

// cafeFetch, mockMode and api read the environment when they load, so each case loads them afresh.
async function load(nodeEnv: string, apiUrl: string) {
  vi.stubEnv('NODE_ENV', nodeEnv);
  vi.stubEnv('NEXT_PUBLIC_API_URL', apiUrl);
  vi.resetModules();
  return import('./cafeFetch');
}

const LIVE = [{ id: 1, slug: 'live-cafe', name: 'Live Cafe' }];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('fetchCafesOrMock', () => {
  it('returns the API’s cafes when it answers', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(LIVE)));
    const { fetchCafesOrMock } = await load('production', 'https://api.test');
    expect(await fetchCafesOrMock()).toEqual(LIVE);
  });

  describe('in production, the mock catalog stands in when the API is unavailable', () => {
    it('without the API URL: no request, returns mock cafes', async () => {
      const fetch = vi.fn();
      vi.stubGlobal('fetch', fetch);
      const { fetchCafesOrMock } = await load('production', '');
      expect(await fetchCafesOrMock()).toEqual(MOCK_CAFES);
      expect(fetch).not.toHaveBeenCalled();
    });

    it('with the API down: returns mock cafes', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
      const { fetchCafesOrMock } = await load('production', 'https://api.test');
      expect(await fetchCafesOrMock()).toEqual(MOCK_CAFES);
    });

    it('with the API failing (5xx): returns mock cafes', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'boom' }, { status: 503 })));
      const { fetchCafesOrMock } = await load('production', 'https://api.test');
      expect(await fetchCafesOrMock()).toEqual(MOCK_CAFES);
    });
  });

  describe('in development, the mock catalog stands in', () => {
    it('without the API URL', async () => {
      const { fetchCafesOrMock } = await load('development', '');
      expect(await fetchCafesOrMock()).toEqual(MOCK_CAFES);
    });

    it('with the API down', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
      const { fetchCafesOrMock } = await load('development', 'https://api.test');
      expect(await fetchCafesOrMock()).toEqual(MOCK_CAFES);
    });

    it('but not over a 4xx, which is the API’s answer', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'nope' }, { status: 403 })));
      const { fetchCafesOrMock } = await load('development', 'https://api.test');
      expect(await fetchCafesOrMock()).toEqual([]);
    });
  });
});
