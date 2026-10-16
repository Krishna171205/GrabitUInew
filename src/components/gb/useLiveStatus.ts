'use client';
/** Fills in live open/closed for brand outlets whose list data lacks it (standalone cafes fetch in their own card). */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RealCafe } from '@/components/gb/cards';

export type LiveStatus = { acceptingOrders: boolean; reopensAt: string | null };

/** Cafes with a fetched status get it; the rest, and the same array when nothing applies, are returned as given. */
export function mergeStatuses(cafes: RealCafe[], statuses: Record<string, LiveStatus>): RealCafe[] {
  if (!cafes.some(c => c.slug in statuses && c.acceptingOrders === undefined)) return cafes;
  return cafes.map(c => (c.slug in statuses && c.acceptingOrders === undefined ? { ...c, ...statuses[c.slug] } : c));
}

/** Slugs of brand outlets still missing a status that we have not already asked for. */
export function slugsToFetch(cafes: RealCafe[], asked: ReadonlySet<string>): string[] {
  return cafes.filter(c => c.brand_slug && c.acceptingOrders === undefined && !asked.has(c.slug)).map(c => c.slug);
}

export function useLiveStatus(cafes: RealCafe[]): RealCafe[] {
  const [statuses, setStatuses] = useState<Record<string, LiveStatus>>({});
  const asked = useRef(new Set<string>());
  const slugKey = slugsToFetch(cafes, asked.current).join(',');

  useEffect(() => {
    if (!slugKey) return;
    for (const slug of slugKey.split(',')) {
      asked.current.add(slug);
      fetch(`/api/proxy/grabit/cafes/${slug}/status`)
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          if (!d) return;
          setStatuses(s => ({ ...s, [slug]: { acceptingOrders: d.acceptingOrders !== false, reopensAt: d.reopensAt ?? null } }));
        })
        .catch(() => {});
    }
    // No cancel on cleanup: `asked` makes the key empty on the next render, which must not drop in-flight results.
  }, [slugKey]);

  return useMemo(() => mergeStatuses(cafes, statuses), [cafes, statuses]);
}
