import { describe, expect, it } from 'vitest';
import { collapseForQuery, dropdownRows, groupByBrand, rankOutlets } from './brand-group';
import type { RealCafe } from './cards';

const me = { lat: 28.70, lng: 77.10 };
const mk = (id: number, name: string, over: Partial<RealCafe> = {}): RealCafe => ({
  id, name, slug: `s${id}`, ...over,
});
const brand = { brand_slug: 'cookiepookie', brand_name: 'CookiePookie' };
const AV = mk(1, 'CookiePookie AV', { ...brand, outlet_area: 'Ashok Vihar', latitude: 28.75, longitude: 77.10 });
const RN = mk(2, 'CookiePookie RN', { ...brand, outlet_area: 'Rohini', latitude: 28.71, longitude: 77.10 });
const PP = mk(3, 'CookiePookie PP', { ...brand, outlet_area: 'Pitampura', latitude: 28.72, longitude: 77.10 });

describe('rankOutlets / groupByBrand', () => {
  it('nearestOpenIsPicked', () => {
    const e = groupByBrand([AV, { ...RN, acceptingOrders: false }, PP], me)[0];
    expect(e.kind === 'brand' && e.pick?.id).toBe(3);
    expect(e.kind === 'brand' && e.outlets.map(o => o.id)).toEqual([3, 2, 1]);
  });
  it('allClosedPicksNearest', () => {
    const closed = [AV, RN, PP].map(c => ({ ...c, acceptingOrders: false }));
    const e = groupByBrand(closed, me)[0];
    expect(e.kind === 'brand' && e.pick?.id).toBe(2);
  });
  it('pinlessOutletSortsLast', () => {
    const nopin = mk(4, 'CookiePookie ZZ', { ...brand });
    expect(rankOutlets([nopin, AV, RN], me).map(o => o.id)).toEqual([2, 1, 4]);
  });
  it('noLocationGivesNullPick', () => {
    const e = groupByBrand([RN, PP, AV], null)[0];
    expect(e.kind === 'brand' && e.pick).toBeNull();
    expect(e.kind === 'brand' && e.outlets.map(o => o.id)).toEqual([1, 3, 2]);
  });
  it('singleOutletBrandIsSingle', () => {
    expect(groupByBrand([AV], me)[0].kind).toBe('single');
  });
  it('nullBrandCafeIsSingle', () => {
    const e = groupByBrand([mk(9, 'Solo', { brand_slug: null })], me);
    expect(e).toEqual([{ kind: 'single', cafe: expect.objectContaining({ id: 9 }) }]);
  });
  it('groupingKeepsFirstSeenOrder', () => {
    const solo = mk(9, 'Solo');
    const other = [mk(5, 'B1', { brand_slug: 'b', brand_name: 'B' }), mk(6, 'B2', { brand_slug: 'b', brand_name: 'B' })];
    const e = groupByBrand([solo, AV, ...other, RN], me);
    expect(e.map(x => (x.kind === 'single' ? 's' + x.cafe.id : x.brandSlug))).toEqual(['s9', 'cookiepookie', 'b']);
  });
});

describe('pick edge cases', () => {
  it('allPinlessWithMeGivesNullPick', () => {
    const e = groupByBrand([mk(1, 'A', brand), mk(2, 'B', brand)], me)[0];
    expect(e.kind === 'brand' && e.pick).toBeNull();
  });
  it('openPinlessBeatsClosedPinned', () => {
    const closedPinned = { ...RN, acceptingOrders: false };
    const openPinless = mk(4, 'CookiePookie ZZ', { ...brand });
    const e = groupByBrand([closedPinned, openPinless], me)[0];
    expect(e.kind === 'brand' && e.pick?.id).toBe(4);
  });
});

describe('collapseForQuery', () => {
  const solo = mk(9, 'Solo Cafe');
  const all = [AV, RN, PP, solo];
  it.each(['CookiePookie', 'cookie pookie', 'COOKIEPOOKIE'])('queryMatchingBrandOnlyCollapses %s', q => {
    const e = collapseForQuery(all, q, me);
    const b = e.filter(x => x.kind === 'brand');
    expect(b).toHaveLength(1);
    expect(b[0].kind === 'brand' && b[0].outlets).toHaveLength(3);
    expect(e.some(x => x.kind === 'single' && x.cafe.id === 9)).toBe(true);
  });
  it('emptyQueryEqualsGroupByBrand', () => {
    expect(collapseForQuery(all, '  ', me)).toEqual(groupByBrand(all, me));
  });
  it.each(['cookiepookie pitampura', 'pitampura'])('queryWithAreaShowsOutletsUncollapsed %s', q => {
    const e = collapseForQuery(all, q, me);
    expect(e.filter(x => x.kind === 'brand')).toHaveLength(0);
    expect(e.filter(x => x.kind === 'single' && x.cafe.brand_slug).map(x => x.kind === 'single' && x.cafe.id)).toEqual([3]);
    expect(e.some(x => x.kind === 'single' && x.cafe.id === 9)).toBe(true);
  });
  it('reverseAreaMatchNeedsFourChars', () => {
    const hit = collapseForQuery(all, 'pitam', me);
    expect(hit.filter(x => x.kind === 'single' && x.cafe.brand_slug)).toHaveLength(1);
    const miss = collapseForQuery(all, 'ro', me);
    expect(miss.filter(x => x.kind === 'brand')).toHaveLength(1);
  });
  it('unrelatedQueryLeavesOtherBrandsAlone', () => {
    const e = collapseForQuery(all, 'solo', me);
    expect(e).toHaveLength(2);
    expect(e.filter(x => x.kind === 'brand')).toHaveLength(1);
  });
});

describe('dropdownRows', () => {
  it('one row per brand, labelled by brand when 2+ match', () => {
    const solo = mk(9, 'Solo');
    const rows = dropdownRows([AV, RN, solo, PP]);
    expect(rows.map(r => r.label)).toEqual(['CookiePookie', 'Solo']);
    expect(dropdownRows([AV, solo])[0].label).toBe('CookiePookie AV');
  });
  it('caps at 4', () => {
    expect(dropdownRows([1, 2, 3, 4, 5].map(i => mk(i, `C${i}`)))).toHaveLength(4);
  });
});
