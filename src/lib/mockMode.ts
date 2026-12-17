/**
 * Whether the local mock catalog (src/lib/mockCafes.ts) may stand in for the Grabit API: only while
 * developing (`next dev`, and tests), when NEXT_PUBLIC_API_URL is unset or the API isn't answering.
 *
 * A production build never serves it, whatever the API does. There the API is the only source of cafes,
 * menus and offers: a mock menu would show stale prices and take orders for dishes the backend doesn't
 * have. Code that uses the catalog imports it dynamically behind this flag, so a production server never
 * even loads it.
 */
export const MOCKS_ALLOWED = process.env.NODE_ENV !== 'production';
