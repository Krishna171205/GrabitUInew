'use client';
/** Guest booking / waitlist status. Token-gated (no login); polls every 15s. */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { BookingSummary, canCancel } from '@/components/gb/BookingStatus';
import { cancelBooking, fetchBooking, fetchBookingInfo, rememberBooking, tokenForBooking, type GuestBooking } from '@/lib/booking';
import { useCafePath } from '@/lib/skinContext';

export default function BookingStatusPage() {
  const { id, slug } = useParams<{ slug: string; id: string }>();
  const cafePath = useCafePath(slug);
  const [token, setToken] = useState<string | null>(null);
  const [b, setB] = useState<GuestBooking | null>(null);
  const [tz, setTz] = useState('Asia/Kolkata');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const urlToken = useSearchParams().get('token');

  useEffect(() => {
    const t = urlToken || tokenForBooking(id);
    setToken(t);
    if (urlToken) rememberBooking({ id: Number(id), token: urlToken });
  }, [id, urlToken]);

  const load = useCallback(async () => {
    if (!token) return;
    const r = await fetchBooking(id, token);
    if (r.data) { setB(r.data); setError(''); } else setError(r.error ?? '');
  }, [id, token]);

  useEffect(() => {
    if (token === null) return;
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [token, load]);

  useEffect(() => { fetchBookingInfo(slug).then(r => { if (r.data) setTz(r.data.timezone); }); }, [slug]);

  async function cancel() {
    if (!token) return;
    setBusy(true);
    const r = await cancelBooking(id, token);
    setBusy(false);
    if (r.data) { setB(r.data); setError(''); } else setError(r.error ?? '');
  }

  return (
    <div className="gb-shell" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', padding: 'calc(18px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))' }}>
      <h1 className="gb-serif" style={{ fontSize: 26, fontWeight: 500, margin: '0 0 16px', color: 'var(--gb-text-strong)' }}>{b?.kind === 'waitlist' ? 'Your waitlist spot' : 'Your booking'}</h1>
      {b ? <BookingSummary b={b} tz={tz} />
        : <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--gb-muted)' }}>{token === '' ? 'This link is missing its access code.' : error || 'Loading...'}</div>}
      {b && error && <div role="alert" style={{ marginTop: 12, fontSize: 13.5, fontWeight: 700, color: 'var(--gb-danger)' }}>{error}</div>}
      {b && canCancel(b) && (
        <button type="button" onClick={cancel} disabled={busy} style={{ marginTop: 16, width: '100%', padding: 14, borderRadius: 16, border: '1.5px solid var(--gb-danger)', background: '#fff', color: 'var(--gb-danger)', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
          {busy ? 'Cancelling...' : b.kind === 'waitlist' ? 'Leave waitlist' : 'Cancel booking'}
        </button>
      )}
      <Link href={cafePath('')} style={{ display: 'block', marginTop: 18, textAlign: 'center', fontSize: 14, fontWeight: 800, color: 'var(--gb-primary)' }}>Back to {b?.cafe_name ?? 'the cafe'}</Link>
    </div>
  );
}
