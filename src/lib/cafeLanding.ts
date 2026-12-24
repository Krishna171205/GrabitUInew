import type { HomeTalk } from '@/components/dinein/RamyunHome';
import type { CafePalette } from '@/components/dinein/ramyunKit';
import type { CafeFlair } from '@/components/dinein/popFlair';
import type { ShowcaseBanner, ShowcaseVibe } from '@/components/dinein/StudioShowcase';

/**
 * Grabbit cafes whose page is the Ramyun House site, fed by their own Grabbit listing (LandingExperience):
 * the Grabbit bunny's landing, its places and the photo menu, browse only (guests order and pay at the
 * counter), with Grabbit's rewards, offers and table bookings besides. Per outlet slug.
 * What the listing has no field for yet lives here; where the listing has one, its value wins.
 * ponytail: a config map in code, like districtMenu.ts; move it to the cafe record when a second cafe wants it.
 */
export type LandingCafe = {
  /** The name shown, where the outlet's own carries its area ("The Hims Cafe - Knowledge Park"). */
  displayName?: string;
  /** The cover behind the landing and over the menu, where the outlet has none of its own. */
  coverUrl?: string;
  /** The cafe's logo, at the top of the landing in place of its name (which stays as its text alternative). */
  logoUrl?: string;
  /** The bunny's lines that belong to the cafe. */
  talk: HomeTalk;
  /** The menu's sections in this order; sections not named follow in the menu's own order. */
  groupOrder?: string[];
  /** The landing's Menu card: shortcuts into these sections, in this order, under these short names. */
  shortcuts: Record<string, string>;
  /** A few of the cafe's own dishes, for the menu's search box. */
  searchHint: string;
  /** The cafe's number, for the Call button, as dialled (+91…). */
  phone?: string;
  /** The cafe's Instagram handle, for its button. */
  instagramHandle?: string;
  /** Aesthetic cafe vibe photos for the studio landing's automatic showcase carousel. */
  vibeSlides?: ShowcaseVibe[];
  /** Sections shown as horizontal dish rows on the DistrictMenu front page. */
  rails?: string[];
  /** Short tags shown as pills in the cafe footer card. */
  amenities?: string[];
  /**
   * The landing's "Top picks" row of photos under the menu card: the picks by dish name, in order. Only those
   * on this outlet's menu, available and with a photo, are shown.
   */
  topPicks?: string[];
  /**
   * The cafe's own offer banners (2:1 artwork with the offer's text in it), shown whole in the showcase
   * carousel. Each opens the menu at its section. They are the cafe's offers, not Grabbit's: the menu's
   * prices don't apply them, so take a banner out when the cafe ends its offer.
   */
  offerBanners?: ShowcaseBanner[];
  /** The cafe's own colours, worn by its landing, places and menu in place of Grabbit's blue. */
  palette?: CafePalette;
  /**
   * A bolder dress for the landing and its places over the same layout (popFlair.ts): 'pop' is condensed capitals
   * for titles and prices, light grey tiles, round buttons and sticker touches. None keeps the studio look's own.
   */
  flair?: CafeFlair;
};

const HIMS_KNOWLEDGE_PARK: LandingCafe = {
  displayName: 'The Hims Cafe',
  // The brand logo's own bright yellow and black (read off its pixels on thehims.cafe, 2026-12-24) on a white
  // page: the yellow fills the buttons, chips and marks, black is everything written on it (8.6:1; white on that
  // yellow is only 2:1) and the footer, the places' main button and the menu's books.
  palette: { paper: '#FFFFFF', accent: '#FFA53C', deep: '#1B1A18', on: '#1B1A18', ink: '#1B1A18' },
  // The user's Gen-Z ask (2026-12-24), after a quick-commerce app reference: condensed capitals, grey tiles, round "+".
  flair: 'pop',
  // The outlet has no cover of its own yet: the brand's photo stands in until it does.
  coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/hims/cover.jpg',
  // The brand's own logo, as thehims.cafe shows it (2026-12-24), trimmed to its edges. It's on white, as the page is.
  logoUrl: '/cafes/the-hims-cafe/logo.png',
  talk: {
    hi: 'Namaste!',
    tip: 'Psst… don’t skip the momos!',
    lateNight: 'Up late? Peek at the menu!',
    blurb: 'Mountain burgers, momos, wraps & brews.',
  },
  shortcuts: {
    'Himalayan Dumplings': 'Momos',
    'Mountain Burgers': 'Burgers',
    'The Himalayan Wraps': 'Wraps',
    'Peak Brew Frappe': 'Frappes',
    'Glacier Coolers': 'Iced coffee',
  },
  searchHint: 'Search momos, burgers, frappes...',
  instagramHandle: 'thehimscafe',
  rails: ['Himalayan Dumplings', 'Peak Brew Frappe'],
  amenities: ['Dine-in', 'Takeaway', 'Freshly brewed', 'Student hangout'],
  // The brand's own "Top Picks" on thehims.cafe (as of 2026-12-23). Blueberry Cheesecake and Choco Banana
  // aren't on this outlet's menu, so they don't show.
  topPicks: [
    'Crunchy Hazelnut Frappe',
    'Oreo Cheesecake',
    'KitKat X Oreo Shake',
    'Blueberry Cheesecake',
    'Belgian Chocolate',
    'Choco Banana',
    'Passionfruit Mojito',
    'Strawberry Daiquiri',
  ],
  // The brand's offer banners on thehims.cafe (as of 2026-12-23), copied into public/. Its fourth, free
  // delivery in Sector 136, is about another area, so it's left out.
  offerBanners: [
    {
      src: '/cafes/the-hims-cafe/offer-cheesy-lava-burger.webp',
      alt: 'Special sale: Cheesy Lava Burger, buy 1 get 1',
      group: 'Mountain Burgers',
    },
    {
      src: '/cafes/the-hims-cafe/offer-free-iced-tea.jpg',
      alt: 'Free iced tea, lemon or peach-apricot, on orders above ₹199',
      group: 'Iced Tea',
    },
    {
      src: '/cafes/the-hims-cafe/offer-coffee-120.webp',
      alt: 'Special price for a limited period: cappuccino or cafe latte, ₹120',
      group: 'Hot Drinks',
    },
  ],
  vibeSlides: [
    {
      src: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=960&q=85',
      tag: 'Cafe vibe',
      title: 'Cozy hangout corners',
      sub: 'Warm sunlit seating for long catch-ups',
    },
    {
      src: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=960&q=85',
      tag: 'Ambience',
      title: 'Warm lights, slow evenings',
      sub: 'Chill spots right in Knowledge Park',
    },
    {
      src: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=960&q=85',
      tag: 'Coffee bar',
      title: 'Freshly poured every day',
      sub: 'Handcrafted brews, frappes & coolers',
    },
  ],
  // Neither is on the outlet's listing yet. Add them here (phone: '+91…', instagramHandle: '…') and the
  // Call and Instagram buttons appear under the cards.
};

const LANDING: Record<string, LandingCafe> = {
  'the-hims-cafe-knowledge-park': HIMS_KNOWLEDGE_PARK,
};

export const landingCafe = (slug: string): LandingCafe | null => LANDING[slug] ?? null;
