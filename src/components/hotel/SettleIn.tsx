'use client';

import Link from 'next/link';
import type { HotelSettle } from '@/content/hotels';
import { useHotelStay } from '@/store/hotelStay';
import { CopyButton } from './HotelButtons';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { useHydrated, useStay } from './useStay';
import s from './hotel.module.css';

function Action({ action }: { action: NonNullable<HotelSettle['action']> }) {
  const { base, openRequest, openDial } = useHotel();
  if ('copy' in action) return <CopyButton text={action.copy} label={action.label} />;
  if ('request' in action)
    return (
      <button type="button" className={s.mini} onClick={() => openRequest(action.request)}>
        {action.label}
      </button>
    );
  if ('dial' in action)
    return (
      <button type="button" className={s.mini} onClick={openDial}>
        {action.label}
      </button>
    );
  return (
    <Link className={s.mini} href={`${base}/${action.href}`}>
      {action.label}
    </Link>
  );
}

/** The first things to sort in the room, to tick off one by one; the ticks stay on the phone. */
export function SettleIn() {
  const { hotel } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const toggleDone = useHotelStay((state) => state.toggleDone);
  const items = hotel.settle;
  const isDone = (id: string) => hydrated && stay.done.includes(id);
  const done = items.filter((item) => isDone(item.id)).length;
  const all = done === items.length;

  return (
    <div className={s.settle} data-all={all || undefined}>
      <div className={s.progress}>
        <p className={s.progressText} aria-live="polite">
          {all ? (
            <>
              <HotelIcon name="check" /> All set. Enjoy your stay!
            </>
          ) : (
            `${done} of ${items.length} done`
          )}
        </p>
        <span className={s.progressBar} aria-hidden="true">
          <span style={{ width: `${(done / items.length) * 100}%` }} />
        </span>
      </div>
      <ul className={s.settleList}>
        {items.map((item) => {
          const ticked = isDone(item.id);
          return (
            <li key={item.id} className={s.settleItem} data-done={ticked || undefined}>
              <span className={s.settleIcon}>
                <HotelIcon name={item.icon} />
              </span>
              <div className={s.settleText}>
                <p className={s.settleTitle}>{item.title}</p>
                <p className={s.settleDetail}>{item.detail}</p>
                {item.action && <Action action={item.action} />}
              </div>
              <button
                type="button"
                className={s.tick}
                aria-pressed={ticked}
                aria-label={`Done: ${item.title}`}
                onClick={() => toggleDone(hotel.slug, item.id)}
              >
                <HotelIcon name="check" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
