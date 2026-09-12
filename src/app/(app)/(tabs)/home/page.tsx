import { cookies } from 'next/headers';
import Link from 'next/link';
import Image from 'next/image';
import { MS, NavSpacer } from '@/components/gb/kit';
import { GeneratedAvatar } from '@/components/gb/GeneratedAvatar';
import { greeting } from '@/components/gb/format';
import { ItemCard, CategoryCircle, type RealCafe } from '@/components/gb/cards';
import { LocationHeader } from '@/components/gb/LocationHeader';
import { HeroCupWatermark } from '@/components/gb/HeroCupWatermark';
import { CafesNearYou } from '@/components/gb/CafesNearYou';
import { POPULAR, CATEGORIES } from '@/components/gb/data';

// ponytail: feature flag, re-enable when ready
const POPULAR_NEAR_YOU_ENABLED = false;

interface Me { name: string | null; phone: string | null; avatar_url: string | null; }

async function getCafeStatus(slug: string): Promise<{ acceptingOrders: boolean; reopensAt: string | null } | undefined> {
  try {
    if (!process.env.NEXT_PUBLIC_API_URL) return undefined;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/cafes/${slug}/status`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return undefined;
    const d = await res.json();
    return { acceptingOrders: d.acceptingOrders !== false, reopensAt: d.reopensAt ?? null };
  } catch { return undefined; }
}

// Real, live cafés — honest data, no fabricated marketplace stats.
async function getCafes(): Promise<RealCafe[]> {
  try {
    // See the matching guard + comment in src/app/cafes/page.tsx: a missing
    // NEXT_PUBLIC_API_URL produces a malformed URL that Next's build-time fetch
    // instrumentation hangs on indefinitely rather than rejecting, signal or not.
    if (!process.env.NEXT_PUBLIC_API_URL) return [];
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/cafes`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return [];
    const cafes: RealCafe[] = await res.json();
    // Status is fetched fresh per cafe (not cached with the list) so the "Open now"/"Closed"
    // badge and colour render correct on first paint, no client-side flash after mount.
    const statuses = await Promise.all(cafes.map((c) => getCafeStatus(c.slug)));
    return cafes.map((c, i) => ({ ...c, acceptingOrders: statuses[i]?.acceptingOrders, reopensAt: statuses[i]?.reopensAt ?? null }));
  } catch { return []; }
}

async function getMe(token: string): Promise<Me | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/auth/me`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch { return null; }
}

/**
 * The hero's location line should say what Swiggy's does: a saved address,
 * typed once, not a live GPS-to-Nominatim guess redone on every visit. The
 * address book already exists (delivery.ts, built for checkout) - this reads
 * the same list the checkout does, default-first per the endpoint's own
 * contract, and just takes whichever address that puts first.
 */
async function getDefaultAddress(token: string): Promise<{ label: string; shortText: string } | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/addresses`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (!res.ok) return null;
    const rows: { label: string; line1: string; line2: string | null; formatted_address: string | null }[] = await res.json();
    const a = rows[0];
    if (!a) return null;
    return { label: a.label, shortText: [a.line1, a.line2].filter(Boolean).join(', ') || a.formatted_address || a.label };
  } catch { return null; }
}

// Hero: design uses 60px top to clear the status bar; we clear the real notch instead.
const heroStyle = {
  background: 'var(--gb-hero)', color: '#fff',
  // relative + a real zIndex (not just relative) is what makes this div its own
  // stacking context, so HeroCupWatermark's absolutely-positioned layer sits
  // behind the hero's other children instead of behind the hero's own
  // background - position:relative alone does not create a stacking context.
  position: 'relative', zIndex: 0, overflow: 'hidden',
  paddingTop: 'calc(30px + env(safe-area-inset-top))', paddingLeft: 22, paddingRight: 22, paddingBottom: 'var(--gb-hero-pad-bottom, 66px)',
} as const;

function SearchBar({ marginTop = 18 }: { marginTop?: number }) {
  return (
    <Link href="/explore" className="gb-hero-search" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop, background: '#fff', borderRadius: 'var(--gb-r-sm)', padding: '13px 15px', boxShadow: 'var(--gb-elev-2)' }}>
      {/* The Material Symbols glyph doesn't sit centered in its own line box - nudged
          down a couple px to align with the placeholder text's optical center. */}
      <MS name="search" size={21} color="#9A8C7B" style={{ position: 'relative', top: 2 }} />
      <span style={{ fontSize: 14.5, color: '#9A8C7B', fontWeight: 500 }}>Search cafés, dishes, drinks</span>
    </Link>
  );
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
      <div style={heroStyle} className="gb-hero">
        <HeroCupWatermark />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <LocationHeader secondary="Welcome to Grabbit" />
          <Link href="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', color: '#2E2019', padding: '9px 15px', borderRadius: 999, fontSize: 13.5, fontWeight: 800, boxShadow: 'var(--gb-elev-2)', flex: 'none' }}>
            <MS name="login" size={18} color="var(--gb-primary)" />Sign in
          </Link>
        </div>
        <div className="gb-serif gb-hero-lede" style={{ fontSize: 22, lineHeight: 1.25, marginTop: 20, fontWeight: 400, maxWidth: 280 }}>
          Browse cafés & menus freely. <span style={{ fontStyle: 'italic', color: 'var(--gb-peach)' }}>Sign in when you&apos;re ready to order.</span>
        </div>
        <SearchBar />
      </div>

      {/* sign-in nudge */}
      <div style={{ margin: '-34px 16px 0', position: 'relative', zIndex: 2, background: '#fff', borderRadius: 'var(--gb-r-lg)', padding: 15, boxShadow: 'var(--gb-elev-3)', border: '1px solid #F3DFCB', display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 46, height: 46, borderRadius: 'var(--gb-r-sm)', background: 'var(--gb-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <MS name="account_circle" size={24} fill color="var(--gb-primary)" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="gb-serif" style={{ fontSize: 17, fontWeight: 500 }}>Sign in to unlock your Grabbit</div>
          <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', marginTop: 2, fontWeight: 600 }}>Reorder, save favourites & track pickups</div>
        </div>
        <Link href="/login" style={{ background: 'var(--gb-ink)', color: '#fff', fontSize: 13, fontWeight: 700, padding: '11px 15px', borderRadius: 'var(--gb-r-sm)', flex: 'none' }}>Sign in</Link>
      </div>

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
    </div>
  );
}

function SignedInHome({ cafes, me, address }: { cafes: RealCafe[]; me: Me | null; address: { label: string; shortText: string } | null }) {
  const firstName = me?.name?.trim()?.split(' ')[0] || 'there';
  const initial = (me?.name?.trim()?.[0] || me?.phone?.slice(-1) || '?').toUpperCase();
  return (
    <div className="gb-shell gb-shell-wide">
      {/* Unlike the guest hero, nothing overlaps into this one from below (no sign-in
          nudge card pulling itself up), so the shared 66px bottom pad just reads as
          dead space here - tightened for this variant only. */}
      <div style={{ ...heroStyle, paddingBottom: 'var(--gb-hero-pad-bottom, 36px)' }} className="gb-hero">
        {/* Lower than the guest hero's: this one has a real avatar sitting right above,
            not just a thin pill, and it was covering the cup's rim and steam. */}
        <HeroCupWatermark top="22%" maxWidth={115} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <LocationHeader secondary={`${greeting()}, ${firstName}`} address={address} />
          <Link href="/profile" style={{ width: 44, height: 44, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.35)', background: 'rgba(255,255,255,.16)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: '#fff', flex: 'none' }}>
            {me?.avatar_url
              ? <Image src={me.avatar_url} alt="You" width={44} height={44} sizes="44px" priority style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              : <GeneratedAvatar seed={me?.name?.trim() || me?.phone || initial} size={44} />}
          </Link>
        </div>
        {/* Shorter than the guest hero's lede on purpose: this hero already carries an
            address row and a greeting above it, so the tagline has less room to breathe
            before it reads as cramped. */}
        <div className="gb-serif" style={{ fontSize: 22, lineHeight: 1.25, marginTop: 18, fontWeight: 400, maxWidth: 270 }}>
          Order ahead. <span style={{ fontStyle: 'italic', color: 'var(--gb-peach)' }}>Skip the queue.</span>
        </div>
        <SearchBar marginTop={30} />
      </div>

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
