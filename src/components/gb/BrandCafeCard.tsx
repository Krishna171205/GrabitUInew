'use client';
/** One card for a multi-outlet brand: the picked outlet's menu, plus a chip to browse every outlet. */
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RealCafeCard, type RealCafe } from '@/components/gb/cards';
import { OutletSheet } from '@/components/gb/OutletSheet';
import { getSavedCoords } from '@/components/gb/location';
import { distanceLabel } from '@/components/gb/maps';
import type { BrandEntry, LatLng } from '@/components/gb/brand-group';

export function BrandCafeCard({
  entry, cta, coverHeight,
}: {
  entry: Extract<BrandEntry, { kind: 'brand' }>;
  cta?: string;
  coverHeight?: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Client-only, read after mount so the server and first client render agree.
  const [me, setMe] = useState<LatLng | null>(null);
  useEffect(() => { setMe(getSavedCoords()); }, []);
  const close = useCallback(() => setOpen(false), []);

  const { brandName, pick, outlets } = entry;
  const shown: RealCafe = pick ?? outlets[0];
  const more = pick ? outlets.length - 1 : outlets.length;
  const distance = pick ? distanceLabel(pick, me) : null;
  const subLine = pick
    ? [pick.outlet_area, distance].filter(Boolean).join(' · ') || undefined
    : 'Choose your outlet';

  const chip = (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}
      className="self-start my-1 px-2.5 py-1 rounded-full bg-[#0055D4]/10 text-[#0055D4] text-[12px] font-bold"
    >
      {pick ? `+${more} more outlets` : `${more} outlets`}
    </button>
  );

  const card = (
    <RealCafeCard
      key={shown.slug}
      cafe={shown}
      cta={cta}
      coverHeight={coverHeight}
      titleOverride={brandName}
      subLineOverride={subLine}
      footerChip={chip}
    />
  );

  return (
    <>
      {pick ? card : (
        // No open outlet to send them to: any tap on the card opens the sheet instead of navigating.
        <div onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>{card}</div>
      )}
      {open && (
        <OutletSheet
          brandName={brandName}
          outlets={outlets}
          me={me}
          onSelect={(cafe) => { setOpen(false); router.push(`/${cafe.slug}`); }}
          onClose={close}
        />
      )}
    </>
  );
}

/** Search-results row under a brand card: explicit way into the brand's full outlet list. */
export function SeeAllOutletsRow({ entry, me }: { entry: Extract<BrandEntry, { kind: 'brand' }>; me: LatLng | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full mt-2 py-2 rounded-xl bg-[#0055D4]/10 text-[#0055D4] text-[13px] font-bold"
      >
        See all {entry.outlets.length} outlets
      </button>
      {open && (
        <OutletSheet
          brandName={entry.brandName}
          outlets={entry.outlets}
          me={me}
          onSelect={(cafe) => { setOpen(false); router.push(`/${cafe.slug}`); }}
          onClose={close}
        />
      )}
    </>
  );
}
