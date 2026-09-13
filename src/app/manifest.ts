import type { MetadataRoute } from 'next';
import { SITE_NAME, DESCRIPTION } from '@/lib/seo';

// Makes this an installable PWA (Android "Install app" prompt, proper standalone
// launch on iOS home screen) instead of a plain bookmark. Paired with sw.js for
// the actual auto-update behaviour - see RegisterServiceWorker.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME}: Order ahead, skip the queue`,
    short_name: SITE_NAME,
    description: DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#FFB100',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
