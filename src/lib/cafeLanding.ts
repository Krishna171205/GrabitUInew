import type { HomeTalk } from '@/components/dinein/RamyunHome';
import type { ShowcaseVibe } from '@/components/dinein/StudioShowcase';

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
};

const HIMS_KNOWLEDGE_PARK: LandingCafe = {
  displayName: 'The Hims Cafe',
  // The outlet has no cover of its own yet: the brand's photo stands in until it does.
  coverUrl: 'https://d1k5bio7n5wlqi.cloudfront.net/hims/cover.jpg',
  talk: {
    hi: 'Namaste!',
    tip: 'Psst… don’t skip the momos!',
    lateNight: 'Up late? Peek at the menu!',
    blurb: 'Mountain burgers, wraps, momos and pasta, with frappes, iced coffees and mocktails.',
  },
  shortcuts: {
    'Himalayan Dumplings': 'Momos',
    'Mountain Burgers': 'Burgers',
    'The Himalayan Wraps': 'Wraps',
    'Peak Brew Frappe': 'Frappes',
    'Glacier Coolers': 'Iced coffee',
  },
  searchHint: 'Search momos, burgers, frappes...',
  rails: ['Himalayan Dumplings', 'Peak Brew Frappe'],
  amenities: ['Dine-in', 'Takeaway', 'Freshly brewed', 'Student hangout'],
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
