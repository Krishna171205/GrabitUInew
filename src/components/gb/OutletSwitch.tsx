'use client';
/** Shared outlet switching for the menu, cart and order screens: sibling lookup plus the sheet with a cart-clear confirm. */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/store/cart';
import { useLiveStatus } from '@/components/gb/useLiveStatus';
import { OutletSheet } from '@/components/gb/OutletSheet';
import { getSavedCoords } from '@/components/gb/location';
import type { RealCafe } from '@/components/gb/cards';
import type { LatLng } from '@/components/gb/brand-group';

const EMPTY: RealCafe[] = [];

/**
 * Finds the current cafe in the cafes list. `siblings` is the brand's outlets (current included) and is
 * empty unless the cafe belongs to a brand with at least one other outlet, so callers render nothing new.
 * Pass `initialList` when the server already has it; otherwise it is fetched through the proxy.
 */
export function useBrandOutlets(slug: string, initialList?: RealCafe[]) {
  const router = useRouter();
  const clearCart = useCart(s => s.clearCart);
  const cartSlug = useCart(s => s.cafeSlug);
  const hasItems = useCart(s => s.items.length > 0);
  const [list, setList] = useState<RealCafe[] | null>(initialList ?? null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => { setMe(getSavedCoords()); }, []);
  useEffect(() => {
    if (initialList || !slug) return;
    let cancelled = false;
    fetch('/api/proxy/grabit/cafes')
      .then(r => (r.ok ? r.json() : []))
      .then((l: RealCafe[]) => { if (!cancelled && Array.isArray(l)) setList(l); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug, initialList]);

  const rawCurrent = list?.find(c => c.slug === slug) ?? null;
  const rawBrand = rawCurrent?.brand_slug ?? null;
  // Only this brand's outlets need live status; everything else in the list stays untouched.
  const rawSiblings = useMemo(
    () => (rawBrand ? (list ?? EMPTY).filter(c => c.brand_slug === rawBrand) : EMPTY),
    [list, rawBrand],
  );
  const siblings = useLiveStatus(rawSiblings);
  const current = siblings.find(c => c.slug === slug) ?? rawCurrent;
  const enabled = !!current && siblings.length > 1;

  const close = useCallback(() => setOpen(false), []);
  const onSelect = useCallback((cafe: RealCafe) => {
    setOpen(false);
    if (cafe.slug === slug) return;
    if (hasItems && cartSlug !== cafe.slug && !window.confirm('Switching outlet clears your cart')) return;
    if (hasItems && cartSlug !== cafe.slug) clearCart();
    router.push(`/${cafe.slug}`);
  }, [slug, hasItems, cartSlug, clearCart, router]);

  const sheet: ReactNode = enabled && open && current ? (
    <OutletSheet
      brandName={current.brand_name ?? current.name}
      outlets={siblings}
      me={me}
      currentSlug={slug}
      onSelect={onSelect}
      onClose={close}
    />
  ) : null;

  return { enabled, current, me, openSheet: () => setOpen(true), sheet };
}
