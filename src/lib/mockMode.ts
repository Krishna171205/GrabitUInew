/**
 * Whether the local mock catalog (src/lib/mockCafes.ts) may stand in for the Grabit API
 * when NEXT_PUBLIC_API_URL is unset or the API isn't answering.
 *
 * Enabled in both development and production builds so Vercel deployments serve the same
 * mock cafes, menus, offers, and reviews as local dev.
 */
export const MOCKS_ALLOWED = true;
