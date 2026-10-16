'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RealCafeCard, ComingSoonCafeCard, COMING_SOON_CAFES, type RealCafe } from '@/components/gb/cards';
import { useSavedLocation, getSavedCoords } from '@/components/gb/location';
import { BrandCafeCard } from '@/components/gb/BrandCafeCard';
import { useLiveStatus } from '@/components/gb/useLiveStatus';
import { groupByBrand } from '@/components/gb/brand-group';
import { cafeCoords, distanceKm } from '@/components/gb/maps';

export function CafesNearYou({ cafes, cta }: { cafes: RealCafe[]; cta: string }) {
  const { city } = useSavedLocation();
  // Read after mount, like RealCafeCard's own `me` - localStorage is client-only,
  // so the server and first client render must agree on "no coords yet".
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => { setMe(getSavedCoords()); }, []);

  // Real distance once the customer has granted GPS; otherwise the old city-match
  // fallback (a cafe with no pin sorts last rather than dropping off the list).
  const sorted = me
    ? [...cafes].sort((a, b) => {
        const pa = cafeCoords(a);
        const pb = cafeCoords(b);
        const da = pa ? distanceKm(me, pa) : Infinity;
        const db = pb ? distanceKm(me, pb) : Infinity;
        return da - db;
      })
    : (() => {
        const nearby = cafes.filter((c) => c.city?.toLowerCase() === city.toLowerCase());
        const rest = cafes.filter((c) => c.city?.toLowerCase() !== city.toLowerCase());
        return [...nearby, ...rest];
      })();
  const liveSorted = useLiveStatus(sorted);
  const heading = me || cafes.some((c) => c.city?.toLowerCase() === city.toLowerCase())
    ? `Cafés near you in ${city}`
    : 'Cafés near you';

  return (
    <div style={{ padding: '22px 20px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
        <div className="gb-serif" style={{ fontSize: 20, fontWeight: 500 }}>{heading}</div>
        {sorted.length > 0 && <Link href="/explore" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-primary)' }}>See all</Link>}
      </div>
      {sorted.length === 0 ? (
        <div style={{ padding: '16px 0 4px', color: 'var(--gb-muted)', fontSize: 13.5, fontWeight: 600 }}>No cafés live near you yet. Check back soon.</div>
      ) : (
        <div className="gb-cafe-grid">
          {groupByBrand(liveSorted, me).map((e) => e.kind === 'single'
            ? <RealCafeCard key={e.cafe.slug} cafe={e.cafe} cta={cta} />
            : <BrandCafeCard key={e.brandSlug} entry={e} cta={cta} />)}
          {COMING_SOON_CAFES.map((c) => <ComingSoonCafeCard key={c.name} name={c.name} area={c.area} coverUrl={c.coverUrl} />)}
        </div>
      )}
    </div>
  );
}
