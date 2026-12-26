import Link from 'next/link';
import { RoomPill } from './HeroBits';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/** The bar along the top of the guide's inner pages: back, the page's name and the room. */
export function HotelTop({ title, back, backLabel }: { title: string; back: string; backLabel: string }) {
  return (
    <header className={s.top}>
      <Link href={back} className={s.topBack} aria-label={backLabel}>
        <HotelIcon name="back" />
      </Link>
      <h1 className={s.topTitle}>{title}</h1>
      <RoomPill onDark />
    </header>
  );
}
