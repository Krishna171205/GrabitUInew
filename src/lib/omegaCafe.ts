import { browseCafe } from '@/lib/browseOnly';
import { MOCK_OMEGA_RAMYUN, type OmegaCafePayload } from '@/lib/ramyunCatalog';
import type { GrabbitCafe, GrabbitMenuItem } from '@gradient365/gradient-commons';

/** Omega's public page payload for a cafe (PublicCafeController). */
type OmegaCafe = OmegaCafePayload;

// Public host of the Omega API, not a secret.
const OMEGA = process.env.OMEGA_PUBLIC_URL || 'https://api.pepperpe.com';

/** The cafe page for a browse-only slug, in the shape the menu components already take. Falls back to local Ramyun House data if Omega is unreachable. */
export async function getBrowseCafe(slug: string) {
  const conf = browseCafe(slug);
  if (!conf) return null;
  let o: OmegaCafe | null = null;
  try {
    const r = await fetch(`${OMEGA}/public/cafe/${encodeURIComponent(conf.omegaSlug)}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) o = await r.json();
  } catch {
    o = null;
  }
  if (!o && slug === 'the-ramyun-house') {
    o = MOCK_OMEGA_RAMYUN;
  }
  if (!o) return null;
  let id = 0;
  const items = o.groups.flatMap((g, gi) => g.items.map((i): GrabbitMenuItem => ({
    id: ++id, cafe_id: 0, name: i.name, description: i.description, price: i.price, mrp_price: null,
    category: 'food', image_url: i.imageUrl, is_available: true, is_bestseller: i.bestseller,
    subcategory_id: gi + 1, subcategory_name: g.name, sort_order: id, prep_time_minutes: 10,
    highly_reordered: false, is_veg: i.veg, allergens: [], dietary: [],
  } as GrabbitMenuItem)));
  const cafe = {
    id: 0, name: conf.displayName ?? o.name, slug, address: o.address, city: 'Delhi', hours: conf.hours ?? [], latitude: null, longitude: null,
    logo_url: conf.logoUrl, cover_url: conf.coverUrl, bio: conf.bio ?? null, brand_color: conf.brandColor,
    instagram_handle: conf.instagramHandle, wifi_ssid: null, wifi_password: null,
  } as unknown as GrabbitCafe;
  return { cafe, items, reviewUrl: o.reviewUrl, wifi: conf.wifi ?? null, omegaSlug: conf.omegaSlug };
}
