import type { CSSProperties } from 'react';
import type { LatLng } from '@/content/stays';
import type { Hotel, HotelIconName } from '@/content/hotels';
import { TILE, metresPerPx, offsetPx, tilesAround, type TileBlock } from '@/components/stay/map';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/**
 * OpenStreetMap tiles laid side by side, centred on a point, as the stay guide draws its
 * maps: nothing to load or scroll-trap, and the page's own pins sit on top.
 */
function Tiles({ block }: { block: TileBlock }) {
  const style = {
    width: block.cols * TILE,
    gridTemplateColumns: `repeat(${block.cols}, ${TILE}px)`,
    transform: `translate(${(-block.x).toFixed(1)}px, ${(-block.y).toFixed(1)}px)`,
  } satisfies CSSProperties;
  return (
    <span className={s.tiles} style={style} aria-hidden="true">
      {block.tiles.map((tile) => (
        <img key={tile.key} src={tile.src} alt="" width={TILE} height={TILE} loading="lazy" decoding="async" draggable={false} />
      ))}
    </span>
  );
}

const MAP_ZOOM = 14;
/** How far round the point the area reaches, where the point is the area rather than the hotel. */
const AREA_METRES = 500;

/** The hotel, or the area it is in, with the metro stations around it. */
export function HotelMap({ location, name }: { location: Hotel['location']; name: string }) {
  const block = tilesAround(location.at, MAP_ZOOM, 760, 240);
  const area = (2 * AREA_METRES) / metresPerPx(location.at[0], MAP_ZOOM);
  const label = location.exact
    ? `Map of where ${name} is, in ${location.label}, with the stations nearby`
    : `Map of ${location.label}, with the stations nearby`;
  return (
    <figure className={s.mapFig}>
      <div className={s.mapView} role="img" aria-label={label}>
        <Tiles block={block} />
        {!location.exact && <span className={s.mapArea} style={{ width: area, height: area }} />}
        {location.pins?.map((pin) => {
          const { dx, dy } = offsetPx(location.at, pin.at, MAP_ZOOM);
          return (
            <span
              key={pin.name}
              className={(pin.side ?? (dx < 0 ? 'west' : 'east')) === 'west' ? `${s.mapPin} ${s.mapPinWest}` : s.mapPin}
              style={{ left: `calc(50% + ${dx.toFixed(1)}px)`, top: `calc(50% + ${dy.toFixed(1)}px)` }}
            >
              <HotelIcon name={pin.icon} />
              <span className={s.mapPinName}>{pin.name}</span>
            </span>
          );
        })}
        {location.exact && (
          <span className={s.hotelPin}>
            <HotelIcon name="bed" />
          </span>
        )}
      </div>
      <figcaption className={s.mapCap}>
        {!location.exact && <span>The circle is {location.label}. </span>}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap contributors
        </a>
      </figcaption>
    </figure>
  );
}

/** A close-up of where one place is, for its card when there is no photo of it. */
export function PlaceCrop({ at, icon }: { at: LatLng; icon: HotelIconName }) {
  return (
    <span className={s.crop}>
      <Tiles block={tilesAround(at, 16, 200, 160)} />
      <span className={s.cropPin}>
        <HotelIcon name={icon} />
      </span>
    </span>
  );
}
