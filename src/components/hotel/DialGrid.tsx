import type { HotelDial } from '@/content/hotels';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/** The room phone's extensions, as big numbers to read across the room. */
export function DialGrid({ dial, note }: { dial: HotelDial[]; note?: string }) {
  return (
    <div className={s.dial}>
      <ul className={s.dialGrid}>
        {dial.map((d) => (
          <li key={d.label} className={s.dialTile}>
            <HotelIcon name={d.icon} className={s.dialIcon} />
            <span className={s.dialExt} data-long={d.ext.length > 2 ? '' : undefined}>
              {d.ext}
            </span>
            <span className={s.dialLabel}>{d.label}</span>
          </li>
        ))}
      </ul>
      {note && <p className={s.dialNote}>{note}</p>}
    </div>
  );
}
