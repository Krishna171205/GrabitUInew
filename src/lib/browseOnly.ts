/** Cafes whose guests explore the menu and use the page's extras (Wi-Fi, games, reviews, feedback) but do not
 *  order here. Their page data comes from Omega (GET /public/cafe/{omegaSlug}), not Grabbit, so they need no
 *  Grabbit listing. What Omega has no field for (look, Instagram, Wi-Fi) lives here.
 *  ponytail: a config map in code; move it to the cafe record when a third cafe needs it. */
export type BrowseCafe = {
  /** The outlet's public_slug in Omega. */
  omegaSlug: string;
  /** Shown instead of the Omega outlet name when that carries a suffix ("Ramyun House - Rohini"). */
  displayName?: string;
  logoUrl: string;
  coverUrl: string;
  brandColor: string;
  instagramHandle: string;
  bio?: string;
  wifi?: { ssid: string; password: string | null };
};

const BROWSE_ONLY: Record<string, BrowseCafe> = {
  'the-ramyun-house': {
    omegaSlug: 'the-ramyun-house',
    displayName: 'Ramyun House',
    logoUrl: '/cafes/the-ramyun-house-logo.jpg',
    coverUrl: '/cafes/the-ramyun-house-cover.jpg',
    brandColor: '#E4572E',
    instagramHandle: 'ramyun.house.delhi',
  },
};

export const isBrowseOnly = (slug: string) => slug in BROWSE_ONLY;
export const browseCafe = (slug: string): BrowseCafe | null => BROWSE_ONLY[slug] ?? null;
