import type { CafeFlair } from '@/components/dinein/popFlair';
import type { CafePalette } from '@/components/dinein/ramyunKit';
import type { ShowcaseVibe } from '@/components/dinein/StudioShowcase';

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
  hours?: { day_of_week: number; opens: string; closes: string }[];
  wifi?: { ssid: string; password: string | null };
  /** The studio look, as The Hims Cafe wears it (lib/cafeLanding.ts), in the cafe's own colours. */
  studio?: BrowseStudio;
};

/**
 * The studio look in a browse-only cafe's own colours: the landing opens on its name and a carousel of its
 * dishes and photos, then a row into each menu section, the rest in titled sections and a footer card; its
 * places, its menu and a dish's sheet wear the same palette and flair. What it says must be true of the cafe.
 */
export type BrowseStudio = {
  palette: CafePalette;
  flair?: CafeFlair;
  /** Photos of the cafe itself, between its dishes in the carousel (its words go over the photo's foot). */
  vibes?: ShowcaseVibe[];
  /** The footer card: a photo of the cafe, its area in big type, a few short tags, and the credit line. */
  footer: { photo: string; area: string; amenities?: string[]; attribution: string };
};

const DAILY_HOURS = [1, 2, 3, 4, 5, 6, 7].map((day_of_week) => ({
  day_of_week,
  opens: '12:00:00',
  closes: '23:00:00',
}));

const BROWSE_ONLY: Record<string, BrowseCafe> = {
  'the-ramyun-house': {
    omegaSlug: 'the-ramyun-house',
    displayName: 'Ramyun House',
    logoUrl: '/cafes/the-ramyun-house-logo.jpg',
    coverUrl: '/cafes/the-ramyun-house-cover.jpg',
    brandColor: '#D83A1E',
    instagramHandle: 'ramyun.house.delhi',
    hours: DAILY_HOURS,
    // No Wi-Fi yet, so the Wi-Fi card says "Ask at the counter". To show the cafe's own network, add
    // wifi: { ssid: '<network>', password: '<password>' } (password null for an open network).
    // The user's ask (2026-12-25): its design as The Hims Cafe's. Its sign's red and its near-black (the
    // favicon's) on a white page; white reads on the red (4.6:1), and a deeper red is its text on white and grey.
    studio: {
      palette: { paper: '#FFFFFF', accent: '#D83A1E', deep: '#191412', on: '#FFFFFF', ink: '#C0331A' },
      flair: 'pop',
      // Its own photo of the room, the sign at the top: the words sit at the photo's foot, clear of it.
      vibes: [{ src: '/cafes/the-ramyun-house-cover.jpg', tag: 'Inside', title: 'Korean ramyun in Rohini', sub: '1st floor, Sector 7' }],
      footer: {
        // The shop's sign at night (the listing's logo image is this photo).
        photo: '/cafes/the-ramyun-house-logo.jpg',
        area: 'Rohini',
        amenities: ['Dine-in', 'Order at the counter', 'Korean snacks & drinks', 'Games while you wait'],
        // Its dishes' photos are stock (lib/ramyunPhotos.ts), as its menu says.
        attribution: 'Menu by Grabbit. Dish photos are for representation only.',
      },
    },
  },
};

export const isBrowseOnly = (slug: string) => slug in BROWSE_ONLY;
export const browseCafe = (slug: string): BrowseCafe | null => BROWSE_ONLY[slug] ?? null;
