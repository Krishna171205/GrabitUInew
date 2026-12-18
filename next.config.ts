import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs'
import path from 'path';
import { BRAND_HOSTS } from './src/lib/cafeSkin';

const isDev = process.env.NODE_ENV === 'development';

// Identifies the deployed build. Baked into the client bundle and served by
// /api/version, so a running app (a home-screen web clip can stay open for days)
// can tell it is on an old build and reload itself. The timestamp fallback covers
// local and non-git builds; it only needs to change per build, not be meaningful.
const BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12)
  || process.env.VERCEL_DEPLOYMENT_ID
  || `local-${Date.now()}`;

// Error reports go to the host in the DSN (self-hosted GlitchTip). Reading it from the DSN
// keeps connect-src in step with wherever the DSN points; a hardcoded host silently blocked
// every browser report when it was missing here.
const SENTRY_ORIGIN = (() => {
  try { return process.env.NEXT_PUBLIC_SENTRY_DSN ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin : ''; }
  catch { return ''; }
})();

const securityHeaders = [
  // XSS: only allow scripts from self + Cashfree SDK
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // 'unsafe-eval' needed in dev: Next.js wraps HMR/dynamic chunks in eval() for source maps
      // googletagmanager/google-analytics: GTM container + the GA4 tag it injects.
      // clarity.ms: Microsoft Clarity heatmaps/recordings tag (see Analytics.tsx) -
      // without this here the tag script itself never loads, silently, no console
      // error pointing at it (the browser just drops the <script src> outright).
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://sdk.cashfree.com https://checkout.razorpay.com https://www.googletagmanager.com https://tagmanager.google.com https://www.google-analytics.com https://www.clarity.ms`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      // The avatar upload PUTs straight to S3 on a presigned URL, so the bucket host
      // has to be allowed here or the browser blocks the request before it is sent.
      // That failure is invisible server-side (no S3 log, no object) and surfaces to
      // the user only as "Load failed", the same way the Cashfree iframe did below.
      // blob: is for the 3D cup, not a third party. GLTFLoader unpacks the textures
      // embedded in the .glb into blob: URLs and fetches them back, which counts as
      // connect-src - without this the model still renders but arrives untextured
      // (a blank white cup), and the only trace is a console warning.
      // clarity.ms + *.clarity.ms: Clarity posts collected session data to a
      // rotating subdomain, not just www - Microsoft's own CSP docs call for
      // the wildcard, a single host isn't enough.
      `connect-src 'self' blob: https://api.cashfree.com https://sandbox.cashfree.com https://api.razorpay.com https://lumberjack.razorpay.com https://nominatim.openstreetmap.org https://api.grabit365.com https://gradient-cafe-assets-676591241313.s3.ap-south-1.amazonaws.com https://www.googletagmanager.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://stats.g.doubleclick.net https://www.clarity.ms https://*.clarity.ms${SENTRY_ORIGIN ? ` ${SENTRY_ORIGIN}` : ''}${isDev ? ` ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8083'}` : ''}`,
      // sdk.cashfree.com only hosts the loader/ping atoms. The v3 Drop-in renders the actual
      // checkout by POSTing a form into a modal iframe at api.cashfree.com/pg/view/sessions/checkout
      // (sandbox.cashfree.com in sandbox), so both frame-src AND form-action must allow it -
      // confirmed via securitypolicyviolation events, which is the only place this surfaced:
      // the blocked iframe just left the customer on a blank full-screen overlay with no error.
      "frame-src https://sdk.cashfree.com https://api.cashfree.com https://sandbox.cashfree.com https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://api.cashfree.com https://sandbox.cashfree.com https://api.razorpay.com",
      "upgrade-insecure-requests",
    ].join('; '),
  },
  // Prevent browsers from MIME-sniffing response types
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Block clickjacking
  { key: 'X-Frame-Options', value: 'DENY' },
  // Strict HTTPS for 1 year once deployed
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  // Don't leak referrer to third-party sites
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Disable browser features not needed by Grabit. geolocation (location gate) and
  // microphone (voice search) are used by the app, so allow those for self only.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname),
  generateBuildId: () => BUILD_ID,
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // Next 15 defaults the client router cache to 0s for dynamic routes, so tapping
  // back (or re-tapping a tab) refetches the whole RSC payload every time. 30s of
  // reuse makes back/forward and tab re-visits instant.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  images: {
    // Allowlist, not '**': the optimizer fetches whatever host the url names, so a wildcard makes
    // it an open fetcher. Cafe/menu/avatar images live on our CloudFront + S3; the rest are the
    // marketing pages' stock photos.
    remotePatterns: [
      'd1k5bio7n5wlqi.cloudfront.net',
      // Hims Cafe's menu photos are still pointed at the CloudFront distribution of the
      // site they were imported from. Not allowlisted means next/image answers 400
      // ("url parameter is not allowed") and the card renders a broken-image icon.
      'd3d6xjnqepzgsw.cloudfront.net',
      'gradient-cafe-assets-676591241313.s3.ap-south-1.amazonaws.com',
      'images.unsplash.com',
      'images.pexels.com',
      'randomuser.me',
    ].map(hostname => ({ protocol: 'https' as const, hostname }))
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // The landing page is prerendered, and Next only sends s-maxage on it. With no
      // directive aimed at the browser, WebKit caches the document heuristically, so a
      // home-screen web clip launching here can keep booting an old build's HTML (and
      // with it that build's chunk and RSC URLs) long after a deploy. Keep the CDN
      // caching, make the browser revalidate.
      {
        source: '/',
        // Not on a cafe's own address: there / is the cafe page, which is per visitor.
        missing: Object.keys(BRAND_HOSTS).map(host => ({ type: 'host' as const, value: host.replace(/\./g, '\\.') })),
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate, s-maxage=31536000, stale-while-revalidate=60' }],
      },
      // Apple fetches this one with no .json extension, so Next serves it as
      // application/octet-stream and the App Site Association is rejected. The file also
      // has to answer 200 with no redirect: neither Apple's CDN nor Android's verifier
      // follows one, which is why only the apex hosts are claimed. grabit-app's
      // tools/deeplinks/verify.sh checks all of that against the deployed site.
      {
        source: '/.well-known/apple-app-site-association',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
      },
      // Defense-in-depth: prevent Google from indexing auth gates and app routes
      // even if a robots.txt entry is missed. Matches NOINDEX_ROUTES in src/lib/seo.ts
      {
        source: '/(login|complete-profile|brand-type|partner/signup|home|explore|orders|profile|settings|notifications|support|location|moved)(/.*)?',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      // A cafe's own address serves the same pages as /<slug> on the main site, so keep it
      // out of search rather than have the two compete.
      ...Object.keys(BRAND_HOSTS).map(host => ({
        source: '/:path*',
        has: [{ type: 'host' as const, value: host.replace(/\./g, '\\.') }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ];
  },
};

export default withSentryConfig(nextConfig, { silent: true });
