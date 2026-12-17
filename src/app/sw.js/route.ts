import { NextResponse } from 'next/server';

// Served as a route (not a static public/ file) so its actual byte content changes
// on every deploy, via the same build-id next.config.ts already bakes in for
// /api/version. That is what makes the browser's own service-worker update check
// notice a new deploy at all: the spec compares the previous script byte-for-byte
// against a fresh fetch, and a static file would never differ between builds
// unless its source changed.
export const dynamic = 'force-dynamic';

export function GET() {
  if (process.env.NODE_ENV !== 'production') {
    const devCleanup = `// dev cleanup worker
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('grabbit-')).map((k) => caches.delete(k)));
    await self.registration.unregister();
  })());
});
`;
    return new NextResponse(devCleanup, {
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Service-Worker-Allowed': '/',
      },
    });
  }

  const buildId = process.env.NEXT_PUBLIC_BUILD_ID ?? 'dev';
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
  const body = `// build ${buildId}
const SHELL_CACHE = 'grabbit-shell-${buildId}';
const STATIC_CACHE = 'grabbit-static-${buildId}';
const VAPID_PUBLIC_KEY = ${JSON.stringify(vapidPublicKey)};

// Take over immediately rather than waiting for every existing tab/web-clip to
// close on its own - a home-screen web clip can sit open for days, so "wait for
// no clients" would mean this update never actually applies.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== SHELL_CACHE && k !== STATIC_CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Hashed, content-addressed build output - a new deploy ships new file names
  // rather than mutating these, so caching them forever is safe and saves a
  // network round trip on every navigation.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // The HTML shell: always prefer the network, since this is exactly what must
  // never go stale. The cache here is only an offline fallback, not a source of
  // truth - the customer sees a new deploy the moment the network is reachable
  // at all, not on whatever schedule a cache would otherwise imply.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(SHELL_CACHE);
        cache.put(req, res.clone());
        return res;
      } catch {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match(req)) ?? (await cache.match('/')) ?? Response.error();
      }
    })());
  }
});

// The one path that reaches a home-screen web clip while it is fully suspended -
// push delivery is OS-level, independent of whether this page's own JS is
// running at all. A visible notification is not optional: Push subscriptions are
// userVisibleOnly, and a push that never surfaces one risks the browser revoking
// the permission outright.
self.addEventListener('push', (event) => {
  let data = { title: 'Grabbit updated', body: 'Tap to get the latest version.' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {}
  event.waitUntil((async () => {
    await self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'grabbit-update',
    });
    // Best-effort: warm the shell cache now, so the customer's next open is
    // already fresh even before the browser gets around to swapping this worker
    // out for whatever build sent the push.
    try {
      const cache = await caches.open(SHELL_CACHE);
      const res = await fetch('/');
      if (res.ok) cache.put('/', res.clone());
    } catch {}
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (clients.length > 0) await clients[0].focus();
    else await self.clients.openWindow('/');
  })());
});

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

// A push subscription can be invalidated and silently replaced by the browser
// (key rotation, long dormancy) - the old endpoint just stops working with no
// error the page would ever see, since this fires on the worker, not any open
// page. Re-subscribe and tell the backend about the new one right here.
self.addEventListener('pushsubscriptionchange', (event) => {
  if (!VAPID_PUBLIC_KEY) return;
  event.waitUntil((async () => {
    const sub = await self.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    await fetch('/api/proxy/grabit/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub.toJSON()),
    });
  })());
});
`;
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      // A service worker script must not be served stale, or the browser's own
      // update check (which relies on comparing this exact response) can miss a
      // real change. Belt-and-braces alongside force-dynamic above.
      'Cache-Control': 'no-cache',
      'Service-Worker-Allowed': '/',
    },
  });
}
