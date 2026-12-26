'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { useHotelStay, type HotelDoor } from '@/store/hotelStay';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { Sheet, type SheetHandle } from './Sheet';
import { useHydrated, useStay } from './useStay';
import s from './hotel.module.css';

/** The sign on the door, set from the phone: housekeeping stays away, or comes in. */
function DoorSign() {
  const { hotel, toast } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const setDoor = useHotelStay((state) => state.setDoor);
  const door: HotelDoor = hydrated ? stay.door : 'none';

  function choose(next: HotelDoor) {
    const value = door === next ? 'none' : next;
    setDoor(hotel.slug, value);
    toast(
      value === 'dnd'
        ? 'Do not disturb is on. We won’t knock.'
        : value === 'clean'
          ? 'Housekeeping will come and make up your room.'
          : 'Your door sign is off.',
    );
  }

  return (
    <div className={s.door} data-door={door}>
      <span className={s.doorHole} aria-hidden="true" />
      <p className={s.doorLabel}>Your door sign</p>
      <div className={s.doorButtons} role="group" aria-label="Your door sign">
        <button type="button" className={s.doorButton} aria-pressed={door === 'dnd'} onClick={() => choose('dnd')}>
          <HotelIcon name="moon" />
          Do not disturb
        </button>
        <button type="button" className={s.doorButton} aria-pressed={door === 'clean'} onClick={() => choose('clean')}>
          <HotelIcon name="clean" />
          Make up my room
        </button>
      </div>
      <p className={s.doorNote}>
        {door === 'dnd'
          ? 'No knocks, no calls from housekeeping till you switch it off.'
          : door === 'clean'
            ? 'Housekeeping knows you’d like the room done.'
            : 'Tells housekeeping, without hanging a card on the door.'}
      </p>
    </div>
  );
}

/** Everything a guest might ring down for, a tap each, plus a line to the front desk. */
export function AskUs() {
  const { hotel, base, openRequest } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const more = useRef<SheetHandle>(null);
  const quick = hotel.requests.filter((r) => r.quick);
  const rest = hotel.requests.filter((r) => !r.quick);
  const sent = hydrated ? stay.requests.length + stay.orders.length : 0;

  return (
    <div className={s.ask}>
      <ul className={s.quick}>
        {quick.map((r) => (
          <li key={r.id}>
            <button type="button" className={s.quickButton} onClick={() => openRequest(r.id)}>
              <span className={s.quickIcon}>
                <HotelIcon name={r.icon} />
              </span>
              <span className={s.quickLabel}>{r.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <button type="button" className={s.ghost} onClick={() => more.current?.open()}>
          More we can help with
          <HotelIcon name="chevron" />
        </button>
      )}

      <div className={s.askSide}>
        <div className={s.askLinks}>
          <Link href={`${base}/requests#chat`} className={s.askLink}>
            <span className={s.askLinkIcon}>
              <HotelIcon name="chat" />
            </span>
            <span className={s.askLinkText}>
              <strong>Message the front desk</strong>
              <small>Anything at all, day or night</small>
            </span>
            <HotelIcon name="chevron" className={s.chev} />
          </Link>
          <Link href={`${base}/requests`} className={s.askLink}>
            <span className={s.askLinkIcon}>
              <HotelIcon name="receipt" />
            </span>
            <span className={s.askLinkText}>
              <strong>Your requests</strong>
              <small>{sent ? `${sent} so far · see where each one is` : 'See where each one is'}</small>
            </span>
            <HotelIcon name="chevron" className={s.chev} />
          </Link>
        </div>
        <DoorSign />
      </div>

      <Sheet ref={more} title="More we can help with">
        <ul className={s.moreList}>
          {rest.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className={s.moreRow}
                onClick={() => {
                  more.current?.close();
                  openRequest(r.id);
                }}
              >
                <span className={s.quickIcon}>
                  <HotelIcon name={r.icon} />
                </span>
                <span className={s.moreText}>
                  <strong>{r.label}</strong>
                  <small>{r.team}</small>
                </span>
                <HotelIcon name="chevron" className={s.chev} />
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
