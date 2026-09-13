import { NextResponse } from 'next/server';

// Served as a route (not a static public/ file) so its actual byte content changes
// on every deploy, via the same build-id next.config.ts already bakes in for
// /api/version. That is what makes the browser's own service-worker update check
// notice a new deploy at all: the spec compares the previous script byte-for-byte
// against a fresh fetch, and a static file would never differ between builds
// unless its source changed.
export const dynamic = 'force-dynamic';

export function GET() {
  const buildId = process.env.NEXT_PUBLIC_BUILD_ID ?? 'dev';
  const body = `// build ${buildId}
const SHELL_CACHE = 'grabbit-shell-${buildId}';
const STATIC_CACHE = 'grabbit-static-${buildId}';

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
