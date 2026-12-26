'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { EMPTY_STAY, useHotelStay, type HotelStay } from '@/store/hotelStay';

/** A hotel's stay as kept on this phone: empty until it has been read back. */
export function useStay(slug: string): HotelStay {
  return useHotelStay((state) => state.stays[slug] ?? EMPTY_STAY);
}

/** True once the stay kept on this phone has been read back; false on the server. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (changed) => useHotelStay.persist.onFinishHydration(changed),
    () => useHotelStay.persist.hasHydrated(),
    () => false,
  );
}

/**
 * The time now, ticking every `every` ms. null on the server and in the first render, so
 * nothing that depends on the clock is rendered before the page is live.
 */
export function useNow(every = 30_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return now;
}
