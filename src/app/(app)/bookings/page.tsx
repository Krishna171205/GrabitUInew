'use client';
/** My bookings: the logged-in customer's last 10 table bookings and waitlist spots. */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookingSummary } from '@/components/gb/BookingStatus';
import { fetchBookingInfo, fetchMyBookings, type GuestBooking } from '@/lib/booking';

export default function MyBookingsPage() {
  const [list, setList] = useState<GuestBooking[] | null>(null);
  const [tz, setTz] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyBookings().then(async r => {
      setList(r.data ?? []);
      if (r.error) setError(r.status === 401 ? 'Log in to see your bookings.' : r.error);
      // Each cafe has its own timezone; one lookup per distinct cafe.
      for (const slug of new Set((r.data ?? []).map(b => b.cafe_slug))) {
        fetchBookingInfo(slug).then(i => { if (i.data) setTz(t => ({ ...t, [slug]: i.data!.timezone })); });
      }
    });
  }, []);

  return (
    <div className="gb-shell" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', padding: 'calc(18px + env(safe-area-inset-top)) 16px 24px' }}>
      <h1 className="gb-serif" style={{ fontSize: 26, fontWeight: 500, margin: '0 0 16px', color: 'var(--gb-text-strong)' }}>My bookings</h1>
      {list === null && <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--gb-muted)' }}>Loading...</div>}
      {error && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-danger)' }}>{error}{error.startsWith('Log in') && <> <Link href="/login?next=%2Fbookings" style={{ color: 'var(--gb-primary)' }}>Log in</Link></>}</div>}
      {list?.length === 0 && !error && <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--gb-muted)' }}>No bookings yet.</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {list?.map(b => (
          <Link key={b.id} href={`/${b.cafe_slug}/booking/${b.id}?token=${encodeURIComponent(b.token)}`} style={{ display: 'block' }}>
            <BookingSummary b={b} tz={tz[b.cafe_slug] ?? 'Asia/Kolkata'} />
          </Link>
        ))}
      </div>
    </div>
  );
}
