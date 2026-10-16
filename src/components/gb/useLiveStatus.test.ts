import { describe, expect, it } from 'vitest';
import { mergeStatuses, slugsToFetch } from './useLiveStatus';
import type { RealCafe } from './cards';

const c = (slug: string, extra: Partial<RealCafe> = {}) => ({ slug, name: slug, ...extra }) as RealCafe;

describe('mergeStatuses', () => {
  it('returns the same array when nothing applies', () => {
    const list = [c('a')];
    expect(mergeStatuses(list, {})).toBe(list);
  });
  it('fills only cafes lacking acceptingOrders', () => {
    const out = mergeStatuses([c('a'), c('b', { acceptingOrders: true })], {
      a: { acceptingOrders: false, reopensAt: 'x' },
      b: { acceptingOrders: false, reopensAt: null },
    });
    expect(out[0].acceptingOrders).toBe(false);
    expect(out[0].reopensAt).toBe('x');
    expect(out[1].acceptingOrders).toBe(true);
  });
});

describe('slugsToFetch', () => {
  it('picks brand outlets lacking status and skips asked, known and standalone', () => {
    const list = [
      c('a', { brand_slug: 'b' }),
      c('b', { brand_slug: 'b' }),
      c('c', { brand_slug: 'b', acceptingOrders: true }),
      c('d'),
    ];
    expect(slugsToFetch(list, new Set(['b']))).toEqual(['a']);
  });
});
