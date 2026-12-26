'use client';

import { hotelClock } from '@/lib/hotel/hours';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { useHydrated, useNow, useStay } from './useStay';
import s from './hotel.module.css';

/** "Room 412", or a nudge to add it: every order and request goes to this room. */
export function RoomPill({ onDark }: { onDark?: boolean }) {
  const { hotel, openRoom } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const label = !hydrated ? 'Your room' : stay.room ? `Room ${stay.room}` : 'Add your room';
  return (
    <button
      type="button"
      className={onDark ? `${s.roomPill} ${s.roomPillOnDark}` : s.roomPill}
      onClick={() => openRoom()}
      data-empty={hydrated && !stay.room ? '' : undefined}
    >
      <HotelIcon name="key" />
      <span>{label}</span>
    </button>
  );
}

/** " · Good morning", on the hotel's clock, to follow the namaste; nothing until the page knows the time. */
export function Greeting() {
  const { hotel } = useHotel();
  const now = useNow(60_000);
  if (now === null) return null;
  const minute = hotelClock(now, hotel.timeZone).minutes;
  if (minute >= 4 * 60 && minute < 12 * 60) return <> · Good morning</>;
  if (minute >= 12 * 60 && minute < 17 * 60) return <> · Good afternoon</>;
  if (minute >= 17 * 60) return <> · Good evening</>;
  return null;
}
