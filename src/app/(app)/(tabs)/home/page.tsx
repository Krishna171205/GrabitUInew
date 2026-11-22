import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { MS, NavSpacer } from '@/components/gb/kit';
import { ItemCard, CategoryCircle, type RealCafe } from '@/components/gb/cards';
import { CafesNearYou } from '@/components/gb/CafesNearYou';
import { POPULAR, CATEGORIES } from '@/components/gb/data';
import { apiJsonOr, authHeader } from '@/lib/api';
import HomeHero from '@/components/home/HomeHero';

// ponytail: feature flag, re-enable when ready
const POPULAR_NEAR_YOU_ENABLED = false;

// The in-app home duplicates the landing page for search: Google indexed it anyway (it
// ignored the inherited canonical to /) and showed it for brand searches at 1% click-through,
// splitting the brand's ranking with /. Keep it out of the index; links on it still count.
export const metadata: Metadata = { robots: { index: false, follow: true } };

interface Me { name: string | null; phone: string | null; avatar_url: string | null; }

async function getCafeStatus(slug: string): Promise<{ acceptingOrders: boolean; reopensAt: string | null } | undefined> {
  const d = await apiJsonOr<{ acceptingOrders?: boolean; reopensAt?: string | null } | null>(
    `/api/grabit/cafes/${slug}/status`, null, { cache: 'no-store' });
  if (!d) return undefined;
  return { acceptingOrders: d.acceptingOrders !== false, reopensAt: d.reopensAt ?? null };
}

// Real, live cafés — honest data, no fabricated marketplace stats.
async function getCafes(): Promise<RealCafe[]> {
  try {
    const cafes = await apiJsonOr<RealCafe[]>('/api/grabit/cafes', [], { next: { revalidate: 300 } });
    // Status is fetched fresh per cafe (not cached with the list) so the "Open now"/"Closed"
    // badge and colour render correct on first paint, no client-side flash after mount.
    const statuses = await Promise.all(cafes.map((c) => getCafeStatus(c.slug)));
    return cafes.map((c, i) => ({ ...c, acceptingOrders: statuses[i]?.acceptingOrders, reopensAt: statuses[i]?.reopensAt ?? null }));
  } catch { return []; }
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

function GuestHome({ cafes }: { cafes: RealCafe[] }) {
  return (
    <div className="gb-shell gb-shell-wide">
      <HomeHero me={null} address={null} />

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

function SignedInHome({ cafes, me, address }: { cafes: RealCafe[]; me: Me | null; address: { label: string; shortText: string } | null }) {
  return (
    <div className="gb-shell gb-shell-wide">
      <HomeHero me={me} address={address} />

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
  if (!token) return <GuestHome cafes={cafes} />;
  const [me, address] = await Promise.all([getMe(token), getDefaultAddress(token)]);
  return <SignedInHome cafes={cafes} me={me} address={address} />;
}
