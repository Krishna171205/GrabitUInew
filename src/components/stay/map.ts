import type { LatLng } from '@/content/stays';

/** OpenStreetMap's standard tiles are 256px squares on the Web Mercator grid. */
export const TILE = 256;

/** Where a point falls on the whole world's map at a zoom, in pixels from its top left. */
export function worldPx([lat, lng]: LatLng, zoom: number) {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export interface TileBlock {
  tiles: { key: string; src: string }[];
  /** The block is `cols` tiles across, in rows from the top left. */
  cols: number;
  rows: number;
  /** Where the point is in the block, in pixels from its top left. */
  x: number;
  y: number;
}

/** The tiles that cover `halfW` pixels either side of a point and `halfH` above and below it. */
export function tilesAround(at: LatLng, zoom: number, halfW: number, halfH: number): TileBlock {
  const { x, y } = worldPx(at, zoom);
  const x0 = Math.floor((x - halfW) / TILE);
  const x1 = Math.floor((x + halfW) / TILE);
  const y0 = Math.floor((y - halfH) / TILE);
  const y1 = Math.floor((y + halfH) / TILE);
  const tiles: TileBlock['tiles'] = [];
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      tiles.push({ key: `${zoom}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png` });
  return { tiles, cols: x1 - x0 + 1, rows: y1 - y0 + 1, x: x - x0 * TILE, y: y - y0 * TILE };
}

/** How far `to` sits from `from` on a map at this zoom, in pixels. */
export function offsetPx(from: LatLng, to: LatLng, zoom: number) {
  const a = worldPx(from, zoom);
  const b = worldPx(to, zoom);
  return { dx: b.x - a.x, dy: b.y - a.y };
}

/** Metres one pixel covers at this latitude and zoom. */
export const metresPerPx = (lat: number, zoom: number) =>
  (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (TILE * 2 ** zoom);

/** The straight-line distance between two points, in kilometres. */
export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "0.8 km" under 10 km, "19 km" past it. */
export const formatKm = (km: number) => (km < 9.95 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);
