import { cafeCoords, distanceKm } from './maps';
import type { RealCafe } from './cards';

export type LatLng = { lat: number; lng: number; approx?: boolean };

export type BrandEntry =
  | { kind: 'single'; cafe: RealCafe }
  | { kind: 'brand'; brandSlug: string; brandName: string; pick: RealCafe | null; outlets: RealCafe[] };

const norm = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const isOpen = (c: RealCafe) => c.acceptingOrders !== false;
const byName = (a: RealCafe, b: RealCafe) => a.name.localeCompare(b.name);

/** Nearest first; with `me`, the nearest open outlet leads. Pinless outlets last, name order without `me`. */
export function rankOutlets(outlets: RealCafe[], me: LatLng | null): RealCafe[] {
  if (!me) return [...outlets].sort(byName);
  const dist = (c: RealCafe) => {
    const pin = cafeCoords(c);
    return pin ? distanceKm(me, pin) : Infinity;
  };
  const ranked = [...outlets].sort((a, b) => dist(a) - dist(b) || byName(a, b));
  const lead = ranked.find(c => isOpen(c) && dist(c) !== Infinity) ?? ranked.find(isOpen);
  return lead ? [lead, ...ranked.filter(c => c !== lead)] : ranked;
}

export function groupByBrand(cafes: RealCafe[], me: LatLng | null): BrandEntry[] {
  const groups = new Map<string, RealCafe[]>();
  for (const c of cafes) {
    if (!c.brand_slug) continue;
    groups.set(c.brand_slug, [...(groups.get(c.brand_slug) ?? []), c]);
  }
  const seen = new Set<string>();
  const out: BrandEntry[] = [];
  for (const c of cafes) {
    const slug = c.brand_slug;
    const members = slug ? groups.get(slug)! : null;
    if (!slug || !members || members.length < 2) {
      out.push({ kind: 'single', cafe: c });
    } else if (!seen.has(slug)) {
      seen.add(slug);
      const outlets = rankOutlets(members, me);
      out.push({
        kind: 'brand',
        brandSlug: slug,
        brandName: c.brand_name ?? slug,
        pick: me && outlets.some(c => cafeCoords(c)) ? outlets[0] : null,
        outlets,
      });
    }
  }
  return out;
}

/**
 * Search rule. Callers filter upstream (the server search decides which cafes
 * match, including dishes and city); this never drops a cafe. It only decides,
 * per brand, whether to collapse or not: if the query names an outlet area, the
 * matching outlets become singles and the brand's other outlets are dropped;
 * otherwise the brand collapses to one entry. Standalone cafes pass through.
 */
export function collapseForQuery(cafes: RealCafe[], query: string, me: LatLng | null): BrandEntry[] {
  const q = norm(query);
  const entries = groupByBrand(cafes, me);
  if (!q) return entries;
  const areaHit = (c: RealCafe) => {
    const a = norm(c.outlet_area);
    // The reverse match (area contains query) needs 4+ chars so "ro" does not hit "Rohini".
    return !!a && (q.includes(a) || (q.length >= 4 && a.includes(q)));
  };
  return entries.flatMap((e): BrandEntry[] => {
    if (e.kind === 'single') return [e];
    const hits = e.outlets.filter(areaHit);
    return hits.length ? hits.map(cafe => ({ kind: 'single', cafe })) : [e];
  });
}

/** Dropdown rows: one per brand (or standalone cafe), max `limit`. A brand with 2+ matches is labelled by brand name. */
export function dropdownRows(cafes: RealCafe[], limit = 4): { key: string; label: string; cafe: RealCafe }[] {
  const seen = new Map<string, { cafe: RealCafe; n: number }>();
  for (const c of cafes) {
    const k = c.brand_slug ?? c.slug;
    const s = seen.get(k);
    if (s) s.n++; else seen.set(k, { cafe: c, n: 1 });
  }
  return [...seen.entries()].slice(0, limit).map(([key, { cafe, n }]) => ({
    key, cafe, label: n > 1 && cafe.brand_name ? cafe.brand_name : cafe.name,
  }));
}
