/**
 * Local fallback catalog & mock payloads for all current cafes on Grabbit.
 * Used when NEXT_PUBLIC_API_URL is unset or the backend is unreachable,
 * and to power the /mockups brand gallery.
 */
import type { RealCafe } from '@/components/gb/cards';
import type { GrabbitOffer } from '@/components/gb/offers';
import type { BookingInfo } from '@/lib/booking';
import type { LoyaltyBalance, StampStatus } from '@/lib/loyalty';
import { withAddOns } from '@/lib/menuAddOns';
import type {
  GrabbitAvailableSlot,
  GrabbitCafe,
  GrabbitMenuAddon,
  GrabbitMenuItem,
  GrabbitMenuOptionGroup,
  GrabbitMenuVariation,
} from '@gradient365/gradient-commons';
import rawData from './mockMenusData.json';

export type MockCafeMenuItem = GrabbitMenuItem & { highly_reordered?: boolean };

export type MockCafeDetail = GrabbitCafe & {
  hours?: { day_of_week: number; opens: string; closes: string }[] | null;
  avg_rating?: number | null;
  review_count?: number;
  logo_url?: string | null;
  bio?: string | null;
  brand_color?: string | null;
  instagram_handle?: string | null;
  cooking_request_enabled?: boolean;
  legal_name?: string | null;
  fssai_number?: string | null;
  delivery_enabled?: boolean;
  cod_enabled?: boolean;
  latitude?: number | string | null;
  longitude?: number | string | null;
};

export interface MockCafeMenuPayload {
  cafe: MockCafeDetail;
  items: MockCafeMenuItem[];
  addons: GrabbitMenuAddon[];
  variations: GrabbitMenuVariation[];
  option_groups: GrabbitMenuOptionGroup[];
}

export interface MockCafeReview {
  rating: number;
  tags: string[];
  comment: string | null;
  reviewer_first_name: string;
  items: string;
  created_at: string;
}

export interface MockReviewsResponse {
  avg_rating: number | null;
  review_count: number;
  reviews: MockCafeReview[];
}

export interface MockBrandShowcase {
  key: string;
  name: string;
  tagline: string;
  areaLabel: string;
  accent: string;
  accentSoft: string;
  surface: string;
  ink: string;
  coverUrl: string;
  logoUrl?: string | null;
  instagram?: string | null;
  browseOnly?: boolean;
  customHost?: string | null;
  outlets: { slug: string; name: string; area: string; address: string }[];
  highlights: string[];
}

interface RawCatalog {
  cafeExtra: {
    bio: string | null;
    brand_color: string | null;
    instagram_handle: string | null;
    legal_name: string | null;
    fssai_number: string | null;
    dine_in_enabled: boolean | null;
    cooking_request_enabled: boolean | null;
    delivery_enabled: boolean | null;
    cod_enabled: boolean | null;
  };
  items: MockCafeMenuItem[];
  addons: GrabbitMenuAddon[];
  variations: GrabbitMenuVariation[];
  option_groups: GrabbitMenuOptionGroup[];
}

interface RawBundle {
  cafes: RealCafe[];
  catalogs: Record<string, RawCatalog>;
  offers: Record<string, (Omit<GrabbitOffer, 'ends_at'> & { ends_at?: string | null })[]>;
  reviews: Record<string, MockReviewsResponse>;
}

const DATA = rawData as unknown as RawBundle;

export const MOCK_CAFES: RealCafe[] = DATA.cafes;

export const MOCK_BRAND_SHOWCASES: MockBrandShowcase[] = [
  {
    key: 'the-ramyun-house',
    name: 'Ramyun House',
    tagline: 'Korean ramyun, Buldak spice bowls, corn dogs & imported drinks.',
    areaLabel: 'Sector 7, Rohini',
    accent: '#D83A1E',
    accentSoft: '#FCE4DE',
    surface: '#FAF4EC',
    ink: '#191412',
    coverUrl: '/cafes/the-ramyun-house-cover.jpg',
    logoUrl: '/cafes/the-ramyun-house-logo.jpg',
    instagram: 'ramyun.house.delhi',
    browseOnly: true,
    customHost: 'ramyun.letsgrabbit.com',
    outlets: [
      {
        slug: 'the-ramyun-house',
        name: 'Ramyun House - Rohini',
        area: 'Sector 7, Rohini',
        address: '1st Floor, C9/23, Pocket 9, Sector 7, Rohini, Delhi 110085',
      },
    ],
    highlights: ['44 Korean items', '5 spice tiers', 'Dine-in menu & games'],
  },
  {
    key: 'raydee',
    name: 'The Raydee Cafe',
    tagline: 'DTU campus flagship for cold coffees, shakes, snacks & quick lecture-break pickups.',
    areaLabel: 'DTU, Rohini',
    accent: '#0055D4',
    accentSoft: '#E6F0FF',
    surface: '#F8FAFC',
    ink: '#0F172A',
    coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/raydee/cover-v2.jpg',
    logoUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/raydee/logo.jpg',
    instagram: 'theraydeecafe',
    outlets: [
      {
        slug: 'raydee',
        name: 'The Raydee Cafe',
        area: 'DTU',
        address: 'Delhi Technological University, Shahbad Daulatpur Village, Rohini (Near OAT)',
      },
    ],
    highlights: ['72 menu items', '4.8★ (134 reviews)', '2 live offers'],
  },
  {
    key: 'the-naked-bowl',
    name: 'The Naked Bowl',
    tagline: 'Macro-friendly grain bowls, salads, wraps & smoothies in a custom forest-green skin.',
    areaLabel: 'Model Town 2',
    accent: '#33603F',
    accentSoft: '#D6E8D8',
    surface: '#F3EBDC',
    ink: '#0E1A12',
    coverUrl: '/cafes/the-naked-bowl-cover.jpg',
    logoUrl: '/cafes/the-naked-bowl-logo.svg',
    customHost: 'nakedbowl.letsgrabbit.com',
    outlets: [
      {
        slug: 'the-naked-bowl',
        name: 'The Naked Bowl',
        area: 'Model Town',
        address: 'Ground Floor, F-14/55, North, Model Town Phase 2, Delhi 110033',
      },
    ],
    highlights: ['22 menu items', 'Custom brand skin', '6 flavour profiles'],
  },
  {
    key: 'the-hims-cafe',
    name: 'The Hims Cafe',
    tagline: 'Mountain-inspired DTU café serving wraps, momos, burgers, pastas & iced coffee.',
    areaLabel: 'DTU, AB-4',
    accent: '#0F766E',
    accentSoft: '#CCFBF1',
    surface: '#F4FBF9',
    ink: '#0F172A',
    coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/hims/cover.jpg',
    outlets: [
      {
        slug: 'the-hims-cafe',
        name: 'The Hims Cafe',
        area: 'DTU',
        address: 'Academic Building 4, Delhi Technological University, Rohini, New Delhi 110042',
      },
    ],
    highlights: ['98 menu items', '4.7★ rated', '2 live offers'],
  },
  {
    key: 'tee-cafe',
    name: 'Tee Cafe',
    tagline: 'Clean-eating bowls, grilled proteins, artisanal chai, smoothies & breakfast plates.',
    areaLabel: 'Sector 11, Rohini',
    accent: '#B45309',
    accentSoft: '#FEF3C7',
    surface: '#FFFBF2',
    ink: '#1C1917',
    coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/tee-cafe/cover.jpg',
    outlets: [
      {
        slug: 'tee-cafe',
        name: 'Tee Cafe',
        area: 'Rohini',
        address: 'PKT 3, DDA Market, Shop No. 4, CSC-5, Block D, Sector 11, Rohini, Delhi 110085',
      },
    ],
    highlights: ['79 menu items', '5.0★ rated', 'High-protein plates'],
  },
  {
    key: 'know-your-coffee',
    name: 'Know Your Coffee',
    tagline: 'Multi-outlet specialty coffee roaster with custom syrups, iced brews & desserts.',
    areaLabel: 'DC Chowk · Sainik Vihar',
    accent: '#78350F',
    accentSoft: '#FDE68A',
    surface: '#FAF6F0',
    ink: '#1C130C',
    coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/know-your-coffee/cover.jpg',
    outlets: [
      {
        slug: 'know-your-coffee',
        name: 'Know Your Coffee - DC Chowk',
        area: 'DC Chowk',
        address: 'Shop No. 7, Deepak Plaza, DC Chowk Market, Rajapur, Sector 9, Rohini',
      },
      {
        slug: 'know-your-coffee-sainik-vihar',
        name: 'Know Your Coffee - Sainik Vihar',
        area: 'Sainik Vihar',
        address: '26, LSC Market, Sainik Vihar, Pitampura',
      },
    ],
    highlights: ['2 Delhi outlets', 'Up to 60 items', 'Custom syrup add-ons'],
  },
  {
    key: 'cookiepookie',
    name: 'CookiePookie',
    tagline: 'Four-outlet cookie, Belgian waffle, mini pancake & thick-shake destination.',
    areaLabel: '4 North/West Delhi Outlets',
    accent: '#9D174D',
    accentSoft: '#FCE7F3',
    surface: '#FFF7FA',
    ink: '#1F1219',
    coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/cookiepookie/cover-v8.jpg',
    outlets: [
      {
        slug: 'cookiepookie-ashok-vihar',
        name: 'CookiePookie - Ashok Vihar',
        area: 'Ashok Vihar',
        address: 'B-2/25, Shop No 1, Phase 2, Ashok Vihar, Opposite Police Station',
      },
      {
        slug: 'cookiepookie-rajinder-nagar',
        name: 'CookiePookie - Old Rajinder Nagar',
        area: 'Old Rajinder Nagar',
        address: '2/58, Ground Floor, Old Rajinder Nagar, Shankar Road, Karol Bagh',
      },
      {
        slug: 'cookiepookie-pitampura',
        name: 'CookiePookie - Pitampura',
        area: 'Pitampura',
        address: 'Shop No 1, Ground Floor, Shiva Enclave, Lok Vihar Red Light, Pitampura',
      },
      {
        slug: 'cookiepookie-shalimar-bagh',
        name: 'CookiePookie - Shalimar Bagh',
        area: 'Shalimar Bagh',
        address: 'Shop No 18, Anshul Plaza Market, AL Block, Opposite DL DAV School, Shalimar Bagh',
      },
    ],
    highlights: ['4 Delhi outlets', 'Up to 48 items', '1 live offer'],
  },
];

/**
 * Outlets whose dishes get their sizes and add-ons by what they are (menuAddOns), to be tried out here. They're SAMPLES, so
 * unlike the rest of this file they never stand in for an API that is set but not answering: it prices an order from the
 * cafe's real menu, and would know none of them.
 */
const MOCK_ADD_ONS = new Set(['the-hims-cafe-knowledge-park']);

export function getMockCafeMenu(slug: string): MockCafeMenuPayload | null {
  const cafeMeta = MOCK_CAFES.find((c) => c.slug === slug);
  const bundle = DATA.catalogs[slug];
  if (!cafeMeta || !bundle) return null;
  const extra = bundle.cafeExtra;
  const choices = MOCK_ADD_ONS.has(slug) && !process.env.NEXT_PUBLIC_API_URL ? withAddOns(bundle.items, bundle) : bundle;
  return {
    cafe: {
      id: cafeMeta.id,
      slug: cafeMeta.slug,
      name: cafeMeta.name,
      phone: null,
      address: cafeMeta.address ?? null,
      city: cafeMeta.city ?? null,
      opening_time: cafeMeta.opening_time ?? '09:00:00',
      closing_time: cafeMeta.closing_time ?? '23:00:00',
      is_active: true,
      image_url: cafeMeta.logo_url ?? cafeMeta.cover_url ?? null,
      cover_url: cafeMeta.cover_url ?? null,
      logo_url: cafeMeta.logo_url ?? null,
      hours: cafeMeta.hours ?? [],
      avg_rating: cafeMeta.avg_rating ?? null,
      review_count: cafeMeta.review_count ?? 0,
      latitude: cafeMeta.latitude ?? null,
      longitude: cafeMeta.longitude ?? null,
      bio: extra.bio,
      brand_color: extra.brand_color,
      instagram_handle: extra.instagram_handle,
      legal_name: extra.legal_name,
      fssai_number: extra.fssai_number,
      dine_in_enabled: extra.dine_in_enabled ?? true,
      cooking_request_enabled: extra.cooking_request_enabled ?? true,
      delivery_enabled: extra.delivery_enabled ?? false,
      cod_enabled: extra.cod_enabled ?? true,
    },
    items: bundle.items,
    addons: bundle.addons,
    variations: choices.variations,
    option_groups: choices.option_groups,
  };
}

export function getMockOffers(slug: string): GrabbitOffer[] {
  const list = DATA.offers[slug] ?? [];
  return list.map((o) => ({
    ...o,
    ends_at: o.ends_at ?? null,
  }));
}

export function getMockReviews(slug: string): MockReviewsResponse {
  return DATA.reviews[slug] ?? { avg_rating: null, review_count: 0, reviews: [] };
}

export function getMockBrandItems(slugOrBrandKey: string): MockCafeMenuItem[] {
  if (DATA.catalogs[slugOrBrandKey]) return DATA.catalogs[slugOrBrandKey].items;
  if (slugOrBrandKey === 'cookiepookie') return DATA.catalogs['cookiepookie-ashok-vihar']?.items ?? [];
  return [];
}

export function searchMockCafes(query: string): RealCafe[] {
  const q = query.trim().toLowerCase();
  if (!q) return MOCK_CAFES;
  return MOCK_CAFES.filter((c) =>
    c.name.toLowerCase().includes(q)
    || c.city?.toLowerCase().includes(q)
    || c.address?.toLowerCase().includes(q)
    || c.brand_name?.toLowerCase().includes(q)
    || c.outlet_area?.toLowerCase().includes(q),
  );
}

function haversineKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function nearbyMockCafes(lat: number, lng: number, radiusKm = 5): RealCafe[] {
  return MOCK_CAFES
    .map((c) => {
      const cLat = c.latitude != null ? Number(c.latitude) : null;
      const cLng = c.longitude != null ? Number(c.longitude) : null;
      if (cLat == null || cLng == null || !Number.isFinite(cLat) || !Number.isFinite(cLng)) return null;
      const d = haversineKm({ lat, lng }, { lat: cLat, lng: cLng });
      return d <= radiusKm ? { ...c, distanceKm: d } : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
}

export interface MockDishSearchResult {
  id: number;
  name: string;
  price: number;
  category: string;
  image_url: string | null;
  cafe_id: number;
  cafe_name: string;
  cafe_slug: string;
}

export function searchMockDishes(query: string): MockDishSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results: MockDishSearchResult[] = [];
  for (const cafe of MOCK_CAFES) {
    if (cafe.brand_slug && MOCK_CAFES.find((x) => x.brand_slug === cafe.brand_slug)?.slug !== cafe.slug) {
      continue;
    }
    const cat = DATA.catalogs[cafe.slug];
    if (!cat) continue;
    for (const item of cat.items) {
      if (
        item.name.toLowerCase().includes(q)
        || item.category.toLowerCase().includes(q)
        || item.subcategory_name?.toLowerCase().includes(q)
      ) {
        results.push({
          id: item.id,
          name: item.name,
          price: item.price,
          category: item.category,
          image_url: item.image_url,
          cafe_id: cafe.id,
          cafe_name: cafe.brand_name ?? cafe.name,
          cafe_slug: cafe.slug,
        });
      }
    }
  }
  return results.slice(0, 30);
}

const IST_OFFSET_MS = 330 * 60_000;

export function getMockSlots(slug: string, dateParam?: string | null): GrabbitAvailableSlot[] {
  const cafe = MOCK_CAFES.find((c) => c.slug === slug);
  if (!cafe) return [];

  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const fallbackDate = istNow.toISOString().slice(0, 10);
  const target = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : fallbackDate;
  const [y, mo, d] = target.split('-').map(Number);

  const nowMs = Date.now();
  const slots: GrabbitAvailableSlot[] = [];
  for (let mins = 8 * 60; mins <= 23 * 60 + 30; mins += 15) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const startMs = Date.UTC(y, mo - 1, d, h, m, 0) - IST_OFFSET_MS;
    if (startMs < nowMs) continue;
    slots.push({
      slot_start: new Date(startMs).toISOString(),
      slot_end: new Date(startMs + 15 * 60_000).toISOString(),
      available_count: 8,
      max_count: 10,
    });
  }
  return slots;
}

/**
 * Table bookings, per outlet: off, as they are live, except where a page's booking is being tried out here.
 * The Hims Cafe, Knowledge Park takes no bookings live; on here, so its landing's Book button can be tried.
 */
const MOCK_BOOKING: Record<string, BookingInfo> = {
  'the-hims-cafe-knowledge-park': {
    bookings_open: true,
    waitlist_open: true,
    max_party: 8,
    days_ahead: 6,
    timezone: 'Asia/Kolkata',
  },
};

/**
 * Coins and a stamp card, per outlet, as a guest who hasn't collected any sees them: none, as they read here
 * otherwise, except where the Rewards page's milestones are being tried out. The Hims Cafe, Knowledge Park's
 * are SAMPLES, not the cafe's own: its rewards aren't known (live, the API shows loyalty only to a logged-in
 * guest), so the page can be seen here. Like all of this file, never served where the API is set.
 */
const MOCK_LOYALTY: Record<string, { coins: LoyaltyBalance; stamps: StampStatus }> = {
  'the-hims-cafe-knowledge-park': {
    coins: {
      active: true,
      earn_pct: 5,
      redeem_value_per_point: 1,
      min_points_to_redeem: 50,
      min_order_value_to_redeem: 0,
      max_redeem_pct: 50,
      points: 0,
      lifetime_pts: 0,
    },
    stamps: {
      active: true,
      card_size: 10,
      stamps: 0,
      lifetime_stamps: 0,
      stamped_today: false,
      tiers: [
        { stamps: 3, reward_label: 'Free Iced Tea', reward_type: 'free_item', value: 0 },
        { stamps: 6, reward_label: 'Free Oreo Cheesecake', reward_type: 'free_item', value: 0 },
        { stamps: 10, reward_label: '₹150 off', reward_type: 'flat_off', value: 150 },
      ],
      next: { stamps: 3, reward_label: 'Free Iced Tea', reward_type: 'free_item', value: 0 },
    },
  },
};

/** An outlet's coins and stamp card here, by its id as the loyalty calls ask; null where it has none. */
export function getMockLoyalty(cafeId: number): { coins: LoyaltyBalance; stamps: StampStatus } | null {
  const slug = MOCK_CAFES.find((c) => c.id === cafeId)?.slug;
  return (slug && MOCK_LOYALTY[slug]) || null;
}

export function getMockBookingInfo(slug: string): BookingInfo {
  return MOCK_BOOKING[slug] ?? { bookings_open: false, waitlist_open: false, max_party: 0, days_ahead: 0, timezone: 'Asia/Kolkata' };
}

/** A day's free booking times: on the hour and the half hour, while the outlet is open (India time). */
export function getMockBookingSlots(slug: string, dateParam?: string | null): string[] {
  if (!MOCK_BOOKING[slug]?.bookings_open) return [];
  const cafe = MOCK_CAFES.find((c) => c.slug === slug);
  const opens = cafe?.opening_time?.slice(0, 5) ?? '00:00';
  const closes = cafe?.closing_time?.slice(0, 5) ?? '23:59';
  return getMockSlots(slug, dateParam)
    .map((s) => s.slot_start)
    .filter((iso) => {
      const at = new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(11, 16);
      return (at.endsWith(':00') || at.endsWith(':30')) && at >= opens && at < closes;
    });
}
