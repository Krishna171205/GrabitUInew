'use client';
/**
 * A Grabbit cafe on the Ramyun House site (RamyunExperience), per lib/cafeLanding: the Grabbit bunny's landing
 * in its studio look, its places and the photo menu, browse only (guests order and pay at the counter), fed
 * by the cafe's own Grabbit listing. Its cards: the menu (the hero), then the guest's rewards there (coins
 * and stamps) and its offers with a way to bring a friend, the games and rating the visit, and the cafe's
 * Instagram. Under them the round buttons, each only when it can work: a call, sharing the
 * page, and booking a table while the cafe takes bookings.
 *
 * Its menu page is District's table menu (DistrictMenu), or, for a cafe with a menu app (menuApp in
 * lib/cafeLanding), the menu as an app with a tab bar (AppMenu); the landing then leaves out its row of
 * sections and shows its top picks as the app's bigger tiles.
 */
import { useCallback, useEffect, useState } from 'react';
import type { GrabbitCafe, GrabbitMenuItem } from '@gradient365/gradient-commons';
import { offerHeadline, type GrabbitOffer } from '@/components/gb/offers';
import { fetchBookingInfo, type BookingInfo } from '@/lib/booking';
import type { LandingCafe } from '@/lib/cafeLanding';
import { hasRealPhoto } from '@/lib/menu-image';
import type { RamyunGlyph } from '@/lib/ramyunCatalog';
import { useCafePath } from '@/lib/skinContext';
import { useCafeWifi } from '@/components/gb/WifiCard';
import { useGoogleReviewUrl } from './DineInParts';
import type { CafeHours } from './DineInLanding';
import RamyunExperience from './RamyunExperience';
import DistrictMenu, { type DistrictCart } from './DistrictMenu';
import AppMenu, { type AgainItem } from './AppMenu';
import { MascotKindContext } from './mascotKind';
import { NewYearContext, Snowfall, useNewYear } from './NewYear';
import { dailyHours } from './ramyunKit';
import type { Card } from './RamyunHome';
import type { Dish } from './ramyunKit';

/** The menu first, as the hero; then the rest, in the studio look's sections (RamyunHome). */
const CARDS: Card[] = ['menu', 'rewards', 'offers', 'games', 'feedback', 'instagram', 'google'];

type Cafe = GrabbitCafe & {
  logo_url?: string | null;
  cover_url?: string | null;
  bio?: string | null;
  instagram_handle?: string | null;
  legal_name?: string | null;
  fssai_number?: string | null;
  quick_bite_ids?: number[] | null;
  outlet_area?: string | null;
  city?: string | null;
  hours?: CafeHours[] | null;
};

/** The drawn tile for a dish without a photo, by what it is: a hot drink or a cold one, momos, pasta, fries, else a wrap. */
function glyphFor(i: GrabbitMenuItem): RamyunGlyph {
  const what = `${i.subcategory_name ?? ''} ${i.name}`.toLowerCase();
  if (i.category === 'drinks') return /\bhot\b/.test(what) ? 'cup' : 'iced';
  if (/momo|dumpling/.test(what)) return 'dumpling';
  if (/pasta|noodle/.test(what)) return 'bowl';
  if (/fries|bites/.test(what)) return 'snackbag';
  return 'roll';
}

/** The listing's opening and closing times as every day's hours, where it has no week of hours. */
const everyDay = (opens?: string | null, closes?: string | null): CafeHours[] | undefined =>
  opens && closes ? [1, 2, 3, 4, 5, 6, 7].map((day_of_week) => ({ day_of_week, opens, closes })) : undefined;

export default function LandingExperience({
  slug,
  cafe: given,
  items,
  offers,
  isLoggedIn,
  table,
  tableCode,
  config,
  cart,
  customerName = null,
  topItems = [],
}: {
  slug: string;
  cafe: GrabbitCafe;
  items: GrabbitMenuItem[];
  offers: GrabbitOffer[];
  isLoggedIn: boolean;
  table: string | null;
  tableCode: string | null;
  config: LandingCafe;
  cart: DistrictCart;
  /** The logged-in guest's name, for the menu app's greeting. */
  customerName?: string | null;
  /** What the guest has ordered here before, for the menu app's Order again. */
  topItems?: AgainItem[];
}) {
  const cafe = given as Cafe;
  const cafePath = useCafePath(slug);
  const wifi = useCafeWifi(slug);
  const reviewUrl = useGoogleReviewUrl(slug);

  // Whether the cafe takes bookings or keeps a waitlist. Fails closed: no answer, no Book button.
  const [booking, setBooking] = useState<BookingInfo | null>(null);
  useEffect(() => {
    let live = true;
    void fetchBookingInfo(slug).then((r) => {
      if (live && r.data) setBooking(r.data);
    });
    return () => {
      live = false;
    };
  }, [slug]);

  const toDish = useCallback(
    (i: GrabbitMenuItem): Dish => ({
      ...i,
      group: i.subcategory_name || (i.category === 'drinks' ? 'Drinks' : 'Food'),
      // No heat marks (nothing here is rated for heat): the menu's own description is the note.
      meta: { kind: 'dessert', spice: 0, note: i.description ?? '', art: { glyph: glyphFor(i), tint: '#1B4575' } },
      photo: hasRealPhoto(i.image_url, slug) && i.image_url ? { kind: 'own', src: i.image_url } : null,
    }),
    [slug],
  );

  // A free-item reward ("Free Oreo Cheesecake") shows that dish's photo on the milestones, where the menu has it.
  const rewardPhoto = useCallback(
    (label: string) => {
      const want = label.toLowerCase().replace(/^\s*(a\s+)?free\s+/, '').trim();
      if (want.length < 3) return null;
      const shot = items.filter((i) => i.image_url && hasRealPhoto(i.image_url, slug));
      const name = (i: GrabbitMenuItem) => i.name.toLowerCase().trim();
      // The dish itself first, then a dish named for it, then the dish it names.
      const hit =
        shot.find((i) => name(i) === want) ??
        shot.find((i) => name(i).includes(want)) ??
        shot.find((i) => name(i).length >= 4 && want.includes(name(i)));
      return hit?.image_url ?? null;
    },
    [items, slug],
  );

  const name = config.displayName ?? cafe.name;
  const home = cafePath('');
  const hours = cafe.hours?.length ? cafe.hours : everyDay(cafe.opening_time, cafe.closing_time);
  const instagram = (cafe.instagram_handle || config.instagramHandle)?.trim().replace(/^@/, '');
  const phone = (cafe as { phone?: string | null }).phone?.trim() || config.phone;
  const googleUrl =
    reviewUrl ||
    (cafe.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${cafe.address}`)}`
      : null);
  const footerPhoto = cafe.cover_url || config.coverUrl;
  const live = offers.length;
  // Only an offer the cafe has live: without one, the showcase has no offer slide.
  const offerSlide = offers[0]
    ? {
        badge: 'Live offer',
        headline: `${offerHeadline(offers[0])} on your order`,
        sub: offers[0].title || 'Tap to view all cafe offers',
      }
    : null;
  // Till the cafe's handle is known: on localhost only, Instagram's search for the cafe, so the card can be
  // seen there; the live site leaves the card out.
  const instagramUrl = instagram
    ? `https://instagram.com/${encodeURIComponent(instagram)}`
    : process.env.NODE_ENV === 'development'
      ? `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(name)}`
      : null;

  const newYear = useNewYear(config.newYear);
  const page = (
    <RamyunExperience
      slug={slug}
      cafeName={name}
      logoUrl={cafe.logo_url}
      coverUrl={null}
      bio={cafe.bio}
      instagramHandle={instagram}
      address={cafe.address}
      hours={hours}
      wifi={wifi}
      reviewUrl={googleUrl}
      items={items}
      talk={config.talk}
      toDish={toDish}
      groupOrder={config.groupOrder ?? []}
      shortcuts={config.shortcuts}
      menuColor="#FFFFFF"
      look="studio"
      showcase={{ title: 'Food & vibe', vibes: config.vibeSlides, offer: offerSlide, banners: config.offerBanners }}
      topPicks={config.topPicks}
      palette={config.palette}
      nameLogo={config.logoUrl ?? null}
      flair={config.flair}
      // The menu app's look is soft, so the landing it opens from is too.
      soft={!!config.menuApp}
      exploreRow={!config.menuApp}
      pickTiles={config.menuApp ? 'app' : undefined}
      footerInfo={
        footerPhoto
          ? {
              photo: footerPhoto,
              area: cafe.outlet_area || cafe.city || name,
              address: cafe.address,
              hours: dailyHours(hours),
              phone: phone || null,
              amenities: config.amenities,
              fssai: cafe.fssai_number,
              attribution: `Ordering by Grabbit. Photography by ${name}.`,
            }
          : undefined
      }
      cards={CARDS}
      instagramUrl={instagramUrl}
      acts={{
        rewards: isLoggedIn ? 'Your rewards' : 'Start earning',
        offers: live ? `${live} live · Refer a friend` : 'Refer a friend',
      }}
      // Instagram is a card here, not a round button.
      reach={{
        phone: phone || null,
        share: { title: name, path: home },
        book: !!(booking?.bookings_open || booking?.waitlist_open),
      }}
      grabbit={{
        slug,
        cafeId: cafe.id,
        isLoggedIn,
        loginHref: `/login?next=${encodeURIComponent(home)}`,
        offers,
        sharePath: home,
        booking,
        rewardPhoto,
      }}
      // Feedback goes to Grabbit's table feedback, as the cafe's own menu page sends it.
      feedback={{
        endpoint: `/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/table-feedback`,
        extra: { table_code: tableCode },
      }}
      renderMenu={(slot) =>
        config.menuApp ? (
          <AppMenu
            slot={slot}
            slug={slug}
            cafe={cafe}
            displayName={name}
            table={table}
            offers={offers}
            isLoggedIn={isLoggedIn}
            customerName={customerName}
            topItems={topItems}
            cart={cart}
            palette={config.palette}
            app={config.menuApp}
            banners={config.offerBanners ?? []}
            picks={config.topPicks}
            cover={footerPhoto ?? null}
            coverSigned={!cafe.cover_url && !!config.coverSign}
            logo={config.logoUrl ?? cafe.logo_url ?? null}
          />
        ) : (
          <DistrictMenu
            slot={slot}
            slug={slug}
            cafe={cafe}
            table={table}
            tableCode={tableCode}
            offers={offers}
            isLoggedIn={isLoggedIn}
            wifi={wifi}
            reviewUrl={googleUrl}
            instagramHandle={instagram}
            rails={config.rails ?? []}
            cart={cart}
            palette={config.palette}
            flair={config.flair}
          />
        )
      }
    />
  );
  // Its landing, its places and its menu app are all hosted by the same mascot, and share the New Year's snow.
  return (
    <MascotKindContext.Provider value={config.mascot ?? 'bunny'}>
      <NewYearContext.Provider value={newYear}>{page}</NewYearContext.Provider>
      {newYear && <Snowfall />}
    </MascotKindContext.Provider>
  );
}
