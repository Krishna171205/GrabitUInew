'use client';

import { useRef } from 'react';
import { CopyButton } from './HotelButtons';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { Sheet, type SheetHandle } from './Sheet';
import s from './hotel.module.css';

/** The hotel's address, large and in the local script, to hold up to an auto or cab driver. */
export function DriverCard() {
  const { hotel } = useHotel();
  const sheet = useRef<SheetHandle>(null);
  if (!hotel.address) return null;
  return (
    <div className={s.address}>
      <div className={s.addressText}>
        <p className={s.addressLabel}>Address for cabs{hotel.mock ? ' · sample' : ''}</p>
        <p className={s.addressLine}>{hotel.address}</p>
      </div>
      <div className={s.addressActions}>
        {hotel.addressLocal && (
          <button type="button" className={s.mini} onClick={() => sheet.current?.open()}>
            <HotelIcon name="car" />
            Show your driver
          </button>
        )}
        <CopyButton text={hotel.address} label="Copy" />
      </div>
      {hotel.addressLocal && (
        <Sheet ref={sheet} title="Show this to your driver">
          <div className={s.driver}>
            <p className={s.driverLocal} lang="hi">
              {hotel.addressLocal}
            </p>
            <p className={s.driverLatin}>{hotel.address}</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}
