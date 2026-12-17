import { apiJson, apiJsonOr, ApiError } from '@/lib/api';
import { MOCKS_ALLOWED } from '@/lib/mockMode';
import type { RealCafe } from '@/components/gb/cards';

/** The mock catalog's cafes where mocks are allowed (see mockMode); none in production. */
async function mockCafesOrNone(): Promise<RealCafe[]> {
  if (!MOCKS_ALLOWED) return [];
  return (await import('@/lib/mockCafes')).MOCK_CAFES;
}

// Fetched fresh per cafe (not cached with the list), so an "Open now" / "Closed" badge renders correct on
// first paint, with no client-side flip after mount.
async function fetchCafeStatus(slug: string): Promise<{ acceptingOrders: boolean; reopensAt: string | null } | undefined> {
  const d = await apiJsonOr<{ acceptingOrders?: boolean; reopensAt?: string | null } | null>(
    `/api/grabit/cafes/${slug}/status`,
    null,
    { cache: 'no-store' },
  );
  if (!d) return undefined;
  return { acceptingOrders: d.acceptingOrders !== false, reopensAt: d.reopensAt ?? null };
}

/**
 * The live cafes from the Grabit API, with each one's open/closed status when `withStatus` (fetched
 * uncached, so it makes the page dynamic).
 *
 * In development the mock catalog stands in when NEXT_PUBLIC_API_URL is unset or the API is down. In
 * production those give an empty list instead, never mock cafes. Without the URL no request is made at
 * all (apiJson throws first): during `next build`, where CI leaves it unset, a fetch to
 * "undefined/api/..." never settles.
 */
export async function fetchCafesOrMock(withStatus = false): Promise<RealCafe[]> {
  if (!process.env.NEXT_PUBLIC_API_URL) return mockCafesOrNone();
  try {
    const cafes = await apiJson<RealCafe[]>('/api/grabit/cafes', { next: { revalidate: 300 } });
    if (!withStatus) return cafes;
    const statuses = await Promise.all(cafes.map((c) => fetchCafeStatus(c.slug)));
    return cafes.map((c, i) => ({
      ...c,
      acceptingOrders: statuses[i]?.acceptingOrders,
      reopensAt: statuses[i]?.reopensAt ?? null,
    }));
  } catch (e) {
    // A 4xx is the API's answer; only an API that isn't answering (no response, 5xx) gets the mocks.
    if (e instanceof ApiError && e.status !== 0 && e.status < 500) return [];
    return mockCafesOrNone();
  }
}
