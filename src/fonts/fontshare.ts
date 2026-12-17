import localFont from 'next/font/local';

/**
 * Fontshare families (ITF Free Font License), self-hosted like the Google ones in google.ts.
 * Ramyun House's type: Clash Display for names, headings and prices, General Sans for text.
 * preload:false, so only a page that sets text in them downloads them.
 * General Sans stops at 600: ask for 700+ and the browser synthesises a smeared bold.
 */
export const clashDisplay = localFont({
  src: [
    { path: './ClashDisplay-600.woff2', weight: '600', style: 'normal' },
    { path: './ClashDisplay-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-clash',
  display: 'swap',
  preload: false,
});

export const generalSans = localFont({
  src: [
    { path: './GeneralSans-400.woff2', weight: '400', style: 'normal' },
    { path: './GeneralSans-500.woff2', weight: '500', style: 'normal' },
    { path: './GeneralSans-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-general',
  display: 'swap',
  preload: false,
});
