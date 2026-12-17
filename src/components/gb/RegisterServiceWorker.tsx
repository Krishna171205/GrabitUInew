'use client';
/**
 * Registers /sw.js and reloads once a new deploy's worker takes over.
 *
 * Replaces the old fetch-and-compare-buildId approach (UpdateOnResume): a real
 * service worker gets its update check for free from the browser (it refetches
 * and byte-compares the script on every navigation, at minimum every 24h even
 * without one), instead of us reimplementing that by hand. The nudges below just
 * make that check happen sooner than "eventually" for a home-screen web clip that
 * may not navigate again for days.
 */
import { useEffect } from 'react';
import { subscribeToPush } from '@/lib/push';

/** Flows where a reload would cost the customer money or an order. */
const NEVER_RELOAD = /\/(cart|checkout|order|wallet)(\/|$)/;

const NUDGE_INTERVAL_MS = 3 * 60_000;

export function RegisterServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // Never register or reload from a dev SW: in `next dev`, sw.js caches /_next/static/*
    // (including layout.css and chunks) and triggers controllerchange reloads right after load.
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const r of regs) r.unregister().catch(() => {});
      }).catch(() => {});
      if ('caches' in window) {
        caches.keys().then((keys) => {
          for (const k of keys) if (k.startsWith('grabbit-')) caches.delete(k).catch(() => {});
        }).catch(() => {});
      }
      return;
    }

    let cancelled = false;
    let reloaded = false;
    let cleanup: (() => void) | undefined;
    // A page that loaded with no worker at all came straight from the network, so it already runs the
    // current build. The first worker claiming it (sw.js calls clients.claim()) is not an update, and a
    // reload then would only restart the page a second after a guest opened it.
    let controlled = !!navigator.serviceWorker.controller;

    // updateViaCache: 'none' - belt and braces alongside sw.js's own Cache-Control:
    // no-cache, so nothing between here and the origin can hand back a stale copy
    // of the one file whose freshness this entire mechanism depends on.
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
      if (cancelled) return;

      // Already granted from a previous visit - resync silently every load rather
      // than only at the moment permission was first asked (EnablePushPrompt).
      // subscribe() with an unchanged key is idempotent (returns the existing
      // subscription), so this is cheap even when nothing has changed.
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        subscribeToPush(reg).catch(() => {});
      }

      // The spec-guaranteed check is "on navigation, at most every 24h" - too
      // slow for a web clip that can sit frozen for days. .update() is cheap (one
      // conditional GET of the worker script), so ask for it eagerly whenever the
      // app has any sign of life at all.
      const nudge = () => { if (document.visibilityState === 'visible') reg.update(); };
      document.addEventListener('visibilitychange', nudge);
      window.addEventListener('focus', nudge);
      window.addEventListener('pageshow', nudge);
      const interval = setInterval(nudge, NUDGE_INTERVAL_MS);

      cleanup = () => {
        document.removeEventListener('visibilitychange', nudge);
        window.removeEventListener('focus', nudge);
        window.removeEventListener('pageshow', nudge);
        clearInterval(interval);
      };
    });

    // Fires once the moment a newly-activated worker starts controlling this
    // page. It has already taken over fetches by then, so this reload is purely
    // to get the currently-running (old) JS off the page - not on a sensitive
    // flow, where the reload would otherwise cost the customer an order or a
    // payment already in flight.
    const onControllerChange = () => {
      if (!controlled) {
        controlled = true;
        return;
      }
      if (reloaded) return;
      if (NEVER_RELOAD.test(window.location.pathname)) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    return () => {
      cancelled = true;
      cleanup?.();
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  return null;
}
