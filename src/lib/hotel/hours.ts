/**
 * Opening hours for a hotel's restaurants, services and menu. They are kept as 24-hour
 * "HH:MM" windows in the hotel's own time zone, so the guide can say what's open now
 * whatever time zone the guest's phone is set to.
 */

/** One daily window, 24-hour "HH:MM". A `to` before `from` runs past midnight: 17:00–00:30. */
export interface HotelWindow {
  from: string;
  to: string;
}

/** A day's windows, or 'always' for round the clock. */
export type HotelHours = readonly HotelWindow[] | 'always';

/** Minutes in a day. */
export const DAY = 24 * 60;

/** "07:30" → 450. */
export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`Not a 24-hour time: ${hhmm}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

const clocks = new Map<string, Intl.DateTimeFormat>();

/** The hotel's clock and calendar at an instant: minutes past midnight, and the day as YYYY-MM-DD. */
export function hotelClock(at: number, timeZone: string): { minutes: number; day: string } {
  let clock = clocks.get(timeZone);
  if (!clock) {
    clock = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    clocks.set(timeZone, clock);
  }
  const parts = clock.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '0';
  return {
    minutes: (Number(part('hour')) % 24) * 60 + Number(part('minute')),
    day: `${part('year')}-${part('month')}-${part('day')}`,
  };
}

/** Whether a window holds a minute of the day. A window from a time to the same time is all day. */
export function inWindow(window: HotelWindow, minute: number): boolean {
  const from = toMinutes(window.from) % DAY;
  const to = toMinutes(window.to) % DAY;
  if (from === to) return true;
  return from < to ? minute >= from && minute < to : minute >= from || minute < to;
}

export function isOpen(hours: HotelHours, minute: number): boolean {
  return hours === 'always' || hours.some((window) => inWindow(window, minute));
}

/** Minutes from `minute` until the hours next open: 0 when they're open now. */
export function minutesToOpen(hours: HotelHours, minute: number): number {
  if (hours === 'always' || isOpen(hours, minute)) return 0;
  return Math.min(...hours.map((window) => (toMinutes(window.from) - minute + DAY) % DAY));
}

/** "07:00" → "7 AM", "10:30" → "10:30 AM", "00:30" → "12:30 AM". `period: false` leaves off AM or PM. */
export function formatTime(hhmm: string, period = true): string {
  const total = toMinutes(hhmm) % DAY;
  const h = Math.floor(total / 60);
  const m = total % 60;
  const clock = `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
  return period ? `${clock} ${h < 12 ? 'AM' : 'PM'}` : clock;
}

/** A minute of the day as a time: 1230 → "8:30 PM". */
export function formatMinute(minute: number): string {
  const total = ((Math.round(minute) % DAY) + DAY) % DAY;
  return formatTime(`${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`);
}

/** "7–10:30 AM" within one half of the day, "5 PM–12:30 AM" across it. */
export function formatWindow(window: HotelWindow): string {
  const from = toMinutes(window.from);
  const to = toMinutes(window.to);
  // Noon starts the second half: 9:00–12:00 reads "9 AM–12 PM", not "9–12 PM".
  const oneHalf = from < to && from < 720 === to < 720;
  return `${formatTime(window.from, !oneHalf)}–${formatTime(window.to)}`;
}

/** "24 hours", or each window: "12:30–3 PM, 7–11 PM". */
export function formatHours(hours: HotelHours): string {
  return hours === 'always' ? '24 hours' : hours.map(formatWindow).join(', ');
}

/** What the hours mean right now: "Open till 10 PM", "Opens at 6 AM" or "Open 24 hours". */
export function openLabel(hours: HotelHours, minute: number): { open: boolean; label: string } {
  if (hours === 'always') return { open: true, label: 'Open 24 hours' };
  const now = hours.find((window) => inWindow(window, minute));
  if (now) return { open: true, label: `Open till ${formatTime(now.to)}` };
  const wait = minutesToOpen(hours, minute);
  const next = hours.find((window) => (toMinutes(window.from) - minute + DAY) % DAY === wait);
  return { open: false, label: next ? `Opens at ${formatTime(next.from)}` : 'Closed' };
}
