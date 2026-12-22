import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { MS, NavSpacer } from '@/components/gb/kit';
import { ItemCard, CategoryCircle, type RealCafe } from '@/components/gb/cards';
import { CafesNearYou } from '@/components/gb/CafesNearYou';
import { POPULAR, CATEGORIES } from '@/components/gb/data';
import { apiJsonOr, authHeader } from '@/lib/api';
import { fetchCafesOrMock } from '@/lib/cafeFetch';
import { MOCKS_ALLOWED } from '@/lib/mockMode';
import HomeHero from '@/components/home/HomeHero';
import type { HomeShowcaseSlide } from '@/components/home/HomeShowcase';

// ponytail: feature flag, re-enable when ready
const POPULAR_NEAR_YOU_ENABLED = false;

// The in-app home duplicates the landing page for search: Google indexed it anyway (it
// ignored the inherited canonical to /) and showed it for brand searches at 1% click-through,
// splitting the brand's ranking with /. Keep it out of the index; links on it still count.
export const metadata: Metadata = { robots: { index: false, follow: true } };

interface Me { name: string | null; phone: string | null; avatar_url: string | null; }

// Real, live cafés — falls back to local mock catalog when backend is unconfigured/offline.
async function getCafes(): Promise<RealCafe[]> {
  return fetchCafesOrMock(true);
}

/** Curated interleaved slides of offers, signature food/drinks, and nearby cafés. */
async function buildShowcaseSlides(cafes: RealCafe[]): Promise<HomeShowcaseSlide[]> {
  const bySlug = new Map(cafes.map((c) => [c.slug, c]));
  const slides: HomeShowcaseSlide[] = [];

  let getMockOffers: ((slug: string) => { id?: number | string; title: string }[]) | null = null;
  let getMockCafeMenu: ((slug: string) => { items: { name: string; price: number; image_url: string | null }[] } | null) | null = null;
  if (MOCKS_ALLOWED) {
    const mod = await import('@/lib/mockCafes');
    getMockOffers = mod.getMockOffers;
    getMockCafeMenu = mod.getMockCafeMenu;
  }

  // Interleave offers, signature food/drinks, and nearby cafés using real covers/photos.
  const offerSlugs = ['the-hims-cafe', 'cookiepookie-ashok-vihar', 'raydee'];
  const foodPicks: { slug: string; name: string; badge: string; headline: string; sub: string }[] = [
    { slug: 'the-naked-bowl', name: 'Fuel Wrap', badge: 'Bestseller', headline: 'Fuel Wrap & Protein Bowls', sub: 'The Naked Bowl · Fresh & filling' },
    { slug: 'cookiepookie-ashok-vihar', name: 'Brownie Cold Coffee', badge: 'Cold brew', headline: 'Brownie Cold Coffee', sub: 'CookiePookie · Thick & iced' },
    { slug: 'raydee', name: 'Kit-Kat Shake', badge: 'Must try', headline: 'Loaded Kit-Kat Shake', sub: 'The Raydee Cafe · Campus favourite' },
  ];
  const cafeSlugs = ['know-your-coffee', 'tee-cafe', 'the-hims-cafe', 'raydee'];

  // 1. Pull real offers where available.
  const offers: HomeShowcaseSlide[] = [];
  for (const slug of offerSlugs) {
    const cafe = bySlug.get(slug);
    const list = getMockOffers?.(slug) ?? [];
    if (!cafe?.cover_url || !list[0]) continue;
    offers.push({
      id: `offer-${slug}`,
      kind: 'offer',
      badge: 'Live offer',
      headline: list[0].title,
      sub: `${cafe.name}${cafe.city ? ` · ${cafe.city}` : ''}`,
      imageUrl: cafe.cover_url,
      href: `/${slug}`,
      cta: 'Claim',
    });
  }

  // 2. Signature food & drinks with verified images.
  const foods: HomeShowcaseSlide[] = [];
  for (const pick of foodPicks) {
    const cafe = bySlug.get(pick.slug);
    if (!cafe) continue;
    const item = getMockCafeMenu?.(pick.slug)?.items.find((i) => i.name === pick.name && i.image_url);
    const img = item?.image_url ?? cafe.cover_url;
    if (!img) continue;
    foods.push({
      id: `food-${pick.slug}-${pick.name}`,
      kind: 'food',
      badge: pick.badge,
      headline: pick.headline,
      sub: pick.sub,
      imageUrl: img,
      href: `/${pick.slug}`,
      cta: 'Order',
      meta: item ? `₹${item.price}` : undefined,
    });
  }

  // 3. Nearby café spotlights (deduplicated by brand so no repeated brand covers).
  const spotCafes: HomeShowcaseSlide[] = [];
  const seenBrands = new Set<string>();
  const addCafeSpot = (cafe: RealCafe) => {
    const key = cafe.brand_slug || cafe.slug;
    if (!cafe.cover_url || seenBrands.has(key)) return;
    seenBrands.add(key);
    spotCafes.push({
      id: `cafe-${cafe.slug}`,
      kind: 'cafe',
      badge: cafe.acceptingOrders === false ? 'Closed' : 'Nearby café',
      headline: cafe.brand_name || cafe.name,
      sub: cafe.city ? `Order ahead in ${cafe.city}` : 'Browse menu & skip the queue',
      imageUrl: cafe.cover_url,
      href: `/${cafe.slug}`,
      cta: 'View menu',
    });
  };
  for (const slug of cafeSlugs) {
    if (spotCafes.length >= 3) break;
    const cafe = bySlug.get(slug);
    if (cafe) addCafeSpot(cafe);
  }
  for (const cafe of cafes) {
    if (spotCafes.length >= 3) break;
    addCafeSpot(cafe);
  }

  // Interleave: Offer → Food → Café → Offer → Food → Café ...
  const max = Math.max(offers.length, foods.length, spotCafes.length);
  for (let i = 0; i < max; i++) {
    if (offers[i]) slides.push(offers[i]);
    if (foods[i]) slides.push(foods[i]);
    if (spotCafes[i]) slides.push(spotCafes[i]);
  }
  return slides;
}

async function getMe(token: string): Promise<Me | null> {
  return apiJsonOr<Me | null>('/api/grabit/auth/me', null, { headers: authHeader(token), cache: 'no-store' });
}

/**
 * The hero's location line should say what Swiggy's does: a saved address,
 * typed once, not a live GPS-to-Nominatim guess redone on every visit. The
 * address book already exists (delivery.ts, built for checkout) - this reads
 * the same list the checkout does, default-first per the endpoint's own
 * contract, and just takes whichever address that puts first.
 */
async function getDefaultAddress(token: string): Promise<{ label: string; shortText: string } | null> {
  const rows = await apiJsonOr<{ label: string; line1: string; line2: string | null; formatted_address: string | null }[]>(
    '/api/grabit/addresses', [], { headers: authHeader(token), cache: 'no-store' });
  const a = rows[0];
  if (!a) return null;
  return { label: a.label, shortText: [a.line1, a.line2].filter(Boolean).join(', ') || a.formatted_address || a.label };
}

function Categories() {
  return (
    <div style={{ padding: '24px 0 0' }}>
      <div className="gb-serif" style={{ fontSize: 19, fontWeight: 500, padding: '0 20px 14px' }}>Browse by craving</div>
      {/* A scroller on a phone; on a laptop there is room to lay them all out. */}
      <div className="gb-scroll gb-cravings" style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: '0 20px 4px' }}>
        {CATEGORIES.map((c) => <CategoryCircle key={c.label} cat={c} />)}
      </div>
    </div>
  );
}

function GuestHome({ cafes, slides }: { cafes: RealCafe[]; slides: HomeShowcaseSlide[] }) {
  return (
    <div className="gb-shell gb-shell-wide">
      <HomeHero me={null} address={null} slides={slides} />

      {/* popular near you */}
      {POPULAR_NEAR_YOU_ENABLED && (
        <div style={{ padding: '24px 0 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0 20px 14px' }}>
            <MS name="local_fire_department" size={20} fill color="#C1502E" />
            <div className="gb-serif" style={{ fontSize: 19, fontWeight: 500 }}>Popular near you</div>
          </div>
          <div className="gb-scroll" style={{ display: 'flex', gap: 14, overflowX: 'auto', padding: '0 20px 4px' }}>
            {POPULAR.map((it) => <ItemCard key={it.name} item={it} />)}
          </div>
        </div>
      )}

      <Categories />
      <CafesNearYou cafes={cafes} cta="View menu" />
      <NavSpacer />
    </div>
  );
}

function SignedInHome({ cafes, slides, me, address }: { cafes: RealCafe[]; slides: HomeShowcaseSlide[]; me: Me | null; address: { label: string; shortText: string } | null }) {
  return (
    <div className="gb-shell gb-shell-wide">
      <HomeHero me={me} address={address} slides={slides} />

      <Categories />
      <CafesNearYou cafes={cafes} cta="Pre-order" />
      <NavSpacer />
    </div>
  );
}

export default async function HomePage() {
  const [token, cafes] = await Promise.all([
    cookies().then((c) => c.get('grabbit_customer_token')?.value),
    getCafes(),
  ]);
  const slides = await buildShowcaseSlides(cafes);
  if (!token) return <GuestHome cafes={cafes} slides={slides} />;
  const [me, address] = await Promise.all([getMe(token), getDefaultAddress(token)]);
  return <SignedInHome cafes={cafes} slides={slides} me={me} address={address} />;
}
