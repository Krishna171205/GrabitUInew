import { MS } from '@/components/gb/kit';
import { fmtDay, fmtTime, type GuestBooking } from '@/lib/booking';

const STATUS: Record<string, { label: string; sub: string; color: string; bg: string }> = {
  requested: { label: 'Requested', sub: 'Waiting for the cafe to confirm', color: '#9A6400', bg: '#FDF3E0' },
  booked: { label: 'Confirmed', sub: 'Your table is confirmed', color: '#15803D', bg: '#E8F7EE' },
  declined: { label: 'Declined', sub: 'The cafe could not take this booking', color: '#B91C1C', bg: '#FDECEC' },
  seated: { label: 'Seated', sub: 'Enjoy your visit', color: 'var(--gb-primary)', bg: 'var(--gb-primary-soft)' },
  cancelled: { label: 'Cancelled', sub: 'This booking was cancelled', color: '#64748B', bg: '#F1F5F9' },
  completed: { label: 'Completed', sub: 'Thanks for visiting', color: '#64748B', bg: '#F1F5F9' },
  no_show: { label: 'No show', sub: 'You did not arrive in time', color: '#64748B', bg: '#F1F5F9' },
};

export const canCancel = (b: GuestBooking) => b.status === 'requested' || b.status === 'booked';

/** Status pill + one-line meaning, shared by the status page and the My bookings list. */
export function statusOf(b: GuestBooking) {
  const s = STATUS[b.status] ?? { label: b.status, sub: '', color: '#64748B', bg: '#F1F5F9' };
  const queued = b.kind === 'waitlist' && b.status === 'requested';
  return { ...s, sub: queued ? (b.position ? `You are #${b.position} in line` : 'You are in line') : s.sub };
}

export function BookingSummary({ b, tz }: { b: GuestBooking; tz: string }) {
  const s = statusOf(b);
  return (
    <div style={{ background: '#fff', border: '1px solid var(--gb-line)', borderRadius: 20, padding: 18, boxShadow: '0 12px 28px -18px rgba(15,23,42,.35)' }}>
      <span style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 800, color: s.color, background: s.bg }}>{s.label}</span>
      <div style={{ marginTop: 10, fontSize: 17, fontWeight: 800, color: 'var(--gb-text-strong)' }}>{s.sub}</div>
      <div style={{ marginTop: 14, display: 'grid', gap: 8, fontSize: 14.5, fontWeight: 600, color: 'var(--gb-text)' }}>
        <div style={{ display: 'flex', gap: 8 }}><MS name="storefront" size={19} color="var(--gb-muted)" />{b.cafe_name}</div>
        {b.kind === 'booking' && b.slot_start && <div style={{ display: 'flex', gap: 8 }}><MS name="schedule" size={19} color="var(--gb-muted)" />{fmtDay(b.slot_start, tz)}, {fmtTime(b.slot_start, tz)}</div>}
        <div style={{ display: 'flex', gap: 8 }}><MS name="group" size={19} color="var(--gb-muted)" />{b.party_size} {b.party_size === 1 ? 'guest' : 'guests'}</div>
        {b.table_name && <div style={{ display: 'flex', gap: 8 }}><MS name="table_restaurant" size={19} color="var(--gb-muted)" />Table {b.table_name}</div>}
      </div>
    </div>
  );
}
