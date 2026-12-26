import type { HotelIconName, HotelPlace } from '@/content/hotels';
import { HotelIcon } from './HotelIcon';
import { PlaceCrop } from './HotelMap';
import s from './hotel.module.css';

function Thumb({ place, icon, className }: { place: HotelPlace; icon: HotelIconName; className: string }) {
  return place.photo ? (
    <img
      className={className}
      src={place.photo.src}
      alt=""
      width={place.photo.w}
      height={place.photo.h}
      loading="lazy"
      decoding="async"
    />
  ) : place.at ? (
    <PlaceCrop at={place.at} icon={icon} />
  ) : (
    <HotelIcon name={icon} />
  );
}

/** A place as a row: a thumbnail, its name, what it is, and how far. Opens directions. */
export function PlaceRow({ place, away, icon }: { place: HotelPlace; away?: string; icon: HotelIconName }) {
  const pin = place.icon ?? icon;
  return (
    <li>
      <a className={s.place} href={place.maps} target="_blank" rel="noopener noreferrer">
        <span className={s.placeThumb}>
          <Thumb place={place} icon={pin} className={s.placeImg} />
        </span>
        <span className={s.placeText}>
          <span className={s.placeName}>{place.name}</span>
          <span className={s.placeMeta}>{[place.kind, place.note].filter(Boolean).join(' · ')}</span>
          {place.photo?.caption && <span className={s.placeMeta}>Photo: {place.photo.caption}</span>}
          {away && (
            <span className={s.placeAway}>
              <HotelIcon name={away.endsWith('walk') ? 'walk' : 'pin'} />
              {away}
            </span>
          )}
        </span>
        <HotelIcon name="chevron" className={s.chev} />
      </a>
    </li>
  );
}

/** A place as a card with a big photo, for the page of places. */
export function PlaceCard({ place, away, icon }: { place: HotelPlace; away?: string; icon: HotelIconName }) {
  const pin = place.icon ?? icon;
  return (
    <a className={s.card} href={place.maps} target="_blank" rel="noopener noreferrer">
      <span className={s.cardMedia}>
        <Thumb place={place} icon={pin} className={s.cardImg} />
        {place.photo?.caption && <span className={s.cardCaption}>{place.photo.caption}</span>}
      </span>
      <span className={s.cardName}>{place.name}</span>
      <span className={s.cardMeta}>{[place.kind, away].filter(Boolean).join(' · ')}</span>
      {place.note && <span className={s.cardNote}>{place.note}</span>}
    </a>
  );
}
