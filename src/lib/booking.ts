/** Guest table bookings and walk-in waitlist: API shapes and small helpers (snake_case on the wire). */
export type BookingInfo = { bookings_open: boolean; waitlist_open: boolean; max_party: number; days_ahead: number; timezone: string };
export type GuestBooking = {
  id: number; token: string; kind: 'booking' | 'waitlist'; status: string; party_size: number;
  slot_start: string | null; table_name: string | null; position: number | null; cafe_name: string; cafe_slug: string;
};

const P = '/api/proxy/grabit';
const cafeUrl = (slug: string) => `${P}/cafes/${encodeURIComponent(slug)}`;

/** Parsed JSON or an error message to show the guest as-is. */
async function call<T>(url: string, init?: RequestInit): Promise<{ data?: T; error?: string; status: number }> {
  try {
    const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', 'x-grabbit-actor': 'customer' } });
    const d = await r.json().catch(() => null);
    if (r.ok) return { data: d as T, status: r.status };
    return { error: d?.error || d?.message || 'Something went wrong. Please try again.', status: r.status };
  } catch {
    return { error: 'No connection. Please try again.', status: 0 };
  }
}

export const fetchBookingInfo = (slug: string) => call<BookingInfo>(`${cafeUrl(slug)}/booking`);
export const fetchSlots = (slug: string, date: string, party: number) =>
  call<{ date: string; slots: string[] }>(`${cafeUrl(slug)}/booking/slots?date=${date}&party=${party}`);
export const createBooking = (slug: string, body: Record<string, unknown>) =>
  call<GuestBooking>(`${cafeUrl(slug)}/bookings`, { method: 'POST', body: JSON.stringify(body) });
export const fetchBooking = (id: number | string, token: string) => call<GuestBooking>(`${P}/bookings/${id}?token=${encodeURIComponent(token)}`);
export const cancelBooking = (id: number | string, token: string) =>
  call<GuestBooking>(`${P}/bookings/${id}/cancel?token=${encodeURIComponent(token)}`, { method: 'POST' });
export const fetchMyBookings = () => call<GuestBooking[]>(`${P}/bookings/mine`);

/** YYYY-MM-DD for `days` after today, as the clock reads in the cafe's timezone. */
export function dayChip(tz: string, days: number): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export const fmtTime = (iso: string, tz: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true });
export const fmtDay = (iso: string, tz: string) =>
  new Date(iso).toLocaleDateString('en-IN', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' });

// A guest reopens their booking later without logging in (waitlist has no login at all).
const KEY = 'grabbit_bookings';
export function rememberBooking(b: { id: number; token: string }): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY) || '{}'), [b.id]: b.token })); } catch { /* private mode */ }
}
export function tokenForBooking(id: number | string): string {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}')[id] ?? ''; } catch { return ''; }
}
