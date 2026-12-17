import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { isOutletHost } from '@/lib/cafeSkin';
import Link from 'next/link';
import MenuClient from './MenuClient';
import { MS } from '@/components/gb/kit';
import { SITE_NAME, canonicalUrl, cafeSchema, breadcrumbList, safeJsonLd, type CafeSeoInput } from '@/lib/seo';
import { apiJson, apiJsonOr, authHeader, ApiError } from '@/lib/api';
import { menuCacheTag } from '@/lib/menuCache';
import { isBrowseOnly } from '@/lib/browseOnly';
import { getBrowseCafe } from '@/lib/omegaCafe';
import { fetchCafesOrMock } from '@/lib/cafeFetch';
import { MOCKS_ALLOWED } from '@/lib/mockMode';
import type { RealCafe } from '@/components/gb/cards';
import type { GrabbitCafe, GrabbitMenuItem, GrabbitMenuAddon, GrabbitMenuVariation, GrabbitMenuOptionGroup } from '@gradient365/gradient-commons';

/**
 * The menu endpoint's payload. Mirrors MenuClient's own Props, which is where every one
 * of these fields ends up; `res.json()` used to hand this back as `any`, so nothing
 * checked that the page and the component agreed on it.
 */
type CafeMenuResponse = {
  cafe: (GrabbitCafe & { avg_rating?: number | null; review_count?: number }) | null;
  error?: string;
  items: (GrabbitMenuItem & { highly_reordered?: boolean })[];
  addons: GrabbitMenuAddon[];
  variations: GrabbitMenuVariation[];
  option_groups: GrabbitMenuOptionGroup[];
};

async function getCafeMenu(slug: string): Promise<CafeMenuResponse> {
  // Browse-only cafes run on Omega alone: their page comes from Omega, with no Grabbit listing behind it.
  if (isBrowseOnly(slug)) {
    const b = await getBrowseCafe(slug);
    return b
      ? { cafe: b.cafe as CafeMenuResponse['cafe'], items: b.items, addons: [], variations: [], option_groups: [] }
      : { cafe: null, error: 'not_found', items: [], addons: [], variations: [], option_groups: [] };
  }
  try {
    return await apiJson<CafeMenuResponse>(`/api/grabit/menu/${slug}`, { next: { revalidate: 300, tags: [menuCacheTag(slug)] } });
  } catch (e) {
    // A 404 means this slug genuinely has no cafe; anything else (500, a timeout, the
    // API unreachable) is a server problem, not a missing cafe. The empty state needs to
    // tell those two apart so "try again" only shows when trying again could help.
    // ApiError carries the status for exactly this, and uses 0 when no response arrived.
    // In development (never in production, see mockMode) the mock catalog stands in.
    const notFound = e instanceof ApiError && e.status === 404;
    if (!notFound && MOCKS_ALLOWED) {
      const mock = (await import('@/lib/mockCafes')).getMockCafeMenu(slug);
      if (mock) {
        return {
          cafe: mock.cafe as CafeMenuResponse['cafe'],
          items: mock.items,
          addons: mock.addons,
          variations: mock.variations,
          option_groups: mock.option_groups,
        };
      }
    }
    return { cafe: null, error: notFound ? 'not_found' : 'server_error', items: [], addons: [], variations: [], option_groups: [] };
  }
}

// Fetched fresh (not cached with the menu) so the page renders open/closed correct on
// first paint — no client-side flip after mount.
async function getCafeStatus(slug: string): Promise<{ acceptingOrders: boolean; reopensAt: string | null } | undefined> {
  if (!process.env.NEXT_PUBLIC_API_URL) return MOCKS_ALLOWED ? { acceptingOrders: true, reopensAt: null } : undefined;
  const d = await apiJsonOr<{ acceptingOrders?: boolean; reopensAt?: string | null } | null>(
    `/api/grabit/cafes/${slug}/status`, null, { cache: 'no-store' });
  if (!d) return undefined;
  return { acceptingOrders: d.acceptingOrders !== false, reopensAt: d.reopensAt ?? null };
}

// Public, and fresh rather than cached with the menu: an offer that just ended must
// stop being advertised on the next load, not five minutes later.
// Pass the token when there is one so a FIRST_ORDER offer can be correctly hidden for
// a customer who's already ordered here - anonymous calls still get it shown (the
// incentive to sign up), since the server independently re-checks eligibility at
// checkout regardless of what this listing showed (see OfferService.listActiveForSlug).
async function getOffers(slug: string, token: string | null) {
  if (!process.env.NEXT_PUBLIC_API_URL) return MOCKS_ALLOWED ? (await import('@/lib/mockCafes')).getMockOffers(slug) : [];
  return apiJsonOr(`/api/grabit/offers/${slug}`, [], {
    headers: authHeader(token ?? undefined),
    cache: 'no-store',
  });
}

async function getTopItems(cafeId: number, token: string) {
  return apiJsonOr(`/api/grabit/orders/top-items?cafeId=${cafeId}`, [],
    { headers: authHeader(token), cache: 'no-store' });
}

async function getFavorites(cafeId: number, token: string) {
  return apiJsonOr(`/api/grabit/favorites?cafeId=${cafeId}`, [],
    { headers: authHeader(token), cache: 'no-store' });
}

async function getCustomerProfile(token: string) {
  const d = await apiJsonOr<{ name?: string | null; email?: string | null } | null>(
    '/api/grabit/auth/me', null, { headers: authHeader(token), cache: 'no-store' });
  return { name: d?.name ?? null, isProfileComplete: !!(d?.name && d?.email) };
}

/**
 * A cafe page is the only page on the site that answers "<cafe name> order
 * online" / "<cafe name> menu", which is the highest-intent query this product
 * has. Without its own metadata it inherits the root layout's canonical and
 * points every cafe at the homepage, so none of them can be indexed.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  // Same fetch options as the page body, so this is deduped rather than doubled.
  const { cafe, items } = await getCafeMenu(slug);
  if (!cafe) return { title: 'Cafe not found', robots: { index: false, follow: true } };

  // Same fetch the page body makes, so Next dedupes it. Adds the neighbourhood to the title
  // ("The Raydee Cafe at DTU") unless the name already says it ("CookiePookie - Ashok Vihar").
  const list = await fetchCafesOrMock(false);
  const area = list.find((c) => c.slug === slug)?.outlet_area?.trim();
  const named = area && cafe.name.toLowerCase().includes(area.toLowerCase());
  const label = `${cafe.name}${area && !named ? `, ${area}` : ''}`;
  // People land here by searching "<cafe> menu" or "<cafe> <area>". Search Console showed
  // those results on page one with no clicks while the snippet opened on a full street
  // address, so the title leads with the menu and the description answers it: how many
  // items, from what price, and its flagged bestsellers (or just a few items if none are).
  const browseOnly = isBrowseOnly(slug);
  const title = browseOnly ? `${label}: Menu with Prices` : `${label}: Menu with Prices & Order Ahead`;
  // Add-ons are not what someone means by the menu: a water bottle made it "from ₹10".
  const live = items.filter((i) => i.is_available && i.category !== 'addons');
  const prices = live.map((i) => Number(i.price)).filter((p) => p > 0);
  const best = live.filter((i) => i.is_bestseller);
  const picks = (best.length ? best : live).slice(0, 3).map((i) => i.name);
  const city = cafe.city?.trim();
  const description = (
    `${label}${city ? `, ${city}` : ''} menu with prices` +
    (live.length ? `: ${live.length} items${prices.length ? ` from ₹${Math.min(...prices)}` : ''}, ${best.length ? 'bestsellers' : 'including'} ${picks.join(', ')}. ` : '. ') +
    (browseOnly ? '' : `Order ahead on ${SITE_NAME}, pay with UPI or card, and pick up without queueing.`)).trim();

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(`/${slug}`) },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: canonicalUrl(`/${slug}`),
      title: `${title} | ${SITE_NAME}`,
      description,
      ...(cafe.cover_url ? { images: [{ url: cafe.cover_url, alt: cafe.name }] } : {}),
    },
  };
}

export default async function HomePage(
  { params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string; craving?: string }> },
) {
  const { slug } = await params;
  const { t, craving } = await searchParams;
  const reqHeaders = await headers();
  const cookieStore = await cookies();
  const token = cookieStore.get('grabbit_customer_token')?.value ?? null;

  const { cafe, error, items, addons, variations, option_groups: optionGroups } = await getCafeMenu(slug);
  if (!cafe) {
    const notFound = error !== 'server_error';
    return (
      <div className="gb-app" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, maxWidth: 320 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center' }}>
            <MS name={notFound ? 'storefront' : 'wifi_off'} size={30} color="var(--gb-primary)" />
          </div>
          <div className="gb-serif" style={{ fontSize: 20, fontWeight: 500 }}>
            {notFound ? 'Cafe not found' : "Couldn't load this cafe"}
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 500 }}>
            {notFound
              ? "This cafe link doesn't exist or may have moved."
              : 'Something went wrong on our end. Please try again in a moment.'}
          </div>
          <Link href={notFound ? '/home' : `/${slug}`} style={{ background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', borderRadius: 14, padding: '13px 22px', fontSize: 15, fontWeight: 800 }}>
            {notFound ? 'Browse cafés' : 'Try again'}
          </Link>
        </div>
      </div>
    );
  }

  if (isBrowseOnly(slug)) {
    const b = await getBrowseCafe(slug); // same fetch as getCafeMenu, deduped
    return (
      <>
        <h1 className="sr-only">{cafe.name}: menu{cafe.city ? ` in ${cafe.city}` : ''}</h1>
        <MenuClient
          outletSite={isOutletHost(reqHeaders.get('x-forwarded-host') ?? reqHeaders.get('host'))}
          slug={slug} cafeList={[]} cafe={cafe} items={items} addons={[]} variations={[]} optionGroups={[]}
          customerName={null} topItems={[]} favorites={[]} offers={[]} isLoggedIn={false}
          table={null} tableCode={null} tableLinkInvalid={false} initialQuery={null}
          browse={{ reviewUrl: b?.reviewUrl ?? null, wifi: b?.wifi ?? null }}
        />
      </>
    );
  }

  // A table tag opens /{slug}?t=<code>. The server turns the code into the table number, so a
  // guest cannot reach another table by editing the link.
  const tableCode = t ?? null;
  const tableNumber = tableCode
    ? await apiJsonOr<{ table_number: number } | null>(
        `/api/grabit/cafes/${encodeURIComponent(slug)}/tables/${encodeURIComponent(tableCode)}`, null, { cache: 'no-store' },
      ).then((r) => (r ? String(r.table_number) : null))
    : null;

  const [[profile, topItems, favorites, status], offers, cafeList] = await Promise.all([
    token
      ? Promise.all([getCustomerProfile(token), getTopItems(cafe.id, token), getFavorites(cafe.id, token), getCafeStatus(slug)])
      : Promise.all([{ name: null, isProfileComplete: false }, [], [], getCafeStatus(slug)]),
    getOffers(slug, token),
    fetchCafesOrMock(false),
  ]);

  const jsonLd = [
    cafeSchema({ ...(cafe as CafeSeoInput), slug }),
    breadcrumbList([
      { name: 'Cafes', path: '/cafes' },
      { name: cafe.name, path: `/${slug}` },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      {/* The visible cafe name is not a heading element; this gives the page its H1. */}
      <h1 className="sr-only">{cafe.name}: {isBrowseOnly(slug) ? 'menu' : 'order ahead and pick up'}{cafe.city ? ` in ${cafe.city}` : ''}</h1>
    <MenuClient
      outletSite={isOutletHost(reqHeaders.get('x-forwarded-host') ?? reqHeaders.get('host'))}
      slug={slug}
      cafeList={cafeList}
      // Wi-Fi password must not reach server HTML (indexed); WifiCard fetches it client-side.
      cafe={{ ...cafe, wifi_ssid: undefined, wifi_password: undefined } as typeof cafe}
      items={items}
      addons={addons ?? []}
      variations={variations ?? []}
      optionGroups={optionGroups ?? []}
      customerName={profile.name}
      topItems={topItems}
      favorites={favorites}
      offers={offers}
      isLoggedIn={!!token}
      table={tableNumber}
      tableCode={tableNumber ? tableCode : null}
      tableLinkInvalid={!!tableCode && !tableNumber}
      initialQuery={craving ?? null}
      initialAcceptingOrders={status?.acceptingOrders}
      initialReopensAt={status?.reopensAt ?? null}
    />
    </>
  );
}
