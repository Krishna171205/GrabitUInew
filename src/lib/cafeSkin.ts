/**
 * Per-cafe branding, keyed by slug. A cafe's skin (colours in globals.css, the
 * `.gb-app[data-cafe="<slug>"]` block, plus the banner and Find us block below) is shown
 * only on that cafe's own addresses, see BRAND_HOSTS. The same cafe at its normal
 * /<slug> address on the main site keeps the standard Grabit look.
 */

/** Hostname to cafe slug. Add the letsgrabbit.com pair too, so moving over needs no code. */
export const BRAND_HOSTS: Record<string, string> = {
  'order.nakedbowl.grabit365.com': 'the-naked-bowl',
  'nakedbowl.grabit365.com': 'the-naked-bowl',
  'order.nakedbowl.letsgrabbit.com': 'the-naked-bowl',
  'nakedbowl.letsgrabbit.com': 'the-naked-bowl',
  'nakedbowl.localhost': 'the-naked-bowl', // local testing only, unreachable in production
};

/** The cafe a request's Host header belongs to, ignoring any port, or null. */
export function brandSlugForHost(host: string | null | undefined): string | null {
  const name = host?.split(':')[0].trim().toLowerCase();
  return (name && BRAND_HOSTS[name]) || null;
}

/** Banner art, keyed by slug. Replaces the cover the cafe uploaded. */
export const COVER_ART: Record<string, string> = {
  // Their own collage, with the cream background recoloured to brand green.
  'the-naked-bowl': '/cafes/the-naked-bowl-cover.jpg',
};

export type FindUs = {
  photo: string;
  logo: string;
  area: string;
  address: string;
  phone: string;
  phoneDisplay: string;
  amenities: string[];
  fssai: string;
  mapsQuery: string;
};

/** "Find us" block at the bottom of the cafe page, for cafes that supply one. */
export const FIND_US: Record<string, FindUs> = {
  'the-naked-bowl': {
    photo: '/cafes/the-naked-bowl-storefront.jpg',
    logo: '/cafes/the-naked-bowl-logo.svg',
    area: 'Model Town 2',
    address: 'F-14/55, Ground Floor, 2nd Main Road, Model Town Phase 2, Block H, New Delhi 110009',
    phone: '+918076362126',
    phoneDisplay: '+91 80763 62126',
    amenities: ['Indoor seating', 'Free wifi', 'Halal for meat', 'Reservations'],
    fssai: '23326005002987',
    mapsQuery: 'The Naked Bowl Model Town 2 New Delhi',
  },
};

/** Sign-in screen copy and logo for a cafe's own address (replaces the Grabbit cup). */
export const BRAND_LOGIN: Record<string, { name: string; logo: string; tagline: string }> = {
  'the-naked-bowl': {
    name: 'The Naked Bowl',
    logo: '/cafes/the-naked-bowl-logo.svg',
    tagline: 'Order ahead and skip the queue.',
  },
};

// Paths a cafe's own address may serve besides the cafe itself: sign-in, the legal pages the
// sign-in screen links to, and the app's own plumbing. Everything else (the Grabbit home,
// other cafes, the marketplace tabs) belongs to the main site and is sent back to the cafe.
const BRAND_SHARED_PATHS = ['/login', '/complete-profile', '/terms', '/privacy', '/refunds'];

export function isBrandPathAllowed(pathname: string, brand: string): boolean {
  if (/\.[^/]+$/.test(pathname)) return true; // static files: images, sw.js, manifest, fonts
  if (pathname === `/${brand}` || pathname.startsWith(`/${brand}/`)) return true;
  return BRAND_SHARED_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`));
}
