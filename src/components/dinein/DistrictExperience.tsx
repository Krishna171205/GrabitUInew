'use client';
/**
 * A Grabbit cafe on the Ramyun House landing (the bunny, the bento of cards, its places), with its menu laid
 * out like District's (DistrictMenu) and ordering through Grabbit's cart: Cookie Pookie's outlets, per
 * lib/districtMenu. Everything Ramyun-specific (the bunny's lines, the sections, the photos) comes from the
 * cafe's config and its own Grabbit menu.
 */
import { useCallback } from 'react';
import type { GrabbitCafe, GrabbitMenuCategory, GrabbitMenuItem } from '@gradient365/gradient-commons';
import type { GrabbitOffer } from '@/components/gb/offers';
import { useCafeWifi } from '@/components/gb/WifiCard';
import { hasRealPhoto } from '@/lib/menu-image';
import { useSkin } from '@/lib/skinContext';
import type { DistrictCafe } from '@/lib/districtMenu';
import type { RamyunItemMeta } from '@/lib/ramyunCatalog';
import { useGoogleReviewUrl } from './DineInParts';
import type { CafeHours } from './DineInLanding';
import RamyunExperience from './RamyunExperience';
import DistrictMenu, { type DistrictCart } from './DistrictMenu';
import type { Dish } from './ramyunKit';

const SECTION_OF: Record<GrabbitMenuCategory, string> = {
  food: 'Food',
  drinks: 'Drinks',
  desserts: 'Desserts',
  specials: 'Specials',
  addons: 'Add-ons',
};
/** Ramyun House's notes and heat don't apply here: nothing is spicy, and the menu's own description is the note. */
const PLAIN: RamyunItemMeta = { kind: 'dessert', spice: 0, note: '', art: { glyph: 'popsicle', tint: '#1B4575' } };

type Cafe = GrabbitCafe & {
  logo_url?: string | null;
  cover_url?: string | null;
  bio?: string | null;
  instagram_handle?: string | null;
  legal_name?: string | null;
  fssai_number?: string | null;
  quick_bite_ids?: number[] | null;
  hours?: CafeHours[] | null;
};

export default function DistrictExperience({
  slug,
  cafe: given,
  items,
  offers,
  isLoggedIn,
  table,
  tableCode,
  config,
  cart,
}: {
  slug: string;
  cafe: GrabbitCafe;
  items: GrabbitMenuItem[];
  offers: GrabbitOffer[];
  isLoggedIn: boolean;
  table: string | null;
  tableCode: string | null;
  config: DistrictCafe;
  cart: DistrictCart;
}) {
  const cafe = given as Cafe;
  const skin = useSkin();
  // The Wi-Fi password stays out of the server's HTML: fetched here, once the page is up.
  const wifi = useCafeWifi(slug);
  const reviewUrl = useGoogleReviewUrl(slug);

  const toDish = useCallback(
    (i: GrabbitMenuItem): Dish => ({
      ...i,
      group: i.subcategory_name || SECTION_OF[i.category],
      meta: { ...PLAIN, note: i.description ?? '' },
      photo: hasRealPhoto(i.image_url, skin) && i.image_url ? { kind: 'own', src: i.image_url } : null,
    }),
    [skin],
  );

  return (
    <RamyunExperience
      slug={slug}
      cafeName={cafe.name}
      logoUrl={cafe.logo_url}
      coverUrl={cafe.cover_url}
      bio={cafe.bio}
      instagramHandle={cafe.instagram_handle || config.instagram}
      address={cafe.address}
      hours={cafe.hours ?? undefined}
      wifi={wifi}
      reviewUrl={reviewUrl}
      items={items}
      talk={config.talk}
      toDish={toDish}
      groupOrder={config.groupOrder}
      shortcuts={config.shortcuts}
      menuColor="#FFFFFF"
      // A Grabbit cafe: feedback goes to Grabbit's table feedback (as the menu's own feedback sheet does),
      // not to the browse-only route, which knows only Omega's cafes.
      feedback={{
        endpoint: `/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/table-feedback`,
        extra: { table_code: tableCode },
      }}
      renderMenu={(slot) => (
        <DistrictMenu
          slot={slot}
          slug={slug}
          cafe={cafe}
          table={table}
          tableCode={tableCode}
          offers={offers}
          isLoggedIn={isLoggedIn}
          wifi={wifi}
          reviewUrl={reviewUrl}
          instagramHandle={cafe.instagram_handle || config.instagram}
          rails={config.rails}
          cart={cart}
        />
      )}
    />
  );
}
