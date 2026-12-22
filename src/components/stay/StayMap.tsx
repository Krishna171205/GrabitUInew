import type { CSSProperties } from 'react';
import type { LatLng, Stay, StayIconName } from '@/content/stays';
import { StayIcon } from './StayIcon';
import { TILE, metresPerPx, offsetPx, tilesAround, type TileBlock } from './map';
import s from './stay.module.css';

/**
 * Maps drawn from OpenStreetMap tiles laid side by side, not an embedded map: nothing to
 * load or scroll-trap, and the page's own pins sit on top. The block is centred on the
 * point, so the point stays in the middle at any width.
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
/** How far round the point a listing's area reaches, where the point is not the home itself. */
const AREA_METRES = 500;

/** The neighbourhood: the home, or the area it is in, and a few landmarks. */
export function StayMap({ location }: { location: NonNullable<Stay['location']> }) {
  const block = tilesAround(location.at, MAP_ZOOM, 760, 300);
  const area = (2 * AREA_METRES) / metresPerPx(location.at[0], MAP_ZOOM);
  const label = location.exact ? `Map of where the home is in ${location.label}` : `Map of the area the home is in, ${location.label}`;
  return (
    <figure className={s.mapFig}>
      <div className={s.mapView} role="img" aria-label={label}>
        <Tiles block={block} />
        {!location.exact && <span className={s.area} style={{ width: area, height: area }} />}
        {location.pins?.map((pin) => {
          const { dx, dy } = offsetPx(location.at, pin.at, MAP_ZOOM);
          return (
            <span
              key={pin.name}
              className={dx < 0 ? `${s.mapPin} ${s.mapPinWest}` : s.mapPin}
              style={{ left: `calc(50% + ${dx.toFixed(1)}px)`, top: `calc(50% + ${dy.toFixed(1)}px)` }}
            >
              <StayIcon name={pin.icon} />
              <span className={s.mapPinName}>{pin.name}</span>
            </span>
          );
        })}
        <span className={s.homePin}>
          <StayIcon name="home" />
        </span>
      </div>
      <a className={s.osm} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        © OpenStreetMap contributors
      </a>
    </figure>
  );
}

/** A close-up of where one place is, for its card when there is no photo of it. */
export function PlaceMap({ at, icon }: { at: LatLng; icon: StayIconName }) {
  return (
    <span className={s.crop}>
      <Tiles block={tilesAround(at, 16, 200, 200)} />
      <span className={s.cropPin}>
        <StayIcon name={icon} />
      </span>
    </span>
  );
}
