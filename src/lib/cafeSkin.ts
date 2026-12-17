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
  'ramyun.letsgrabbit.com': 'the-ramyun-house',
  'ramyun.localhost': 'the-ramyun-house', // local testing only, unreachable in production
};

/** The cafe a request's Host header belongs to, ignoring any port, or null. */
export function brandSlugForHost(host: string | null | undefined): string | null {
  const name = host?.split(':')[0].trim().toLowerCase();
  return (name && BRAND_HOSTS[name]) || null;
}

/**
 * One address for a brand with several outlets, the outlet picked by the first path segment:
 * cookiepookie.letsgrabbit.com/ashok-vihar. No skin or lockdown, only a shorter way in.
 */
const OUTLET_HOSTS: Record<string, Record<string, string>> = {
  'cookiepookie.letsgrabbit.com': { 'ashok-vihar': 'cookiepookie-ashok-vihar', 'shalimar-bagh': 'cookiepookie-shalimar-bagh' },
  'cookiepookie.localhost': { 'ashok-vihar': 'cookiepookie-ashok-vihar', 'shalimar-bagh': 'cookiepookie-shalimar-bagh' }, // local testing only
};

const outletsOf = (host: string | null | undefined) => OUTLET_HOSTS[host?.split(':')[0].trim().toLowerCase() ?? ''];

/** Whether this is a brand's outlet address, the only place the new outlet landing is shown. */
export const isOutletHost = (host: string | null | undefined) => !!outletsOf(host);

/** The /<slug>/... path to serve for an outlet's short path on its brand's address, or null. */
export function outletPath(host: string | null | undefined, pathname: string): string | null {
  const outlets = outletsOf(host);
  const [, first = '', ...rest] = pathname.split('/');
  const slug = outlets && Object.hasOwn(outlets, first) ? outlets[first] : null;
  return slug && ['', slug, ...rest].join('/');
}

/** Tab / home-screen icon for a cafe's own address (replaces the Grabbit cup). */
export const BRAND_FAVICON: Record<string, { svg: string; png: string }> = {
  'the-naked-bowl': { svg: '/cafes/the-naked-bowl-favicon.svg', png: '/cafes/the-naked-bowl-favicon.png' },
  'the-ramyun-house': { svg: '/cafes/the-ramyun-house-favicon.svg', png: '/cafes/the-ramyun-house-favicon.png' },
};

/** Banner art, keyed by slug. Replaces the cover the cafe uploaded. */
export const COVER_ART: Record<string, string> = {
  // Their own collage, with the cream background recoloured to brand green.
  'the-naked-bowl': '/cafes/the-naked-bowl-cover.jpg',
  'the-ramyun-house': '/cafes/the-ramyun-house-cover.jpg',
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
  'the-ramyun-house': {
    photo: '/cafes/the-ramyun-house-cover.jpg',
    logo: '/cafes/the-ramyun-house-logo.jpg',
    area: 'Sector 7, Rohini',
    address: '1st Floor, C9/23, Pocket 9, Sector 7, Rohini, Delhi 110085',
    phone: '',
    phoneDisplay: 'Dine-in Ramyun Bar',
    amenities: ['Korean ramyun & bowls', 'Imported Korean drinks', 'Indoor seating', 'Table games'],
    fssai: '',
    mapsQuery: 'Ramyun House Sector 7 Rohini New Delhi',
  },
};

/** Sign-in screen copy and logo for a cafe's own address (replaces the Grabbit cup). */
export const BRAND_LOGIN: Record<string, { name: string; logo: string; tagline: string }> = {
  'the-naked-bowl': {
    name: 'The Naked Bowl',
    logo: '/cafes/the-naked-bowl-logo.svg',
    tagline: 'Order ahead and skip the queue.',
  },
  'the-ramyun-house': {
    name: 'Ramyun House',
    logo: '/cafes/the-ramyun-house-logo.jpg',
    tagline: 'Ramyun, snacks & Korean drinks in Rohini.',
  },
};

// Paths a cafe's own address may serve besides the cafe itself: sign-in, the legal pages the
// sign-in screen links to, and the app's own plumbing. Everything else (the Grabbit home,
// other cafes, the marketplace tabs) belongs to the main site and is sent back to the cafe.
const BRAND_SHARED_PATHS = [
  '/login', '/complete-profile', '/terms', '/privacy', '/refunds',
  // The customer's account pages (not the cafe's): served as they are, in the cafe's skin.
  '/profile', '/orders', '/favourites', '/addresses', '/offers', '/support', '/notifications', '/settings', '/coins', '/bookings',
];

// The customer pages under /<slug>/. On a cafe's own address they are reached without the cafe
// name (/cart, not /the-naked-bowl/cart): the address already says whose it is. Staff pages
// (manage) and the retired wallet stay on the main site, where their own checks apply.
const BRAND_CAFE_ROUTES = ['cart', 'order', 'table', 'dues', 'booking', 'play'];

export type BrandRoute =
  | { action: 'pass' }
  | { action: 'rewrite'; to: string }
  | { action: 'redirect'; to: string; keepSearch: boolean };

/** What to do with a request path on a cafe's own address (see BRAND_HOSTS). */
export function brandRoute(pathname: string, brand: string): BrandRoute {
  if (/\.[^/]+$/.test(pathname)) return { action: 'pass' }; // static files: images, sw.js, manifest, fonts
  const prefix = `/${brand}`;
  const home = (): BrandRoute => ({ action: 'redirect', to: '/', keepSearch: false });
  const first = (p: string) => p.split('/')[1] ?? '';

  // The long form still works, as a redirect to the clean one (old links, order messages).
  if (pathname === prefix) return { action: 'redirect', to: '/', keepSearch: true };
  if (pathname.startsWith(`${prefix}/`)) {
    const rest = pathname.slice(prefix.length);
    if (first(rest) === 'profile') return { action: 'redirect', to: '/profile', keepSearch: true };
    return BRAND_CAFE_ROUTES.includes(first(rest))
      ? { action: 'redirect', to: rest, keepSearch: true }
      : home();
  }
  if (pathname === '/') return { action: 'rewrite', to: prefix };
  if (BRAND_CAFE_ROUTES.includes(first(pathname))) return { action: 'rewrite', to: `${prefix}${pathname}` };
  if (BRAND_SHARED_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))) return { action: 'pass' };
  return home();
}
