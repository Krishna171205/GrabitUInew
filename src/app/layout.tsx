import type { Metadata, Viewport } from 'next';
import { Figtree, Mukta, Anton, Caveat, Archivo, Instrument_Sans } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import { SeoScripts } from '@/components/SEOScripts';
import { Analytics } from '@/components/Analytics';
import { CookieBanner } from '@/components/consent/CookieBanner';
import { RegisterServiceWorker } from '@/components/gb/RegisterServiceWorker';
import { EnablePushPrompt } from '@/components/gb/EnablePushPrompt';
import AnimatedFavicon from '@/components/cup3d/AnimatedFavicon';
import { SITE_URL, SITE_NAME, DESCRIPTION } from '@/lib/seo';

// Grabbit brand type, white/blue system.
// Display / headings: Figtree (matches buzzcafe.co.in, the reference the white/blue
// redesign is following - it's Figtree for headings and body on their live site too).
const figtree = Figtree({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  display: 'swap',
  variable: '--font-display',
  preload: true,
});

// UI / body: Satoshi (Fontshare, self-hosted). Latin only, Devanagari falls to Mukta.
const satoshi = localFont({
  variable: '--font-ui',
  display: 'swap',
  src: [
    { path: '../fonts/Satoshi-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/Satoshi-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/Satoshi-700.woff2', weight: '700', style: 'normal' },
    { path: '../fonts/Satoshi-900.woff2', weight: '900', style: 'normal' },
  ],
});

// Hindi body / dense Devanagari UI.
const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '700'],
  display: 'swap',
  variable: '--font-deva',
});

// Vibrant Display Font
const anton = Anton({
  subsets: ['latin'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-anton',
});

// Handwriting Script Font
const caveat = Caveat({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-caveat',
});

// Cafe-specific brand type (The Naked Bowl). preload:false so no other page pays for it;
// the files are only fetched once a .gb-app[data-cafe] skin actually uses the family.
const archivo = Archivo({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  display: 'swap',
  variable: '--font-archivo',
  preload: false,
});
const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-instrument',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: Order ahead, skip the queue`,
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  keywords: [
    'lets grabbit',
    'grabbit',
    'order ahead',
    'cafe ordering',
    'coffee order ahead delhi',
    'pre order coffee',
    'skip the queue',
    'cafe pickup',
    'delhi cafe app',
    'online cafe ordering',
    'whatsapp order updates',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // Single-locale site: an hreflang set with one entry pointing at itself tells
  // Google nothing it can't already see, so there isn't one.
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME}: Order ahead, skip the queue`,
    description: DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME}: Order ahead, skip the queue`,
    description: DESCRIPTION,
  },
  icons: {
    icon: [{ url: '/favicon-icon.png', sizes: '315x315', type: 'image/png' }],
    apple: [{ url: '/favicon-icon.png', sizes: '315x315' }],
  },
  // Without this, "Add to Home Screen" on iOS just bookmarks the page into
  // ordinary Safari - no standalone window, no home-screen icon under this
  // title. manifest.ts covers Android's own install prompt the same way.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: SITE_NAME,
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
  category: 'Food & Dining',
};

// No viewport meta at all left tap-zoom up to the browser default - most mobile browsers
// auto-zoom to fit a tapped element, which read as "the page zoomed in" on every filter tap.
// App-shell UI (bottom sheets, floating cart bar, sticky chip rows) assumes no page zoom.
// maximumScale is 1 but userScalable is left on: iOS Safari ignores maximum-scale for
// pinch-zoom anyway, and user-scalable=no is an accessibility failure (WCAG 1.4.4).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#F8FAFC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`scroll-smooth ${figtree.variable} ${satoshi.variable} ${mukta.variable} ${anton.variable} ${caveat.variable} ${archivo.variable} ${instrumentSans.variable}`}>
      <head>
        {/* Preconnect to Google Fonts for faster font loading */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Material Symbols Rounded, icon font used across the consumer app.
            display=block: the default swap painted the raw ligature text ("add",
            "arrow_forward"...) the instant the font hadn't arrived yet - readable
            garbage, not a normal fallback-font flash, since .gb-ms has no visual
            fallback for these names. block hides that text instead of painting it
            until the font loads (or a few seconds pass).

            icon_names: the full unsubsetted variable font is 1.18MB and was the single
            biggest render-blocking request on the site. This list is every <MS name="...">
            and icon-labelled data field this app actually renders (traced through every
            prop-drilled `icon` string and ternary, not just literal name= call sites),
            found by:
              grep -rn "<MS" src --include='*.tsx'
            then following every non-literal name={...} to its source. Google Fonts then
            serves only these glyphs.

            ADDING A NEW ICON: a name missing from this list does not error the build - the
            glyph just silently renders as blank space, wherever it's used, easy to miss on
            a screen nobody's testing. Add the new name to the list below whenever a new
            <MS name="..."> (or icon-string data field feeding one) is introduced. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..24,400,0..1,0&icon_names=ac_unit,account_balance_wallet,account_circle,add,add_location_alt,apps,arrow_back,arrow_forward,attach_file,auto_awesome,autorenew,bar_chart,battery_full,bolt,bookmark,call,cancel,celebration,chat,chat_bubble,change_history,check,check_circle,chevron_left,chevron_right,close,coffee,credit_card,dark_mode,delete,delivery_dining,description,directions,done,download,edit,edit_note,error,expand_less,expand_more,explore,favorite,favorite_border,feedback,graphic_eq,grid_view,help,home,hourglass_empty,hourglass_top,info,inventory_2,local_cafe,local_fire_department,local_offer,location_on,lock,login,logout,mail,menu,mic,mic_off,more_vert,my_location,near_me,open_in_full,north,notifications,person,person_off,photo_camera,print,qr_code,radio_button_checked,radio_button_unchecked,receipt_long,redeem,remove,replay,restaurant,restaurant_menu,room_service,schedule,search,search_off,settings,share,shopping_bag,shopping_cart,signal_cellular_4_bar,sort,sort_by_alpha,south,sports_motorsports,star,storefront,table_bar,translate,trending_down,trending_up,tune,upload_file,view_agenda,view_stream,warning,water_drop,wifi,wifi_off,work,workspace_premium&display=block"
        />
        {/* JSON-LD structured data: Organization + Website */}
        <SeoScripts names={['organization', 'website']} />
      </head>
      <body>
        {children}
        <Analytics />
        <CookieBanner />
        <RegisterServiceWorker />
        <EnablePushPrompt />
        <AnimatedFavicon />
      </body>
    </html>
  );
}
