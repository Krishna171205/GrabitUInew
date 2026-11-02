'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { GrabbitMenuItem, GrabbitMenuOptionGroup, GrabbitMenuVariation } from '@gradient365/gradient-commons';
import { useCart } from '@/store/cart';
import { menuImageSrc, hasRealPhoto } from '@/lib/menu-image';
import { inr } from '@/components/gb/format';

const INK = '#202020';
const MUTED = '#595959';
const BLUE = 'var(--gb-primary)';
const MAX_ITEMS = 8;
const AUTOPLAY_MS = 3000;

type MenuResponse = {
  items?: GrabbitMenuItem[];
  variations?: GrabbitMenuVariation[];
  option_groups?: GrabbitMenuOptionGroup[];
};

/** Section title with the hairline fading out both sides. */
function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h4 style={{ position: 'relative', margin: '0 0 4px', textAlign: 'center', fontSize: 18, fontWeight: 500, color: MUTED }}>
      <span aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 1, background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, #838282 50%, rgba(255,255,255,0) 100%)' }} />
      <span style={{ position: 'relative', background: '#fff', padding: '0 7px' }}>{children}</span>
    </h4>
  );
}

function VegDot({ veg }: { veg: boolean }) {
  const c = veg ? '#38743F' : '#B3261E';
  return (
    <span aria-label={veg ? 'Veg' : 'Non-veg'} style={{ width: 14, height: 14, flex: 'none', border: `1.5px solid ${c}`, borderRadius: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: 3 }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />
    </span>
  );
}

/**
 * The cafe's best sellers under the bill, one card at a time with the next one peeking,
 * moving on by itself every three seconds. The customer just ate here, so this is the
 * moment a "you might also like" from the same kitchen lands.
 *
 * Bestseller-flagged items first; a cafe that has flagged none still gets a row of its
 * dishes that have real photos, since a carousel of placeholders sells nothing. A dish
 * with no choices goes straight into the cart; one with a size or a required add-on
 * opens the menu, where those choices are made.
 */
export function BillBestsellers({ slug, storeHref, cartHref }: { slug: string; storeHref: string; cartHref: string }) {
  const [menu, setMenu] = useState<MenuResponse | null>(null);
  const [active, setActive] = useState(0);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const paused = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  const addItem = useCart((s) => s.addItem);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/proxy/grabit/menu/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setMenu(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  const available = (menu?.items ?? []).filter((i) => i.is_available);
  const flagged = available.filter((i) => i.is_bestseller);
  // Pictured dishes lead: a bestseller with no photo still makes the row, after the ones that sell themselves.
  const pictured = (i: GrabbitMenuItem) => hasRealPhoto(i.image_url, slug);
  const items = (flagged.length ? [...flagged.filter(pictured), ...flagged.filter((i) => !pictured(i))] : available.filter(pictured)).slice(0, MAX_ITEMS);

  // Scroll-snap carries the swipe; the timer just asks it to move one card along and wraps
  // to the first after the last. A touch pauses it so it never yanks a card from under a thumb.
  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => {
      const el = track.current;
      if (!el || paused.current) return;
      const card = el.firstElementChild as HTMLElement | null;
      if (!card) return;
      const next = (active + 1) % items.length;
      el.scrollTo({ left: next * (card.offsetWidth + 12), behavior: 'smooth' });
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [active, items.length]);

  if (!items.length) return null;

  const needsChoice = (id: number) =>
    (menu?.variations ?? []).some((v) => v.menu_item_id === id) ||
    (menu?.option_groups ?? []).some((g) => g.menu_item_id === id && g.min_select > 0);

  const onScroll = () => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    setActive(Math.min(items.length - 1, Math.round(el.scrollLeft / (card.offsetWidth + 12))));
  };

  const pillStyle: React.CSSProperties = { display: 'inline-block', background: BLUE, color: '#fff', borderRadius: 12, padding: '6px 12px', fontSize: 12, fontWeight: 500, border: 'none', cursor: 'pointer', textDecoration: 'none', fontFamily: 'inherit' };

  return (
    <section style={{ background: '#fff', margin: '16px 0', padding: '20px 0 12px' }}>
      <SectionHeading>Best Sellers</SectionHeading>
      <div
        ref={track}
        onScroll={onScroll}
        onPointerDown={() => { paused.current = true; }}
        onPointerUp={() => { paused.current = false; }}
        onPointerCancel={() => { paused.current = false; }}
        style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', padding: '16px 16px 4px', scrollPaddingLeft: 16 }}
      >
        {items.map((item) => {
          const inCart = added.has(item.id);
          return (
            <div key={item.id} style={{ flex: '0 0 72%', scrollSnapAlign: 'start', position: 'relative', borderRadius: 15, overflow: 'hidden', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.15)', paddingBottom: 44 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={menuImageSrc(item.image_url, slug)} alt={item.name} loading="lazy" style={{ width: '100%', aspectRatio: '5 / 3', objectFit: 'cover', display: 'block', background: '#F1F0F5' }} />
              <div style={{ padding: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
                  {item.is_veg != null && <VegDot veg={item.is_veg} />}
                  <span style={{ background: '#EDFFEE', color: BLUE, borderRadius: 5, padding: '3px 6px', fontSize: 11, fontWeight: 600, margin: '0 3px' }}>Highly Recommended</span>
                </div>
                <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: INK, lineHeight: 1.25 }}>{item.name}</h4>
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: INK }}>{inr(item.price)}</span>
                {inCart ? (
                  <Link href={cartHref} style={pillStyle}>View Cart</Link>
                ) : needsChoice(item.id) ? (
                  <Link href={storeHref} style={pillStyle}>Add to Cart</Link>
                ) : (
                  <button
                    style={pillStyle}
                    onClick={() => {
                      addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: item.image_url, is_veg: item.is_veg, category: item.category }, slug);
                      setAdded((s) => new Set(s).add(item.id));
                    }}
                  >
                    Add to Cart
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {items.length > 1 && (
        <div aria-hidden style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 10 }}>
          {items.map((item, i) => (
            <span key={item.id} style={{ width: i === active ? 22 : 12, height: 12, borderRadius: 12, boxSizing: 'border-box', border: `1px solid ${i === active ? 'var(--gb-primary)' : '#E2E2E2'}`, background: i === active ? BLUE : '#fff', transition: 'width .25s, background .25s' }} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Where the cafe is, with a way to get back there. */
export function BillFindUs({ name, address, mapsHref }: { name: string; address: string; mapsHref: string }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 0 3px rgba(0,0,0,.16)', padding: 12, margin: '0 12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div aria-hidden style={{ width: 52, height: 52, flex: 'none', borderRadius: 12, background: 'var(--gb-primary-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>📍</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: INK }}>Visit {name} again</p>
        <p style={{ margin: '2px 0 6px', fontSize: 13, color: MUTED, lineHeight: 1.3 }}>{address}</p>
        <a href={mapsHref} target="_blank" rel="noopener noreferrer" style={{ fontSize: 14, fontWeight: 600, color: BLUE, textDecoration: 'underline' }}>Get Directions</a>
      </div>
    </div>
  );
}

export function BillPoweredBy() {
  return (
    <div style={{ textAlign: 'center', padding: '4px 0 16px' }}>
      <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 500, color: MUTED }}>Digital Billing Powered By</p>
      <Link href="/" aria-label="Grabbit">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/new-logo.svg" alt="Grabbit" width={96} style={{ display: 'block', margin: '0 auto', height: 'auto', opacity: 0.6, filter: 'grayscale(1)' }} />
      </Link>
    </div>
  );
}

type BillProfile = { name: string | null; has_email: boolean; has_dob: boolean; has_gender: boolean };

const fieldStyle: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: '1px solid #DADADA', fontSize: 15, fontFamily: 'inherit', color: INK, background: '#fff' };
const lockedStyle: React.CSSProperties = { ...fieldStyle, background: '#ECEDF0', color: MUTED };
const labelStyle: React.CSSProperties = { display: 'block', fontSize: 14, color: INK, margin: '14px 0 6px' };

/**
 * "Complete your profile": name, email, birthday and gender, asked once on the bill. A
 * field already on file shows locked (the server never says what is in it, only that it is
 * there, since the receipt link can be forwarded). Gone once all four are in.
 */
export function BillProfileCard({ orderId, token }: { orderId: number; token?: string }) {
  const [profile, setProfile] = useState<BillProfile | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const url = `/api/proxy/grabit/orders/${orderId}/profile${token ? `?t=${encodeURIComponent(token)}` : ''}`;

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setProfile(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [url]);

  if (!profile) return null;
  const done = [!!profile.name, profile.has_email, profile.has_dob, profile.has_gender];
  const filled = done.filter(Boolean).length;
  if (filled === done.length && !saved) return null;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name || null, email: email || null, dob: dob || null, gender: gender || null }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error(d?.error || 'failed');
      setProfile(d);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error && e.message !== 'failed' ? e.message : "Couldn't save that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const nothingNew = !name.trim() && !email.trim() && !dob && !gender;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 0 3px rgba(0,0,0,.16)', padding: 12, margin: '0 12px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span aria-hidden style={{ width: 40, height: 40, flex: 'none', borderRadius: '50%', background: BLUE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="6" r="3.2" stroke="#fff" strokeWidth="2" /><path d="M3.5 17c0-3 2.9-5 6.5-5s6.5 2 6.5 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
        </span>
        <div>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: MUTED }}>{Math.round((filled / done.length) * 100)}% completed</p>
          <p style={{ margin: 0, fontSize: 13, color: MUTED }}>Add your birthday so cafes can treat you on your day</p>
        </div>
      </div>
      <p style={{ margin: '14px 0 6px', fontSize: 14, color: INK }}>{filled}/{done.length} completed</p>
      <div style={{ height: 10, borderRadius: 10, background: '#F1F0F5', overflow: 'hidden' }}>
        <div style={{ width: `${(filled / done.length) * 100}%`, height: '100%', background: BLUE, borderRadius: 10, transition: 'width .4s ease' }} />
      </div>

      {saved && filled === done.length ? (
        <p style={{ margin: '16px 0 4px', textAlign: 'center', fontSize: 15, fontWeight: 600, color: INK }}>Thanks! Your profile is complete 🎉</p>
      ) : (
        <>
          <label style={labelStyle} htmlFor="bp-name">Name</label>
          {profile.name
            ? <input id="bp-name" style={lockedStyle} value={profile.name} disabled />
            : <input id="bp-name" style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" maxLength={100} autoComplete="name" />}

          <label style={labelStyle} htmlFor="bp-email">Email</label>
          {profile.has_email
            ? <input id="bp-email" style={lockedStyle} value="Added" disabled />
            : <input id="bp-email" style={fieldStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" maxLength={254} autoComplete="email" />}

          <label style={labelStyle} htmlFor="bp-dob">Birthday</label>
          {profile.has_dob
            ? <input id="bp-dob" style={lockedStyle} value="Added" disabled />
            : <input id="bp-dob" style={fieldStyle} type="date" value={dob} onChange={(e) => setDob(e.target.value)} min="1900-01-01" max={today} autoComplete="bday" />}

          <label style={labelStyle} htmlFor="bp-gender">Gender</label>
          {profile.has_gender
            ? <input id="bp-gender" style={lockedStyle} value="Added" disabled />
            : (
              <select id="bp-gender" style={fieldStyle} value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            )}

          {error && <p role="alert" style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--gb-danger)', textAlign: 'center' }}>{error}</p>}
          <button
            onClick={submit}
            disabled={busy || nothingNew}
            style={{ width: '100%', marginTop: 18, padding: '11px 12px', borderRadius: 50, border: 'none', background: BLUE, color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', opacity: busy || nothingNew ? 0.55 : 1 }}
          >
            {busy ? 'Saving…' : 'Submit Details'}
          </button>
        </>
      )}
    </div>
  );
}
