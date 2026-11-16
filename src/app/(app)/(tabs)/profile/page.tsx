'use client';
import Link from 'next/link';
import { openCookieSettings } from '@/lib/consent';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as Sentry from '@sentry/nextjs';
import { MS, NavSpacer } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { GeneratedAvatar } from '@/components/gb/GeneratedAvatar';
import { isRealOrder } from '@/components/gb/orders';
import { StreakCard } from '@/components/gb/StreakCard';
import type { RealCafe } from '@/components/gb/cards';
import type { StreakView } from '@/types/grabbit';
import type { StampStatus } from '@/lib/loyalty';
import { apiJsonOr } from '@/lib/api';
import { useSkin } from '@/lib/skinContext';

interface Me { customerId: number; name: string | null; email: string | null; phone: string; avatar_url: string | null; marketing_opt_in?: boolean; }
interface OrderView { status: string; payment_method: string; payment_status: string; total_amount: number; created_at: string; cafe_id?: number; }

/**
 * Index of the local calendar week (Monday to Sunday) a timestamp falls in.
 * The old version bucketed on floor(epoch / 7 days), which is a Thursday-to-Wednesday
 * UTC window, so "this week" rarely matched the week the customer is living in.
 */
function Stat({ icon, iconColor, iconBg, value, label, color }: { icon: string; iconColor: string; iconBg: string; value: string; label: string; color: string }) {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: iconBg, display: 'grid', placeItems: 'center', flex: 'none' }}>
        <MS name={icon} size={20} fill color={iconColor} />
      </div>
      <div style={{ textAlign: 'left' }}>
        <div style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 11, color: 'var(--gb-muted-2)', fontWeight: 700, marginTop: 1 }}>{label}</div>
      </div>
    </div>
  );
}

function fmtPoints(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

function MenuRow({ icon, label, href, badge, last }: { icon: string; label: string; href?: string; badge?: string; last?: boolean }) {
  const inner: ReactNode = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', borderBottom: last ? 'none' : '1px solid #F5EFE6' }}>
      <MS name={icon} size={22} color="var(--gb-muted)" />
      <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>{label}</span>
      {badge && <span style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gb-primary)', background: 'var(--gb-primary-soft)', padding: '3px 8px', borderRadius: 999 }}>{badge}</span>}
      <MS name="chevron_right" size={20} color="var(--gb-icon)" />
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default function ProfilePage() {
  const skin = useSkin();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [primaryCafe, setPrimaryCafe] = useState<RealCafe | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [ordersCount, setOrdersCount] = useState<number | null>(null);
  /** Loyalty is per-cafe, not pooled — a customer with 50 pts at Cafe A and
      20 at Cafe B has two separate balances, not 70 to spend anywhere. Keep
      every cafe with a real balance so the stat tile can show the true total
      while the breakdown below shows where it actually lives. */
  const [loyaltyRows, setLoyaltyRows] = useState<{ cafeName: string; cafeSlug: string; points: number }[]>([]);
  /** Khata lines with something to show, across every linked cafe (not just the
      first in the list): usually zero or one, but a regular at two cafes must see
      both. Empty until the reads land, and empty when nothing is owed anywhere. */
  const [credits, setCredits] = useState<{ owedPaise: number; limitPaise: number; cafeName: string; cafeSlug: string }[]>([]);
  const [streak, setStreak] = useState<StreakView | null>(null);
  const [stamp, setStamp] = useState<StampStatus | null>(null);
  const [favouritesCount, setFavouritesCount] = useState<number | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/proxy/grabit/auth/me').then((r) => {
        // A cookie the API no longer accepts (expired or revoked): the page would sit on
        // empty placeholders forever. Clear it and sign in again.
        if (r.status === 401) {
          fetch('/api/auth/logout', { method: 'POST' }).finally(() => { window.location.href = '/login'; });
          return null;
        }
        return r.ok ? r.json() : null;
      }),
      apiJsonOr<RealCafe[]>('/api/grabit/cafes', []),
    ]).then(([meData, allCafes]: [Me | null, RealCafe[]]) => {
      // A cafe's own address scopes every number below to that cafe.
      const cafes = skin ? allCafes.filter((c) => c.slug === skin) : allCafes;
      if (meData) { setMe(meData); setName(meData.name ?? ''); setEmail(meData.email ?? ''); }
      const cafe = cafes[0];
      setPrimaryCafe(cafe);
      if (meData?.customerId) {
        // Everything saved, across every cafe. The old per-cafe call only ever
        // counted the first cafe in the list.
        fetch('/api/proxy/grabit/favorites/mine')
          .then((r) => (r.ok ? r.json() : { items: [], cafes: [] }))
          .then((favs: { items: { cafe_slug?: string }[]; cafes: { slug?: string }[] }) =>
            setFavouritesCount(
              (favs.items ?? []).filter((i) => !skin || i.cafe_slug === skin).length +
              (favs.cafes ?? []).filter((c) => !skin || c.slug === skin).length))
          .catch(() => setFavouritesCount(0));
      }
      if (meData?.customerId) {
        fetch('/api/proxy/grabit/orders/mine')
          .then((r) => (r.ok ? r.json() : []))
          .then((orders: OrderView[]) => {
            // Same rule as the Orders tab, so this stat always matches what's
            // actually findable there (Active + Past).
            setOrdersCount(orders.filter((o) => isRealOrder(o) && (!skin || o.cafe_id === cafes[0]?.id)).length);
          })
          .catch(() => setOrdersCount(0));
        // Loyalty and khata both live per outlet, but the customer doesn't know or
        // care which cafe is "primary": ask the first few cafes and take the first
        // live answer. One cafe's empty tab must never hide another's dues, which is
        // exactly what the old primary-cafe-only reads did.
        const targets = cafes.slice(0, 8);
        Promise.all(
          targets.map((c) =>
            fetch(`/api/proxy/grabit/loyalty?cafeId=${c.id}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
              .then((b: { active?: boolean; points?: number | string } | null) => ({
                cafe: c,
                active: !!b?.active,
                points: Number(b?.points),
              })),
          ),
        ).then((rows) => {
          setLoyaltyRows(
            rows
              .filter((r) => r.active && Number.isFinite(r.points) && r.points > 0)
              .map((r) => ({ cafeName: r.cafe.name, cafeSlug: r.cafe.slug, points: r.points })),
          );
        });
        Promise.all(
          targets.map((c) =>
            fetch(`/api/proxy/grabit/credit?customerId=${meData.customerId}&cafeId=${c.id}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
              .then((d: { owed_paise?: number; limit_paise?: number } | null) => ({
                cafe: c,
                owed: Number(d?.owed_paise ?? 0),
                limit: Number(d?.limit_paise ?? 0),
              })),
          ),
        ).then((rows) => {
          setCredits(
            rows
              .filter((r) => Number.isFinite(r.owed) && Number.isFinite(r.limit) && (r.owed > 0 || r.limit > 0))
              .map((r) => ({ owedPaise: r.owed, limitPaise: r.limit, cafeName: r.cafe.name, cafeSlug: r.cafe.slug })),
          );
        });
        // Derived server-side over the whole history, in the cafe's timezone: the browser
        // saw only the last 50 orders and judged the week by the device clock.
        fetch('/api/proxy/grabit/streak/mine')
          .then((r) => (r.ok ? r.json() : null))
          .then((v: StreakView | null) => setStreak(v))
          .catch(() => setStreak(null));
      }
    });
  }, [skin]);

  // The primary cafe's own stamp card, when it runs one, takes over the streak card's reward line.
  useEffect(() => {
    if (!primaryCafe) { setStamp(null); return; }
    fetch(`/api/proxy/grabit/loyalty/stamps?cafeId=${primaryCafe.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: StampStatus | null) => setStamp(v))
      .catch(() => setStamp(null));
  }, [primaryCafe]);

  // One retry on a network-level failure (fetch throwing rather than a clean
  // HTTP error) — the direct-to-S3 PUT is a single flaky connection with no
  // server-side fallback, and a transient blip there shouldn't fail the upload.
  async function putWithRetry(url: string, file: File) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fetch(url, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      } catch (e) {
        if (attempt > 0) throw e;
      }
    }
  }

  /**
   * Shrink the picked photo before uploading. A phone camera JPEG is several MB
   * and this renders at 44-66px, so the full-resolution original is wasted
   * upload time on mobile and wasted storage forever. Re-encoding through a
   * canvas also normalises HEIC (which iOS hands over) to JPEG.
   * Returns the original file if the browser cannot decode it.
   */
  async function downscaleImage(file: File, maxDim = 512, quality = 0.85): Promise<File> {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      return file;
    }
    try {
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
      if (!blob) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } finally {
      bitmap.close();
    }
  }

  async function uploadAvatar(original: File) {
    setUploadingAvatar(true); setAvatarError('');
    try {
      if (!original.type.startsWith('image/')) throw new Error('Not an image');
      const file = await downscaleImage(original);

      const presignRes = await fetch(`/api/proxy/grabit/auth/avatar/presign?fileName=${encodeURIComponent(file.name)}&contentType=${encodeURIComponent(file.type)}`, { method: 'POST' });
      if (!presignRes.ok) throw new Error('Could not start upload');
      const { uploadUrl, publicUrl } = await presignRes.json();

      const putRes = await putWithRetry(uploadUrl, file);
      if (!putRes.ok) throw new Error('Upload failed');

      const saveRes = await fetch('/api/proxy/grabit/auth/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar_url: publicUrl }),
      });
      if (!saveRes.ok) throw new Error('Could not save photo');
      setMe((prev) => (prev ? { ...prev, avatar_url: publicUrl } : prev));
    } catch (e) {
      // The user gets a generic message (the raw error can carry the S3 bucket
      // hostname), but the real one has to reach us or the failure is invisible:
      // a browser fetch to S3 that 403s reports only "Load failed", because S3
      // omits CORS headers on error responses.
      console.error('avatar upload failed', e);
      Sentry.captureException(e, { tags: { feature: 'avatar-upload' } });
      setAvatarError('Could not upload photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  // Withdrawing promotional consent must be as easy as giving it (DPDP s.6(4)).
  async function setPromo(on: boolean) {
    setMe((prev) => (prev ? { ...prev, marketing_opt_in: on } : prev));
    const r = await fetch('/api/proxy/grabit/auth/profile', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marketing_opt_in: on }),
    }).catch(() => null);
    if (!r?.ok) setMe((prev) => (prev ? { ...prev, marketing_opt_in: !on } : prev));
  }

  // Right to access and erasure. The OTP login already verified who is asking.
  async function downloadMyData() {
    const r = await fetch('/api/proxy/grabit/auth/my-data').catch(() => null);
    if (!r?.ok) { alert('Could not download your data. Please try again.'); return; }
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: 'grabbit-my-data.json' });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount() {
    if (!window.confirm('Delete your Grabbit account? Your profile, saved addresses and favourites are removed and you are logged out on every device. This cannot be undone.')) return;
    const r = await fetch('/api/proxy/grabit/auth/account', { method: 'DELETE' }).catch(() => null);
    if (!r?.ok) { alert('Could not delete your account. Please try again or email support@letsgrabbit.com.'); return; }
    await logout();
  }

  const logout = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch {}
    router.push('/home');
    router.refresh();
  };

  const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !isValidEmail(email)) return;
    setSaving(true);
    try {
      await fetch('/api/proxy/grabit/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      setMe((prev) => (prev ? { ...prev, name: name.trim(), email: email.trim() } : prev));
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  const displayName = me?.name?.trim() || 'Set your name';
  const initial = (me?.name?.trim()?.[0] || me?.phone?.slice(-1) || '?').toUpperCase();

  return (
    <div className="gb-shell gb-shell-read gb-profile">
      {/* Who you are, and the streak that depends on you coming back: on a laptop
          these become the left column, so the espresso panel anchors the page
          instead of being a band across the top of a phone-width strip. */}
      <div className="gb-profile-side">
      {/* header */}
      <div style={{ background: 'var(--gb-hero)', paddingTop: 'calc(30px + env(safe-area-inset-top))', paddingLeft: 22, paddingRight: 22, paddingBottom: 58, color: '#fff', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 'calc(26px + env(safe-area-inset-top))', right: 22, display: 'flex', gap: 10, zIndex: 1 }}>
          <Link href="/notifications" style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MS name="notifications" size={20} /></Link>
          <Link href="/settings" style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MS name="settings" size={20} /></Link>
        </div>
        <div className="gb-id-row" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10 }}>
          <div style={{ position: 'relative', width: 92, height: 92, flex: 'none' }}>
            <div style={{ width: 92, height: 92, borderRadius: '50%', border: '3px solid rgba(255,255,255,.4)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 700, background: 'rgba(255,255,255,.16)' }}>
              {me?.avatar_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={me.avatar_url} alt="You" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                : <GeneratedAvatar seed={me?.name?.trim() || me?.phone || initial} size={92} />}
            </div>
            <button
              onClick={() => fileInput.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Change profile picture"
              style={{ position: 'absolute', bottom: -2, right: -2, width: 30, height: 30, borderRadius: '50%', background: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: uploadingAvatar ? 'wait' : 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.3)' }}
            >
              <MS name={uploadingAvatar ? 'hourglass_empty' : 'photo_camera'} size={16} color="var(--gb-primary)" />
            </button>
            <input
              ref={fileInput} type="file" accept="image/*" hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); e.target.value = ''; }}
            />
          </div>
          <div>
            <div className="gb-serif" style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.15 }}>{displayName}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,.78)', fontWeight: 500, marginTop: 3 }}>{me ? `+91 ${me.phone}` : ''}</div>
            <button onClick={() => setEditing((v) => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 10, background: 'rgba(255,255,255,.16)', padding: '5px 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, border: 'none', color: '#fff', cursor: 'pointer' }}>
              <MS name="edit" size={15} />Edit profile
            </button>
          </div>
        </div>
        {avatarError && <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 600, color: '#FFD9CF' }}>{avatarError}</div>}
      </div>

      {/* edit profile form */}
      {editing && (
        <form onSubmit={saveProfile} style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: 16 }}>
          <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-muted-2)', display: 'block', marginBottom: 6 }}>Your name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" required
            style={{ width: '100%', padding: '12px 14px', border: '1.5px solid var(--gb-line-2)', borderRadius: 12, fontSize: 14.5, fontWeight: 500, marginBottom: 12, boxSizing: 'border-box' }} />
          <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-muted-2)', display: 'block', marginBottom: 6 }}>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required
            style={{ width: '100%', padding: '12px 14px', border: '1.5px solid var(--gb-line-2)', borderRadius: 12, fontSize: 14.5, fontWeight: 500, marginBottom: 14, boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" disabled={saving || !name.trim() || !isValidEmail(email)} style={{ flex: 1, background: 'var(--gb-ink)', color: '#fff', border: 'none', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => setEditing(false)} style={{ flex: 1, background: '#fff', border: '1.5px solid var(--gb-line-2)', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="gb-streak-slot" style={{ margin: '-30px 0 0', position: 'relative', zIndex: 2 }}>
        <StreakCard streak={streak} slug={primaryCafe?.slug} stamp={stamp} />
      </div>
      </div>

      <div className="gb-profile-main">
      {/* stats */}
      <div style={{ margin: '14px 16px 0', position: 'relative', zIndex: 1, background: '#fff', borderRadius: 20, border: '1px solid var(--gb-line-2)', boxShadow: 'var(--gb-shadow-pop)', display: 'flex', padding: '16px 4px' }}>
        <Link href="/orders" style={{ flex: 1, textAlign: 'center', borderRight: '1px solid var(--gb-line)', textDecoration: 'none' }}>
          <Stat icon="shopping_bag" iconColor="var(--gb-primary)" iconBg="var(--gb-primary-soft)" value={ordersCount === null ? '—' : String(ordersCount)} label="Orders" color="var(--gb-text)" />
        </Link>
        <Link href="/favourites" style={{ flex: 1, textAlign: 'center', borderRight: loyaltyRows.length === 0 ? 'none' : '1px solid var(--gb-line)', textDecoration: 'none' }}>
          <Stat icon="favorite" iconColor="#F4623A" iconBg="#FFEDE8" value={favouritesCount === null ? '—' : String(favouritesCount)} label="Favourites" color="#F4623A" />
        </Link>
        {loyaltyRows.length > 0 && (
          <Link href={loyaltyRows.length === 1 ? `/coins/${loyaltyRows[0].cafeSlug}` : '/coins'} style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
            {/* Coins are per cafe, so with several cafes show how many, never a pooled sum. */}
            <Stat icon="star" iconColor="#B8860B" iconBg="#FBF3DC" value={loyaltyRows.length === 1 ? fmtPoints(loyaltyRows[0].points) : `${loyaltyRows.length} cafes`} label="Coins" color="var(--gb-text)" />
          </Link>
        )}
      </div>

      {/* Points live per cafe, not in one pool — shown only once there's more
          than one balance to explain, so the common one-cafe case stays as
          just the stat tile above with nothing extra to read. */}
      {loyaltyRows.length > 1 && (
        <div style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <MS name="star" size={17} fill color="#B8860B" />
            <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--gb-text)' }}>Loyalty points by cafe</span>
          </div>
          {loyaltyRows.map((r, i) => (
            <div key={r.cafeSlug} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #F5EFE6' }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--gb-muted-2)' }}>{r.cafeName}</span>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--gb-text)' }}>{fmtPoints(r.points)} pts</span>
            </div>
          ))}
          <div style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 8 }}>
            Points are earned and redeemed per cafe, not shared across them.
          </div>
        </div>
      )}

      {/* Grabbit Credits is each cafe's khata line: how much credit this phone
          holds there, what is owed on it, and the way to pay. No granted line
          anywhere falls back to the wallet's own coming-soon, which is a different
          facility that genuinely isn't live. */}
      {primaryCafe && credits.length === 0 && (
        <div style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 13 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#F4EBDF', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <MS name="account_balance_wallet" size={23} fill color="var(--gb-primary)" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>Grabbit Credits</div>
            <div style={{ fontSize: 12.5, color: 'var(--gb-muted-2)', fontWeight: 600 }}>Pay from your balance, soon</div>
          </div>
          <span style={{ border: '1.5px solid var(--gb-line-2)', color: 'var(--gb-muted-2)', fontSize: 12.5, fontWeight: 800, padding: '9px 14px', borderRadius: 11 }}>Coming soon</span>
        </div>
      )}
      {credits.filter((c) => c.owedPaise > 0).length > 1 && (
        <Link
          href="/dues"
          style={{ margin: '16px 16px 0', background: 'var(--gb-ink)', borderRadius: 18, padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 13, textDecoration: 'none' }}
        >
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <MS name="account_balance_wallet" size={23} fill color="#fff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#fff' }}>
              {inr(credits.reduce((s, c) => s + c.owedPaise, 0) / 100)} due across {credits.filter((c) => c.owedPaise > 0).length} cafés
            </div>
            <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Pay it all in one go</div>
          </div>
          <MS name="chevron_right" size={20} color="#fff" />
        </Link>
      )}
      {credits.map((c) => (
        <div key={c.cafeSlug} style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: '15px 16px', display: 'flex', alignItems: 'center', gap: 13 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#F4EBDF', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <MS name="account_balance_wallet" size={23} fill color="var(--gb-primary)" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>Grabbit Credits · {c.cafeName}</div>
            <div style={{ fontSize: 12.5, color: 'var(--gb-muted-2)', fontWeight: 600 }}>
              {c.owedPaise > 0
                ? c.limitPaise > 0
                  ? `${inr(c.owedPaise / 100)} due · ${inr(c.limitPaise / 100)} line`
                  : `${inr(c.owedPaise / 100)} due`
                : `${inr(c.limitPaise / 100)} line · all clear`}
            </div>
          </div>
          <Link href={`/${c.cafeSlug}/dues`} style={{ background: 'var(--gb-ink)', color: '#fff', fontSize: 12.5, fontWeight: 800, padding: '9px 18px', borderRadius: 11, textDecoration: 'none' }}>
            {c.owedPaise > 0 ? 'Pay' : 'View'}
          </Link>
        </div>
      ))}

      {/* menu list */}
      <div style={{ margin: '20px 16px 16px', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, overflow: 'hidden' }}>
        <MenuRow icon="receipt_long" label="Your orders" href="/orders" />
        <MenuRow icon="event_seat" label="My bookings" href="/bookings" />
        <MenuRow icon="favorite" label="Favourites" href="/favourites" />
        <MenuRow icon="location_on" label="Saved addresses" href="/addresses" />
        <MenuRow icon="local_offer" label="Offers" href="/offers" />
        <MenuRow icon="help" label="Help & support" href="/support" />
        {me && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', borderBottom: '1px solid #F5EFE6', cursor: 'pointer' }}>
            <MS name="campaign" size={22} color="var(--gb-muted)" />
            <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>Offers on WhatsApp, SMS and email</span>
            <input
              type="checkbox"
              checked={!!me.marketing_opt_in}
              onChange={(e) => setPromo(e.target.checked)}
              aria-label="Receive offers on WhatsApp, SMS and email"
              style={{ width: 20, height: 20, accentColor: 'var(--gb-primary)' }}
            />
          </label>
        )}
        <button
          type="button"
          onClick={openCookieSettings}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}
        >
          <MS name="cookie" size={22} color="var(--gb-muted)" />
          <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>Cookie settings</span>
          <MS name="chevron_right" size={20} color="var(--gb-icon)" />
        </button>
        {me && (
          <button
            type="button"
            onClick={downloadMyData}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', background: 'none', border: 'none', borderTop: '1px solid #F5EFE6', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}
          >
            <MS name="download" size={22} color="var(--gb-muted)" />
            <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>Download my data</span>
            <MS name="chevron_right" size={20} color="var(--gb-icon)" />
          </button>
        )}
        {me && (
          <button
            type="button"
            onClick={deleteAccount}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', background: 'none', border: 'none', borderTop: '1px solid #F5EFE6', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}
          >
            <MS name="delete" size={22} color="var(--gb-danger)" />
            <span style={{ flex: 1, fontSize: 15, fontWeight: 700, color: 'var(--gb-danger)' }}>Delete account</span>
            <MS name="chevron_right" size={20} color="var(--gb-icon)" />
          </button>
        )}
      </div>

      <button onClick={logout} style={{ width: 'calc(100% - 32px)', margin: '4px 16px 0', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, color: 'var(--gb-danger)', fontSize: 14, fontWeight: 800 }}>
        <MS name="logout" size={19} />Log out
      </button>
      </div>

      <NavSpacer />
    </div>
  );
}
