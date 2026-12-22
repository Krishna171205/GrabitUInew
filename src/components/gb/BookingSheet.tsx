'use client';
/** Cafe page entry points for "Book a table" and "Join waitlist", and the sheet behind them. */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MS } from '@/components/gb/kit';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { useCafePath } from '@/lib/skinContext';
import { createBooking, dayChip, fetchBookingInfo, fetchSlots, fmtDay, fmtTime, rememberBooking, type BookingInfo } from '@/lib/booking';

export type BookingMode = 'booking' | 'waitlist';
type Mode = BookingMode;
type Me = { name?: string | null; phone?: string | null };

const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '13px 14px', borderRadius: 14, border: '1px solid var(--gb-line-3)', fontSize: 15, fontFamily: 'inherit', background: '#fff' };
const label: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: 'var(--gb-muted)', textTransform: 'uppercase', letterSpacing: '.06em', margin: '16px 0 8px' };
const chip = (on: boolean): React.CSSProperties => ({ flex: 'none', padding: '10px 14px', borderRadius: 14, cursor: 'pointer', fontSize: 14, fontWeight: 800, fontFamily: 'inherit', border: on ? '2px solid var(--gb-primary)' : '1px solid var(--gb-line-3)', background: on ? 'var(--gb-primary-pale)' : '#fff', color: on ? 'var(--gb-primary)' : 'var(--gb-text)' });

export function BookingButtons({ slug }: { slug: string }) {
  const [info, setInfo] = useState<BookingInfo | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => {
    let alive = true;
    // Fail closed: any error leaves info null and both buttons hidden.
    fetchBookingInfo(slug).then(r => { if (alive && r.data) setInfo(r.data); });
    return () => { alive = false; };
  }, [slug]);
  if (!info || (!info.bookings_open && !info.waitlist_open)) return null;
  const btn: React.CSSProperties = { flex: 1, minHeight: 48, borderRadius: 14, border: '1.5px solid var(--gb-primary)', background: '#fff', color: 'var(--gb-primary)', fontSize: 14.5, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: 'inherit' };
  return (
    <>
      <div style={{ display: 'flex', gap: 10, margin: '12px 16px' }}>
        {info.bookings_open && <button type="button" style={btn} onClick={() => setMode('booking')}><MS name="event_seat" size={20} color="var(--gb-primary)" />Book a table</button>}
        {info.waitlist_open && <button type="button" style={btn} onClick={() => setMode('waitlist')}><MS name="hourglass_top" size={20} color="var(--gb-primary)" />Join waitlist</button>}
      </div>
      {mode && <BookingSheet slug={slug} info={info} mode={mode} onClose={() => setMode(null)} />}
    </>
  );
}

/**
 * A booking's form, for the sheet below and for any other page that books a table (the cafe landing's Book
 * page): who's coming (a booking needs a login, so the cafe can reach the guest; the waitlist just a phone),
 * how many, the day and a free time, and sending it, which opens the booking's own page.
 */
export function useBookingForm(slug: string, info: BookingInfo, mode: Mode) {
  const router = useRouter();
  const cafePath = useCafePath(slug);
  const tz = info.timezone;
  const [me, setMe] = useState<Me | null | undefined>(undefined); // undefined = still checking
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(() => dayChip(tz, 0));
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/proxy/grabit/auth/me', { headers: { 'x-grabbit-actor': 'customer' } })
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then((m: Me | null) => { setMe(m); if (m) { setName(n => n || m.name || ''); setPhone(p => p || (m.phone ?? '').replace(/\D/g, '').slice(-10)); } });
  }, []);

  useEffect(() => {
    if (mode !== 'booking') return;
    let alive = true;
    setSlots(null); setSlot('');
    fetchSlots(slug, date, party).then(r => { if (!alive) return; setSlots(r.data?.slots ?? []); if (r.error) setError(r.error); });
    return () => { alive = false; };
  }, [mode, slug, date, party]);

  const needLogin = mode === 'booking' && me === null;
  const phoneOk = /^\d{10}$/.test(phone);
  const ready = !!name.trim() && !busy && (mode === 'booking' ? !!slot && !!me : phoneOk);

  async function submit() {
    setBusy(true); setError('');
    const r = await createBooking(slug, mode === 'booking'
      ? { kind: 'booking', guest_name: name.trim(), party_size: party, slot_start: slot, note: note.trim() || undefined }
      : { kind: 'waitlist', guest_name: name.trim(), guest_phone: phone, party_size: party });
    setBusy(false);
    if (!r.data) { setError(r.error ?? ''); return; }
    rememberBooking(r.data);
    router.push(cafePath(`/booking/${r.data.id}?token=${encodeURIComponent(r.data.token)}`));
  }

  return {
    tz, needLogin, ready, busy, error, submit,
    loginHref: `/login?next=${encodeURIComponent(cafePath(''))}`,
    /** The days a table can be booked, today first, as YYYY-MM-DD. */
    days: Array.from({ length: info.days_ahead + 1 }, (_, i) => dayChip(tz, i)),
    name, setName, phone, setPhone, party, setParty, date, setDate, slots, slot, setSlot, note, setNote,
  };
}

function BookingSheet({ slug, info, mode, onClose }: { slug: string; info: BookingInfo; mode: Mode; onClose: () => void }) {
  useBodyScrollLock();
  const {
    tz, needLogin, ready, busy, error, submit, loginHref, days,
    name, setName, phone, setPhone, party, setParty, date, setDate, slots, slot, setSlot, note, setNote,
  } = useBookingForm(slug, info, mode);

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(15,23,42,.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div role="dialog" aria-label={mode === 'booking' ? 'Book a table' : 'Join waitlist'} onClick={e => e.stopPropagation()}
        style={{ background: '#fff', width: '100%', maxWidth: 520, maxHeight: '92dvh', overflowY: 'auto', borderRadius: '24px 24px 0 0', padding: '20px 18px calc(20px + env(safe-area-inset-bottom))' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="gb-serif" style={{ fontSize: 22, fontWeight: 500, color: 'var(--gb-text-strong)' }}>{mode === 'booking' ? 'Book a table' : 'Join the waitlist'}</div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid var(--gb-line)', background: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><MS name="close" size={20} color="var(--gb-ink)" /></button>
        </div>

        {needLogin ? (
          <div style={{ textAlign: 'center', padding: '28px 0 8px' }}>
            <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 600, lineHeight: 1.45 }}>Log in so the cafe can reach you about your table.</div>
            <Link href={loginHref} style={{ display: 'block', marginTop: 16, background: 'var(--gb-primary)', color: '#fff', borderRadius: 14, padding: 14, fontSize: 15, fontWeight: 800 }}>Log in</Link>
          </div>
        ) : (
          <>
            {mode === 'booking' && (
              <>
                <div style={label}>Date</div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {days.map((d, i) => (
                    <button key={d} type="button" style={chip(d === date)} onClick={() => setDate(d)}>{i === 0 ? 'Today' : fmtDay(`${d}T12:00:00Z`, 'UTC')}</button>
                  ))}
                </div>
              </>
            )}

            <div style={label}>Party size</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button type="button" aria-label="Fewer guests" disabled={party <= 1} onClick={() => setParty(p => p - 1)} style={{ ...chip(false), width: 44, height: 44, padding: 0 }}>-</button>
              <span style={{ fontSize: 20, fontWeight: 800, minWidth: 28, textAlign: 'center' }}>{party}</span>
              <button type="button" aria-label="More guests" disabled={party >= info.max_party} onClick={() => setParty(p => p + 1)} style={{ ...chip(false), width: 44, height: 44, padding: 0 }}>+</button>
            </div>

            {mode === 'booking' && (
              <>
                <div style={label}>Time</div>
                {slots === null ? <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 600 }}>Checking tables...</div>
                  : slots.length === 0 ? <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 600 }}>No tables free that day</div>
                  : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))', gap: 8 }}>
                      {slots.map(s => <button key={s} type="button" style={chip(s === slot)} onClick={() => setSlot(s)}>{fmtTime(s, tz)}</button>)}
                    </div>}
              </>
            )}

            <div style={label}>Name</div>
            <input style={field} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
            {mode === 'waitlist' && (
              <>
                <div style={label}>Phone</div>
                <input style={field} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 digit mobile number" inputMode="numeric" autoComplete="tel" />
              </>
            )}
            {mode === 'booking' && (
              <>
                <div style={label}>Note (optional)</div>
                <input style={field} value={note} onChange={e => setNote(e.target.value)} placeholder="Birthday, high chair, window seat..." maxLength={200} />
              </>
            )}

            {error && <div role="alert" style={{ marginTop: 14, fontSize: 13.5, fontWeight: 700, color: 'var(--gb-danger)' }}>{error}</div>}
            <button type="button" onClick={submit} disabled={!ready}
              style={{ marginTop: 18, width: '100%', border: 'none', borderRadius: 16, padding: 16, fontSize: 16, fontWeight: 800, color: '#fff', background: ready ? 'var(--gb-primary)' : 'var(--gb-muted-3)', cursor: ready ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
              {busy ? 'Sending...' : mode === 'booking' ? 'Request table' : 'Join waitlist'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
