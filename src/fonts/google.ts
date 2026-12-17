import localFont from 'next/font/local';

/**
 * Google Fonts, self-hosted. next/font/google downloads these from fonts.googleapis.com at
 * build time, and a failed or malformed response there failed the whole production build
 * (Jenkins grabitui #187, #190). The files below are the exact woff2 subsets Google served
 * (OFL licensed), so pages render as before and builds need no network.
 *
 * Families covering two scripts are split the way Google splits them: one face per script,
 * limited to its characters with unicode-range, so a page downloads only the script it shows.
 * next/font gives each face its own family name, so the CSS variable for such a family is
 * the two names stacked (see muktaStack).
 */
// unicode-range values below are Google's own latin / devanagari ranges. next/font requires every
// option to be a literal, so they are repeated in each call rather than shared as constants.

// Display / headings (variable font, 500-800).
export const figtree = localFont({
  src: [{ path: './google/Figtree-latin-500-800.woff2', weight: '500 800', style: 'normal' }],
  variable: '--font-display',
  display: 'swap',
  preload: true,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

// Hindi body / dense Devanagari UI, plus its Latin.
const muktaDeva = localFont({
  src: [
    { path: './google/Mukta-devanagari-400.woff2', weight: '400', style: 'normal' },
    { path: './google/Mukta-devanagari-500.woff2', weight: '500', style: 'normal' },
    { path: './google/Mukta-devanagari-700.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  // Its metric fallback would be a Latin system font, useless for Devanagari.
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A' }],
});
const muktaLatin = localFont({
  src: [
    { path: './google/Mukta-latin-400.woff2', weight: '400', style: 'normal' },
    { path: './google/Mukta-latin-500.woff2', weight: '500', style: 'normal' },
    { path: './google/Mukta-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
/** Value for --font-deva / --f-mukta: Devanagari face first, then Latin with its fallback. */
export const muktaStack = `${muktaDeva.style.fontFamily}, ${muktaLatin.style.fontFamily}`;

export const anton = localFont({
  src: [{ path: './google/Anton-latin-400.woff2', weight: '400', style: 'normal' }],
  variable: '--font-anton',
  display: 'swap',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

export const caveat = localFont({
  src: [{ path: './google/Caveat-latin-400-700.woff2', weight: '400 700', style: 'normal' }],
  variable: '--font-caveat',
  display: 'swap',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

// Cafe-specific brand type (The Naked Bowl). preload:false so no other page pays for it.
export const archivo = localFont({
  src: [{ path: './google/Archivo-latin-700-900.woff2', weight: '700 900', style: 'normal' }],
  variable: '--font-archivo',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
// The table-side menu laid out like District's (DistrictMenu): its text face, a book serif for names and
// headings, and a school-hand script for section titles. preload:false, so only that menu downloads them.
export const beVietnam = localFont({
  src: [
    { path: './google/BeVietnamPro-latin-400.woff2', weight: '400', style: 'normal' },
    { path: './google/BeVietnamPro-latin-500.woff2', weight: '500', style: 'normal' },
    { path: './google/BeVietnamPro-latin-600.woff2', weight: '600', style: 'normal' },
    { path: './google/BeVietnamPro-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-vietnam',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
export const libreBaskerville = localFont({
  src: [{ path: './google/LibreBaskerville-latin-400-700.woff2', weight: '400 700', style: 'normal' }],
  variable: '--font-baskerville',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
export const eduHand = localFont({
  src: [{ path: './google/EduNSWACTFoundation-latin-400.woff2', weight: '400', style: 'normal' }],
  variable: '--font-edu-hand',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

export const instrumentSans = localFont({
  src: [{ path: './google/InstrumentSans-latin-400-600.woff2', weight: '400 600', style: 'normal' }],
  variable: '--font-instrument',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

// Internal /brand-type comparison page only.
const baloo2Deva = localFont({
  src: [{ path: './google/Baloo2-devanagari-500-800.woff2', weight: '500 800', style: 'normal' }],
  display: 'swap', preload: false, adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A' }],
});
const baloo2Latin = localFont({
  src: [{ path: './google/Baloo2-latin-500-800.woff2', weight: '500 800', style: 'normal' }],
  display: 'swap', preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
export const baloo2Stack = `${baloo2Deva.style.fontFamily}, ${baloo2Latin.style.fontFamily}`;

const poppinsDeva = localFont({
  src: [
    { path: './google/Poppins-devanagari-400.woff2', weight: '400', style: 'normal' },
    { path: './google/Poppins-devanagari-500.woff2', weight: '500', style: 'normal' },
    { path: './google/Poppins-devanagari-600.woff2', weight: '600', style: 'normal' },
    { path: './google/Poppins-devanagari-700.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap', preload: false, adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A' }],
});
const poppinsLatin = localFont({
  src: [
    { path: './google/Poppins-latin-400.woff2', weight: '400', style: 'normal' },
    { path: './google/Poppins-latin-500.woff2', weight: '500', style: 'normal' },
    { path: './google/Poppins-latin-600.woff2', weight: '600', style: 'normal' },
    { path: './google/Poppins-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap', preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
export const poppinsStack = `${poppinsDeva.style.fontFamily}, ${poppinsLatin.style.fontFamily}`;
