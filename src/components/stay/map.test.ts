import { describe, expect, it } from 'vitest';
import { distanceKm, formatKm, metresPerPx, offsetPx, tilesAround, worldPx } from './map';

describe('stay map maths', () => {
  it('puts the equator and the prime meridian in the middle of the world', () => {
    expect(worldPx([0, 0], 0)).toEqual({ x: 128, y: 128 });
    expect(worldPx([0, 0], 2)).toEqual({ x: 512, y: 512 });
  });

  it('finds the tile a point is on, as OpenStreetMap numbers them', () => {
    // Central London at zoom 10 is the usual worked example: tile 511/340.
    const block = tilesAround([51.5074, -0.1278], 10, 0, 0);
    expect(block.tiles.map((t) => t.key)).toEqual(['10/511/340']);
    expect(block.tiles[0].src).toBe('https://tile.openstreetmap.org/10/511/340.png');
  });

  it('covers the box asked for, with the point inside the block', () => {
    const block = tilesAround([28.40108, 77.07182], 14, 600, 300);
    expect(block.tiles).toHaveLength(block.cols * block.rows);
    expect(block.x).toBeGreaterThanOrEqual(600);
    expect(block.cols * 256 - block.x).toBeGreaterThanOrEqual(600);
    expect(block.y).toBeGreaterThanOrEqual(300);
    expect(block.rows * 256 - block.y).toBeGreaterThanOrEqual(300);
  });

  it('measures offsets and distances that agree with each other', () => {
    const home = [28.40108, 77.07182] as const;
    const park = [28.4326, 77.09114] as const;
    const km = distanceKm(home, park);
    expect(km).toBeCloseTo(4.0, 1);
    const { dx, dy } = offsetPx(home, park, 14);
    expect(dx).toBeGreaterThan(0); // east
    expect(dy).toBeLessThan(0); // north
    expect((Math.hypot(dx, dy) * metresPerPx(home[0], 14)) / 1000).toBeCloseTo(km, 1);
  });

  it('writes distances the way a listing does', () => {
    expect(formatKm(0.8)).toBe('0.8 km');
    expect(formatKm(4.04)).toBe('4.0 km');
    expect(formatKm(10.7)).toBe('11 km');
    expect(formatKm(19.02)).toBe('19 km');
  });
});
