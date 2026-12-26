'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { formatHours, hotelClock, openLabel } from '@/lib/hotel/hours';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { Sheet, type SheetHandle } from './Sheet';
import { useSideScroll } from './useSideScroll';
import { useNow } from './useStay';
import s from './hotel.module.css';

/** The minute of the hotel's day, ticking; null until the page knows the time. */
function useHotelMinute(timeZone: string): number | null {
  const now = useNow(60_000);
  return now === null ? null : hotelClock(now, timeZone).minutes;
}

/**
 * The hotel's services as tiles in a row the guest slides by hand (swipe, or the arrows), two
 * tiles high; each opens what it is, when and how to ask for it.
 */
export function ServiceGrid({ title }: { title: string }) {
  const { hotel, openRequest } = useHotel();
  const minute = useHotelMinute(hotel.timeZone);
  const row = useSideScroll<HTMLUListElement>();
  const rowId = useId();
  const sheet = useRef<SheetHandle>(null);
  const [shown, setShown] = useState<number | null>(null);
  const service = shown === null ? undefined : hotel.services[shown];

  useEffect(() => {
    if (shown !== null) sheet.current?.open();
  }, [shown]);

  return (
    <>
      <div className={s.rowHead}>
        <h3 className={s.h3}>{title}</h3>
        <div className={s.rowArrows} hidden={!row.more}>
          <button
            type="button"
            className={s.rowArrow}
            aria-label="Earlier services"
            aria-controls={rowId}
            disabled={row.atStart}
            onClick={() => row.step(-1)}
          >
            <HotelIcon name="back" />
          </button>
          <button
            type="button"
            className={s.rowArrow}
            aria-label="More services"
            aria-controls={rowId}
            disabled={row.atEnd}
            onClick={() => row.step(1)}
          >
            <HotelIcon name="chevron" />
          </button>
        </div>
      </div>
      <ul ref={row.ref} id={rowId} className={s.services} aria-label={title}>
        {hotel.services.map((item, i) => {
          const status = item.open && minute !== null ? openLabel(item.open, minute) : undefined;
          const sub =
            status?.label ??
            (item.open ? formatHours(item.open) : item.request ? 'Ask from here' : item.dial ? `Dial ${item.dial}` : item.when);
          return (
            <li key={item.title}>
              <button type="button" className={s.service} onClick={() => setShown(i)}>
                <span className={s.serviceIcon} data-photo={item.photo ? '' : undefined}>
                  {item.photo ? (
                    <img src={item.photo.src} alt="" width={item.photo.w} height={item.photo.h} loading="lazy" decoding="async" />
                  ) : (
                    <HotelIcon name={item.icon} />
                  )}
                </span>
                <span className={s.serviceName}>{item.title}</span>
                {sub && (
                  <span className={s.serviceSub} data-open={status ? String(status.open) : undefined}>
                    {sub}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className={s.rowBar} hidden={!row.more} aria-hidden="true">
        <span style={{ left: `${row.thumb.left}%`, width: `${row.thumb.width}%` }} />
      </div>
      <Sheet ref={sheet} title={service?.title ?? ''} onClose={() => setShown(null)}>
        {service && (
          <div className={s.serviceSheet}>
            {service.photo ? (
              <figure className={s.serviceFigure}>
                <img src={service.photo.src} alt="" width={service.photo.w} height={service.photo.h} decoding="async" />
                {service.photo.caption && <figcaption>Photo: {service.photo.caption}</figcaption>}
              </figure>
            ) : (
              <span className={s.reqIcon}>
                <HotelIcon name={service.icon} />
              </span>
            )}
            {service.detail && <p className={s.serviceDetail}>{service.detail}</p>}
            {service.open && (
              <p className={s.serviceFact}>
                <HotelIcon name="clock" />
                <span>
                  {formatHours(service.open)}
                  {minute !== null && <strong> · {openLabel(service.open, minute).label}</strong>}
                </span>
              </p>
            )}
            {service.dial && (
              <p className={s.serviceFact}>
                <HotelIcon name="phone" />
                <span>
                  From your room phone, dial <strong>{service.dial}</strong>
                </span>
              </p>
            )}
            {service.request && (
              <button
                type="button"
                className={s.primary}
                onClick={() => {
                  sheet.current?.close();
                  openRequest(service.request!);
                }}
              >
                <HotelIcon name="send" />
                Ask now
              </button>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}

/** The hotel's restaurants and bar, with whether each is open now. */
export function EatIn() {
  const { hotel } = useHotel();
  const minute = useHotelMinute(hotel.timeZone);
  const outlets = hotel.dining.filter((outlet) => !outlet.menu);
  return (
    <ul className={s.outlets}>
      {outlets.map((outlet) => {
        const hours = outlet.hours.flatMap((meal) => (meal.open === 'always' ? [] : meal.open));
        const always = outlet.hours.some((meal) => meal.open === 'always');
        const status = minute === null ? undefined : openLabel(always ? 'always' : hours, minute);
        return (
          <li key={outlet.name} className={s.outlet}>
            <span className={s.outletIcon}>
              <HotelIcon name={outlet.icon} />
            </span>
            <span className={s.outletText}>
              <span className={s.outletName}>{outlet.name}</span>
              <span className={s.outletKind}>
                {outlet.kind} · {outlet.where}
              </span>
              {outlet.note && <span className={s.outletNote}>{outlet.note}</span>}
            </span>
            <span className={s.outletStatus} data-open={status ? String(status.open) : undefined}>
              {status?.label ?? formatHours(always ? 'always' : hours)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
