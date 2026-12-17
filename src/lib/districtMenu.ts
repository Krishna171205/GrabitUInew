import type { HomeTalk } from '@/components/dinein/RamyunHome';

/**
 * Cafes whose page is the Ramyun House landing (the Grabbit bunny and the bento of cards) with a menu laid out
 * like District's table menu (DistrictMenu), ordering through Grabbit's cart. Per outlet slug.
 * ponytail: a config map in code, like browseOnly.ts; move it to the cafe record when a second brand wants it.
 */
export type DistrictCafe = {
  /** The bunny's lines that belong to the cafe. */
  talk: HomeTalk;
  /** The menu's sections in this order; sections not named follow in the menu's own order. */
  groupOrder: string[];
  /** The landing's Menu card: shortcuts into these sections, in this order, under these short names. */
  shortcuts: Record<string, string>;
  /** Sections the menu's front page shows as a row of dishes, under the books. */
  rails: string[];
  /** The brand's Instagram, for an outlet that has none saved in its cafe settings. */
  instagram: string;
};

const COOKIE_POOKIE: DistrictCafe = {
  talk: {
    hi: 'Hi there!',
    tip: 'Psst… the Nutella waffle is a hug in a plate.',
    lateNight: 'Late-night waffles? Menu’s here!',
    blurb: 'Soft-baked cookies, Belgian waffles, mini pancakes and thick shakes.',
  },
  groupOrder: [
    'Soft Baked Cookies',
    'Belgian Waffles',
    'Waffle Cakes',
    'Mini Pancakes',
    'Specials',
    'Happy Hours',
    'Fries',
    'Thick Shakes',
    'Coffee',
    'Hot & Cold Chocolate',
    'Refreshing Drinks',
  ],
  shortcuts: {
    'Soft Baked Cookies': 'Cookies',
    'Belgian Waffles': 'Waffles',
    'Mini Pancakes': 'Pancakes',
    'Thick Shakes': 'Shakes',
    Coffee: 'Coffee',
  },
  rails: ['Soft Baked Cookies', 'Thick Shakes'],
  instagram: 'cookiepookiecookie', // as linked from cookiepookieindia.com
};

const DISTRICT_MENU: Record<string, DistrictCafe> = {
  'cookiepookie-ashok-vihar': COOKIE_POOKIE,
  'cookiepookie-shalimar-bagh': COOKIE_POOKIE,
};

export const districtCafe = (slug: string): DistrictCafe | null => DISTRICT_MENU[slug] ?? null;
