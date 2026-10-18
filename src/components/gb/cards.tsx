'use client';
/** Grabbit consumer app, presentational cards shared across Home & Explore. */
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, type ReactNode } from 'react';
import { MS } from './kit';
import { inr } from './format';
import { ph, type GbItem, type GbCategory } from './data';
import { type DayHours } from './format';
import { useFavoriteCafe } from './favorites';
import { directionsUrl, distanceLabel } from './maps';
import { getSavedCoords } from './location';
import { useCart } from '@/store/cart';
import { openStatusLabel } from '@/lib/utils';

/** A real café from GET /api/grabit/cafes (honest fields only — every one of them is real
    data the backend computed, never a fabricated distance/ETA/rating). */
// Cafe cards sit on the pale page background, so the old 6% border and 3% shadow
// vanished and neighbouring cards ran together. A visible hairline plus a two-layer
// shadow (tight contact + soft drop) lifts each card off the page. Shared so the live
// and coming-soon cards stay identical.
const CARD_BORDER = 'rgba(15, 23, 42, 0.14)';
const CARD_SHADOW = '0 1px 2px rgba(15, 23, 42, 0.06), 0 8px 22px -6px rgba(15, 23, 42, 0.16)';
const CARD_SHADOW_HOVER = '0 2px 4px rgba(15, 23, 42, 0.06), 0 18px 38px -8px rgba(15, 23, 42, 0.24), 0 4px 12px rgba(0, 85, 212, 0.08)';

export interface RealCafe {
  id: number; name: string; slug: string;
  address?: string | null; city?: string | null;
  opening_time?: string | null; closing_time?: string | null;
  /** Brand mark on the assets CDN. Null for cafes that have not supplied one. */
  logo_url?: string | null;
  /** Storefront photo for the card cover. Null falls back to the branded placeholder. */
  cover_url?: string | null;
  /** Weekly schedule, Monday first. Shown to the customer; it does not decide open/closed. */
  hours?: DayHours[] | null;
  /** Server-fetched Omega store-status, so the card renders correct on first paint (no flash). */
  acceptingOrders?: boolean;
  /** Set only while a "temporarily unavailable" pause has a timer running. */
  reopensAt?: string | null;
  /** Only set by the nearby-cafes search; absent everywhere else. */
  distanceKm?: number | null;
  /** The owner's pin from Omega. Null until they drop one. */
  latitude?: number | string | null;
  longitude?: number | string | null;
  /** Computed purely from the cafe's own reviews - never cafe/staff-set. Null/0 until it has any. */
  avg_rating?: number | null;
  review_count?: number;
  /** Set when the cafe is one outlet of a multi-outlet brand. */
  brand_slug?: string | null;
  brand_name?: string | null;
  /** Neighbourhood that tells sibling outlets apart, e.g. "Pitampura". */
  outlet_area?: string | null;
}

/* ---------- Real café card (live data, honest signals only) ---------- */
export function RealCafeCard({
  cafe,
  cta = 'View menu',
  coverHeight = 220,
  compact = false,
  isSelected = false,
  titleOverride,
  subLineOverride,
  footerChip,
}: {
  cafe: RealCafe;
  cta?: string;
  coverHeight?: number;
  compact?: boolean;
  isSelected?: boolean;
  /** Brand cards: show the brand instead of the outlet name, with their own sub-line and chip. */
  titleOverride?: string;
  subLineOverride?: string;
  footerChip?: ReactNode;
}) {
  const { favorite, toggle } = useFavoriteCafe(cafe);
  // Omega's store-status toggle, on top of scheduled hours. Seeded server-side (cafe.acceptingOrders)
  // so the card is correct on first paint; only re-fetch client-side if the server didn't know.
  const [acceptingOrders, setAcceptingOrders] = useState(cafe.acceptingOrders !== false);
  const [reopensAt, setReopensAt] = useState<string | null>(cafe.reopensAt ?? null);
  const [isHovered, setIsHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    if (cafe.acceptingOrders !== undefined) return;
    fetch(`/api/proxy/grabit/cafes/${cafe.slug}/status`)
      .then(res => res.ok ? res.json() : null)
      .then(d => { if (d) { setAcceptingOrders(d.acceptingOrders !== false); setReopensAt(d.reopensAt ?? null); } })
      .catch(() => {});
  }, [cafe.slug, cafe.acceptingOrders]);
  // Same staleness as MenuClient's own accepting-orders fix: a customer sitting on a
  // list of cards has no way to see a cafe go offline (or back on) without reopening
  // it. A poll here rather than an SSE connection per visible card - this renders in a
  // list, and the badge is cosmetic (MenuClient re-checks and blocks ordering for real
  // the moment the card is tapped), so a lightweight interval is enough.
  useEffect(() => {
    const refetchStatus = () => {
      fetch(`/api/proxy/grabit/cafes/${cafe.slug}/status`)
        .then(res => res.ok ? res.json() : null)
        .then(d => { if (d) { setAcceptingOrders(d.acceptingOrders !== false); setReopensAt(d.reopensAt ?? null); } })
        .catch(() => {});
    };
    const poll = setInterval(refetchStatus, 45000);
    const onVisible = () => { if (document.visibilityState === 'visible') refetchStatus(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [cafe.slug]);
  // Open or closed is the cafe's own toggle in Omega, nothing else. Scheduled hours are
  // information for the customer: staff close early, open late, and the toggle is the
  // only thing that knows. Unknown status stays open (fail-open), as before.
  const open = acceptingOrders;
  const initial = cafe.name.trim().charAt(0).toUpperCase();
  // localStorage is read after mount so the server and first client render agree.
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => { setMe(getSavedCoords()); }, []);
  const distText = cafe.distanceKm != null
    ? `${cafe.distanceKm.toFixed(1)} km away`
    : distanceLabel(cafe, me);
  // A cafe that has an area ("DTU", "Rohini") names it ahead of the distance, so two cafes
  // never read as just "Delhi". No area set: the old distance, city, address fallback.
  const area = cafe.outlet_area
    ? [cafe.outlet_area, distText].filter(Boolean).join(' · ')
    : distText ?? cafe.city ?? cafe.address ?? null;
  const subLine = subLineOverride ?? area;

  return (
    <Link href={`/${cafe.slug}`} className="block h-full transition-all duration-300 ease-out" style={{ textDecoration: 'none' }}>
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`h-full flex flex-col rounded-[20px] overflow-hidden border cursor-pointer transition-all duration-300 ease-out group ${
          isSelected ? 'ring-2 ring-[#0055D4] border-transparent shadow-lg' : 'border-black/[0.06]'
        }`}
        style={{
          textDecoration: 'none',
          background: isHovered ? '#E1EBFF' : '#fff',
          transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
          boxShadow: isHovered ? CARD_SHADOW_HOVER : CARD_SHADOW,
          borderColor: isHovered ? 'rgba(0, 85, 212, 0.3)' : isSelected ? '#0055D4' : CARD_BORDER,
        }}
      >
        {/* The cafe's own storefront photo when it has supplied one. Otherwise the branded
            placeholder: still no stock food photo standing in for a cafe we can't vouch for. */}
        <div style={{ position: 'relative', height: compact ? 150 : coverHeight, overflow: 'hidden', background: '#F1F5F9', filter: open ? 'none' : 'grayscale(1)' }}>
          {!imgError && cafe.cover_url ? (
            <div
              style={{
                width: '100%', height: '100%', position: 'relative',
                transform: isHovered ? 'scale(1.025)' : 'scale(1)',
                transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <Image
                src={cafe.cover_url}
                alt={cafe.name}
                fill
                sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 448px"
                style={{ objectFit: 'cover' }}
                onError={() => setImgError(true)}
              />
              {/* The status pill and bookmark sit on top of an unknown photo, so the corners
                  they live in get darkened rather than trusting the image to be quiet there. */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/20 pointer-events-none" />
            </div>
          ) : (
            <div className="w-full h-full bg-[#0055D4] flex flex-col items-center justify-center relative overflow-hidden group-hover:bg-[#004bbd] transition-colors duration-500">
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
              <span className="gb-serif text-white/90 mb-1" style={{ fontSize: 40, fontWeight: 600, lineHeight: 1 }}>{initial}</span>
              <span className="text-white/90 font-extrabold tracking-widest text-[12px] uppercase z-10 px-4 text-center leading-tight drop-shadow-sm">{cafe.name}</span>
            </div>
          )}

          {/* Top Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            {/* Status Badge - real Omega toggle, incl. a "reopens in Nm" timer when one is running */}
            <div className="inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full shadow-sm">
              <span className={`w-2 h-2 rounded-full ${open ? 'bg-[#10B981] animate-pulse' : 'bg-[#94A3B8]'}`} />
              <span className="text-[10px] font-extrabold tracking-wider uppercase text-[#0F172A]">{openStatusLabel(open, reopensAt)}</span>
            </div>

            {/* Action Buttons (Bookmark + Directions) */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open(directionsUrl(cafe), '_blank', 'noopener,noreferrer'); }}
                aria-label={`Directions to ${cafe.name}`}
                className="w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all duration-200 shadow-sm active:scale-90 bg-white/90 backdrop-blur-md hover:bg-white text-[#0F172A]"
              >
                <MS name="directions" size={17} color="#0F172A" />
              </button>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}
                className={`w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all duration-200 shadow-sm active:scale-90 ${
                  favorite ? 'bg-[#0055D4] text-white scale-105' : 'bg-white/90 backdrop-blur-md hover:bg-white text-[#0F172A]'
                }`}
                aria-label={favorite ? 'Remove bookmark' : 'Bookmark'}
                title={favorite ? 'Saved' : 'Save cafe'}
              >
                <MS name={favorite ? 'favorite' : 'favorite_border'} size={18} fill={favorite} color={favorite ? '#ffffff' : '#0F172A'} />
              </button>
            </div>
          </div>

          {/* Rating badge - real reviews only, hidden until the cafe has any */}
          {cafe.review_count != null && cafe.review_count > 0 && (
            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-full text-[#0F172A] text-[11px] font-bold shadow-sm">
              <span className="text-[#0055D4]">★</span>
              <span>{Number(cafe.avg_rating).toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="p-2.5 sm:p-3 flex flex-col gap-0.5 flex-1">
          <h3 className="text-[18px] sm:text-[20px] font-bold text-[#0F172A] tracking-tight leading-snug group-hover:text-[#0055D4] transition-colors" style={{ fontFamily: 'var(--font-ui)' }}>
            {titleOverride ?? cafe.name}
          </h3>

          {subLine && (
            <div className="flex items-center gap-2 text-[12.5px] sm:text-[13px] font-medium text-[#64748B]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0055D4]">
                <MS name="near_me" size={13} />
                {subLine}
              </span>
            </div>
          )}
          {footerChip}

          {/* Interactive CTA Footnote */}
          <div className="mt-auto pt-0 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#64748B]">
              {open ? 'Available for pickup' : 'Opens tomorrow'}
            </span>
            <div className="flex items-center text-[#0055D4] text-[13.5px] sm:text-[14px] font-bold transition-all">
              <span>{isHovered ? 'Order ahead' : cta}</span>
              <div
                style={{ transform: isHovered ? 'translateX(4px)' : 'translateX(0)', transition: 'transform 0.2s ease-out' }}
                className="ml-1 flex items-center"
              >
                <MS name="arrow_forward" size={16} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ---------- Café signed up, not live yet ---------- */
// Cafés that have confirmed they are joining but have not sent a menu yet, so they
// exist nowhere in the API. Listed as placeholders alongside the live ones, on both
// Home (CafesNearYou) and the /cafes directory (CafeListing) - one shared list so the
// two pages can't drift into showing different placeholders.
//
// An entry here MUST be removed in the same breath as the cafe going live, because
// nothing dedupes the two lists: the API starts returning the cafe and the placeholder
// keeps rendering, so the storefront shows it twice, once orderable and once as
// "Coming soon". The Hims Cafe sat here until it went live on Grabit.
export const COMING_SOON_CAFES: { name: string; area: string; coverUrl?: string }[] = [
  { name: 'Know Your Coffee', area: 'DC Chowk, Rohini', coverUrl: '/cafes/kyc-cover.jpg' },
];

// Same shape as RealCafeCard - same border, same cover height, same name/area row -
// so it reads as one more card in the row, not a different kind of tile. The only
// differences: the pill says "Coming soon" instead of open/closed, there's no bookmark
// or directions button (nothing to act on yet), and the trailing link is muted text
// instead of a clickable CTA. An earlier version gave it its own dashed-border, warm-
// wash treatment - deliberately distinct, but next to a row of real cards it read as
// broken rather than different.
export function ComingSoonCafeCard({ name, area, coverUrl, coverHeight = 220 }: { name: string; area?: string; coverUrl?: string; coverHeight?: number }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <div
      aria-label={`${name}, coming soon`}
      style={{ background: 'var(--gb-card)', border: `1px solid ${CARD_BORDER}`, borderRadius: 'var(--gb-r-lg)', overflow: 'hidden', marginTop: 16, boxShadow: CARD_SHADOW, height: '100%' }}
    >
      <div style={{ position: 'relative', height: coverHeight, background: 'linear-gradient(135deg, var(--gb-primary) 0%, #7A2E17 100%)', display: 'grid', placeItems: 'center', overflow: 'hidden', filter: 'grayscale(.4)' }}>
        {coverUrl ? (
          <>
            <Image src={coverUrl} alt="" fill sizes="(max-width: 480px) 100vw, 448px" style={{ objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,12,6,.42) 0%, rgba(20,12,6,0) 45%)' }} />
          </>
        ) : (
          <span className="gb-serif" style={{ fontSize: 64, fontWeight: 600, color: 'rgba(255,255,255,.22)', lineHeight: 1 }}>{initial}</span>
        )}
        <div style={{ position: 'absolute', top: 12, left: 12, display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,.94)', padding: '5px 10px', borderRadius: 999 }}>
          <MS name="schedule" size={13} color="var(--gb-primary)" />
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--gb-ink)' }}>Coming soon</span>
        </div>
      </div>
      <div style={{ padding: '13px 16px' }}>
        <div className="gb-serif" style={{ fontSize: 20, fontWeight: 500, color: 'var(--gb-text)', lineHeight: 1.1 }}>{name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, color: '#7A6E60', fontSize: 12.5, fontWeight: 600 }}>
          {area && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}><MS name="near_me" size={15} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{area}</span></span>}
          <span style={{ marginLeft: 'auto', flex: 'none' }}>Menu on the way</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Popular / favourite item card (horizontal carousel) ---------- */
export function ItemCard({ item, heart }: { item: GbItem; heart?: boolean }) {
  const { addItem, items: cartItems } = useCart();
  const inCart = cartItems.some((i) => i.menu_item_id === item.id);

  function add() {
    addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: ph(item.photo) }, item.slug);
  }

  return (
    <div style={{ flex: 'none', width: 152, background: 'var(--gb-card)', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-2)' }}>
      <div style={{ position: 'relative', height: 104 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ph(item.photo)} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        {heart && (
          <div style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MS name="favorite" size={16} fill color="#C1502E" />
          </div>
        )}
      </div>
      <div style={{ padding: '10px 11px 12px' }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--gb-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
        <div style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 1 }}>{item.cafe}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(item.price)}</span>
          <button
            onClick={add}
            aria-label="Add"
            style={{ width: 26, height: 26, borderRadius: 'var(--gb-r-xs)', border: '1.5px solid #E7DCCC', background: inCart ? 'var(--gb-primary)' : '#fff', color: inCart ? '#fff' : 'var(--gb-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <MS name={inCart ? 'check' : 'add'} size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Category circle (Browse by craving) ---------- */
export function CategoryCircle({ cat }: { cat: GbCategory }) {
  return (
    <Link href={`/explore?q=${encodeURIComponent(cat.query)}`} style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: 72, textDecoration: 'none' }}>
      <div style={{ width: 66, height: 66, borderRadius: 'var(--gb-r-lg)', overflow: 'hidden', boxShadow: 'var(--gb-elev-1)', border: '1px solid #EFE7DB', position: 'relative' }}>
        <Image src={cat.photo} alt={cat.label} fill sizes="66px" style={{ objectFit: 'cover', borderRadius: 'var(--gb-r-lg)' }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#4A4038', textAlign: 'center', lineHeight: 1.1 }}>{cat.label}</span>
    </Link>
  );
}
