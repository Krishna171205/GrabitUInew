'use client';
import dynamic from 'next/dynamic';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import type { GrabbitCafe, GrabbitMenuItem, GrabbitMenuCategory, GrabbitMenuAddon, GrabbitMenuVariation, GrabbitMenuOptionGroup } from '@gradient365/gradient-commons';
import { useCart, cartLineKey } from '@/store/cart';
import { openStatusLabel } from '@/lib/utils';
import { pushViewItem, pushAddToCart } from '@/lib/ecommerceEvents';
import { MS, Veg } from '@/components/gb/kit';
import { VoiceSearch } from '@/components/gb/VoiceSearch';
import { inr, fmtTime12, todayHours, type DayHours } from '@/components/gb/format';
import { ph } from '@/components/gb/data';
import { BookingButtons } from '@/components/gb/BookingSheet';
import { OfferStrip } from '@/components/gb/OfferStrip';
import type { GrabbitOffer } from '@/components/gb/offers';
import { PairingSheet } from '@/components/gb/PairingSheet';
import { pairingsFor } from '@/components/gb/pairings';
import { itemMrp, priceByName } from '@/components/gb/combo-price';
import { CustomizeSheet, type CustomizeSelection } from '@/components/gb/CustomizeSheet';
import { StampStrip } from '@/components/gb/StampCard';
import { WalletButtons } from '@/components/gb/WalletButtons';
import type { StampStatus } from '@/lib/loyalty';
import { CafeReviewsSheet } from '@/components/gb/CafeReviewsSheet';
import { useBackTo } from '@/lib/useBackTo';
import { directionsUrl, distanceLabel } from '@/components/gb/maps';
import { useSavedCoords } from '@/components/gb/location';
import { menuImageSrc, hasRealPhoto } from '@/lib/menu-image';
import { setDineInTable, setTableVisit, tableVisit } from '@/lib/dinein';
import { COVER_ART, FIND_US } from '@/lib/cafeSkin';
import { splitNutrition } from '@/lib/nutrition';
import { MENU_TAG_FILTERS, matchesTagFilters, dietaryBadges, containsLine, type MenuTagFilter } from '@/lib/menuTags';
import { useSkin, useCafePath } from '@/lib/skinContext';
import { CafeFindUs } from '@/components/gb/CafeFindUs';
import { CafeSoldBy } from '@/components/gb/CafeSoldBy';
import { useBrandOutlets } from '@/components/gb/OutletSwitch';
import type { RealCafe } from '@/components/gb/cards';
import TablePage from '@/components/dinein/TablePage';
import DineInLanding, { type CafeHours } from '@/components/dinein/DineInLanding';
// Only a few cafes' pages use these (browse-only cafes, the District-style menu, the Ramyun House-style
// landing on a Grabbit listing), so they're split out of the bundle every other cafe page loads. Still
// rendered on the server.
const RamyunExperience = dynamic(() => import('@/components/dinein/RamyunExperience'));
const DistrictExperience = dynamic(() => import('@/components/dinein/DistrictExperience'));
const LandingExperience = dynamic(() => import('@/components/dinein/LandingExperience'));
import { browseCafe, isBrowseOnly } from '@/lib/browseOnly';
import { districtCafe } from '@/lib/districtMenu';
import { landingCafe } from '@/lib/cafeLanding';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';

/** The shared mascot illustration is portrait - cropping it with object-fit: cover lops
 *  off its feet in anything wider than roughly square (the large-list card's photo box,
 *  a 4:3 landscape, cut it at the ankles). A real photo is fine to crop; this placeholder
 *  never should be, so it always shows in full instead (letterboxed on the same soft
 *  background the circle thumbnails already use). */
function imageFit(imageUrl: string | null | undefined, slug?: string): 'cover' | 'contain' {
  return hasRealPhoto(imageUrl, slug) ? 'cover' : 'contain';
}

const CATEGORIES: GrabbitMenuCategory[] = ['drinks', 'food', 'specials', 'desserts', 'addons'];
const CATEGORY_LABELS: Record<GrabbitMenuCategory, string> = {
  drinks: 'Drinks', food: 'Food', specials: 'Specials', desserts: 'Desserts', addons: 'Add-ons',
};

// The Buzz reference sheet is Figtree throughout; the rest of the app's UI text is Satoshi.
const SHEET_FONT = 'var(--font-display), var(--font-deva), system-ui, sans-serif';

// Sort modes for the menu list (Zomato-style). Only real signals — price is the
// one universal field; ratings/popularity aren't in the backend yet.
const SORT_MODES = [
  { id: 'recommended', label: 'Recommended', icon: 'auto_awesome' },
  { id: 'price_asc', label: 'Price: Low to High', icon: 'north' },
  { id: 'price_desc', label: 'Price: High to Low', icon: 'south' },
  { id: 'name_az', label: 'Name: A to Z', icon: 'sort_by_alpha' },
] as const;
type SortModeId = typeof SORT_MODES[number]['id'];


interface TopItem {
  menu_item_id: number;
  menu_item_name: string;
  price: number;
  image_url: string | null;
  total_ordered: number;
}

interface FavItem {
  menu_item_id: number;
  menu_item_name: string;
  price: number;
  image_url: string | null;
}

/** Data-driven, cafe-independent - see preorderservice's OrderService.highlyReorderedForCafe.
    Not part of the shared package type since nothing outside this grid needs it. */
type MenuItemWithRating = GrabbitMenuItem & { highly_reordered?: boolean };

/** avg_rating/review_count aren't on the shared GrabbitCafe type yet - single consumer. */
type CafeWithRating = GrabbitCafe & { avg_rating?: number | null; review_count?: number; logo_url?: string | null; bio?: string | null; brand_color?: string | null; instagram_handle?: string | null; cooking_request_enabled?: boolean; legal_name?: string | null; address?: string | null; fssai_number?: string | null; table_call_waiter?: boolean | null; table_call_water?: boolean | null; table_call_bill?: boolean | null; table_call_cutlery?: boolean | null; table_service_enabled?: boolean | null; quick_bite_ids?: number[] | null };

interface Props {
  slug: string;
  cafeList?: RealCafe[];
  cafe: CafeWithRating;
  items: MenuItemWithRating[];
  addons: GrabbitMenuAddon[];
  variations: GrabbitMenuVariation[];
  optionGroups: GrabbitMenuOptionGroup[];
  customerName?: string | null;
  topItems?: TopItem[];
  favorites?: FavItem[];
  offers?: GrabbitOffer[];
  isLoggedIn?: boolean;
  table?: string | null;
  /** The ?t= code that table came from; sent with the order and staff calls, never the number. */
  tableCode?: string | null;
  /** The link carried a table code that did not verify: ask the guest to scan again. */
  tableLinkInvalid?: boolean;
  initialQuery?: string | null;
  initialAcceptingOrders?: boolean;
  initialReopensAt?: string | null;
  /** Browse-only cafes (Omega-fed): Google review link and Wi-Fi, which the Grabbit hooks cannot supply for them. */
  browse?: { reviewUrl: string | null; wifi: { ssid: string; password: string | null } | null };
}

function TagBadges({ item }: { item: { allergens?: string[]; dietary?: string[] } }) {
  const badges = dietaryBadges(item);
  const contains = containsLine(item);
  if (badges.length === 0 && !contains) return null;
  return (
    <div style={{ marginTop: 5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
      {badges.map(b => (
        <span key={b} style={{ fontSize: 10, fontWeight: 700, lineHeight: 1, padding: '3px 6px', borderRadius: 999, background: 'var(--gb-green-tint)', color: 'var(--gb-green)', whiteSpace: 'nowrap' }}>{b}</span>
      ))}
      {contains && <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--gb-muted)', lineHeight: 1.3 }}>Contains: {contains}</span>}
    </div>
  );
}

export default function MenuClient({ slug, cafeList, cafe, items: initialItems, addons, variations = [], optionGroups = [], customerName, topItems = [], favorites = [], offers: initialOffers = [], isLoggedIn = false, table = null, tableCode = null, tableLinkInvalid = false, initialQuery = null, initialAcceptingOrders, initialReopensAt = null, browse }: Props) {
  const skin = useSkin();
  const cafePath = useCafePath(slug);
  // On the cafe's own address there is no Grabbit home to go back to (/home redirects to the cafe
  // page), and the home is where profile/orders live, so show a profile icon instead of Back.
  const ownAddress = !!skin && skin === slug;
  const [favIds, setFavIds] = useState<Set<number>>(new Set(favorites.map(f => f.menu_item_id)));

  // A staff member marking an item out of stock (or back in) mid-browse had no way to
  // reach a customer already on this page short of them reloading. Items were a plain
  // prop with no live-update path; CAFE_CONFIG_CHANGED already fires for this (menu
  // pushes and single-item/add-on edits alike - see MenuService/InternalCafeService),
  // it's just a bare "something changed" signal with no item data, so refetch the menu
  // and swap in the fresh list rather than trying to patch fields from the event itself.
  const [items, setItems] = useState<MenuItemWithRating[]>(initialItems);
  useEffect(() => setItems(initialItems), [initialItems]);

  // Offers have the same gap as items: a customer already on the page never sees one
  // end or a new one start until reload. OfferService now fires CAFE_CONFIG_CHANGED
  // on create/update/delete too, so the same event refetches both off one connection.
  const [offers, setOffers] = useState<GrabbitOffer[]>(initialOffers);
  useEffect(() => setOffers(initialOffers), [initialOffers]);

  // The cafe's stamp card + this customer's progress. Logged-in only (it is keyed by phone);
  // fails quiet, since a missing card is just an absent strip.
  const [stamp, setStamp] = useState<StampStatus | null>(null);
  const [browseMenu, setBrowseMenu] = useState(false);
  const [landed, setLanded] = useState(false); // the loading screen plays once, not again on the way back from the menu
  useEffect(() => {
    if (!browseMenu) return;
    const onPop = () => setBrowseMenu(false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [browseMenu]);
  useEffect(() => {
    if (!isLoggedIn || !cafe?.id) { setStamp(null); return; }
    fetch(`/api/proxy/grabit/loyalty/stamps?cafeId=${cafe.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((v: StampStatus | null) => setStamp(v?.active ? v : null))
      .catch(() => setStamp(null));
  }, [isLoggedIn, cafe?.id]);

  // Browse-only cafes (see browseOnly.ts) are fed by Omega and have no Grabbit listing, so this stream,
  // the menu/offers refetch and the status checks below have nothing to talk to: skip them all. Left on,
  // the stream errors, onerror refetches two 404s, and EventSource reconnects every few seconds.
  const grabbitLive = !isBrowseOnly(slug);

  useEffect(() => {
    if (!grabbitLive) return;
    const refetchMenu = () => {
      fetch(`/api/proxy/grabit/menu/${slug}`)
        .then(res => res.ok ? res.json() : null)
        .then(d => { if (d?.items) setItems(d.items); })
        .catch(() => {});
      fetch(`/api/proxy/grabit/offers/${slug}`)
        .then(res => res.ok ? res.json() : null)
        .then(d => { if (Array.isArray(d)) setOffers(d); })
        .catch(() => {});
    };
    const stream = new EventSource(`/api/stream/grabit/cafes/${slug}`);
    stream.addEventListener('CAFE_CONFIG_CHANGED', refetchMenu);
    stream.onerror = refetchMenu;
    return () => stream.close();
  }, [slug, grabbitLive]);

  // Omega's store-status toggle, on top of the scheduled hours below. Seeded server-side
  // (initialAcceptingOrders) so the page renders open/closed correct on first paint; only
  // re-fetch client-side if the server didn't know. Defaults true (fail-open) otherwise.
  const [acceptingOrders, setAcceptingOrders] = useState(initialAcceptingOrders !== false);
  const [reopensAt, setReopensAt] = useState<string | null>(initialReopensAt);
  useEffect(() => {
    if (!grabbitLive || initialAcceptingOrders !== undefined) return;
    fetch(`/api/proxy/grabit/cafes/${slug}/status`)
      .then(res => res.ok ? res.json() : null)
      .then(d => { if (d) { setAcceptingOrders(d.acceptingOrders !== false); setReopensAt(d.reopensAt ?? null); } })
      .catch(() => {});
  }, [slug, initialAcceptingOrders, grabbitLive]);

  // A customer browsing this page while the cafe goes offline (or back online) had no
  // way to find out short of reloading. Unlike delivery/COD there's no event to listen
  // for here: /cafes/{slug}/status is a live, uncached passthrough straight to Omega's
  // own outlet-status endpoint on every call (OmegaPushService.isAcceptingOrders), so
  // the only gap is that this page just never called it again after mount. A 45s poll
  // plus a refetch on refocus is the honest fix for a field with no push signal, same
  // shape as the order-tracking page's own poll backstop.
  useEffect(() => {
    if (!grabbitLive) return;
    const refetchStatus = () => {
      fetch(`/api/proxy/grabit/cafes/${slug}/status`)
        .then(res => res.ok ? res.json() : null)
        .then(d => { if (d) { setAcceptingOrders(d.acceptingOrders !== false); setReopensAt(d.reopensAt ?? null); } })
        .catch(() => {});
    };
    const poll = setInterval(refetchStatus, 45000);
    const onVisible = () => { if (document.visibilityState === 'visible') refetchStatus(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [slug, grabbitLive]);

  async function toggleFavorite(menuItemId: number) {
    const wasFav = favIds.has(menuItemId);
    setFavIds(prev => {
      const next = new Set(prev);
      wasFav ? next.delete(menuItemId) : next.add(menuItemId);
      return next;
    });
    try {
      // The API runs Jackson SNAKE_CASE: a camelCase body binds to nulls and 400s,
      // which is how favourites silently stopped saving. Check the status too.
      const res = await fetch('/api/proxy/grabit/favorites/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cafe_id: cafe.id, menu_item_id: menuItemId }),
      });
      if (!res.ok) throw new Error(`favorite toggle failed: ${res.status}`);
    } catch {
      setFavIds(prev => {
        const next = new Set(prev);
        wasFav ? next.add(menuItemId) : next.delete(menuItemId);
        return next;
      });
    }
  }
  const router = useRouter();
  // At a table the page has its own back handling (menu page layer, table home); never the Grabbit-wide home.
  // The District-style cafes (lib/districtMenu) step back through their own landing, menu and sheets.
  useBackTo(table || isBrowseOnly(slug) || districtCafe(slug) || landingCafe(slug) ? null : '/home'); // browser back matches the hero back arrow

  // Dine-in tag entry (/{slug}?t=<code>): remember the table for this session so cart/checkout become
  // dine-in (no pickup slot), and for the visit so every screen leads back here. A plain visit with no
  // ?t is sent back to this tab's table; only with no table on record does it clear back to pickup.
  // A plain cafe URL for a guest at a table: show nothing (not the plain menu) for the moment the switch takes.
  // Set before first paint; the effect below does the navigation, and the timer is a safety net if it never lands.
  const [bouncing, setBouncing] = useState(false);
  useLayoutEffect(() => {
    if (!table && !tableLinkInvalid && tableVisit(slug)) {
      setBouncing(true);
      const t = setTimeout(() => setBouncing(false), 2500);
      return () => clearTimeout(t);
    }
  }, [slug, table, tableLinkInvalid]);
  useEffect(() => {
    if (table && tableCode) {
      setDineInTable(table, tableCode);
      setTableVisit({ slug, table, code: tableCode });
      return;
    }
    const visit = tableLinkInvalid ? null : tableVisit(slug);
    if (visit) { router.replace(cafePath(`?t=${encodeURIComponent(visit.code)}`)); return; }
    setDineInTable(null, null);
    setTableVisit(null);
  }, [slug, table, tableCode, tableLinkInvalid, router, cafePath]);
  // Single-select, at subcategory granularity (Cold Coffee, Mojitos, Snacks, ...), not
  // the coarse 5-value category enum - a real cafe's menu is organized at the
  // subcategory level (Raydee's actual menu: 3 categories, 11 subcategories), and the
  // reference app's own rail browses at this level too. An item with no subcategory on
  // file falls back to its coarse category label, same as `sections` below already does,
  // so it still lands under something browsable instead of being unreachable.
  const [activeSubcat, setActiveSubcat] = useState<string>('all');
  // Which menu sections are collapsed (Zomato-style), keyed by section key (see
  // `sections` below) - a set of the collapsed ones, not the open ones, so every section
  // starts expanded without having to know the full list up front.
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  // Grid / compact list / large list, remembered per browser so it reopens the way this
  // customer last left it. localStorage only - a personal display preference, not
  // something the cart store or any other customer needs to see.
  const VIEW_MODE_KEY = 'gb:menu-view-mode';
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'list-lg'>('grid');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      if (saved === 'grid' || saved === 'list' || saved === 'list-lg') setViewMode(saved);
    } catch { /* private browsing / storage disabled - just keep the default */ }
  }, []);
  const changeViewMode = (m: 'grid' | 'list' | 'list-lg') => {
    setViewMode(m);
    try { localStorage.setItem(VIEW_MODE_KEY, m); } catch { /* see above */ }
  };
  const [showViewPicker, setShowViewPicker] = useState(false);
  const [sortMode, setSortMode] = useState<SortModeId>('recommended');
  const [showSortSheet, setShowSortSheet] = useState(false);
  // Veg/Non-Veg: real filter on item.is_veg, which Omega pushes per item (a cafe with
  // non-veg dishes shows them under Non-Veg).
  const [activeDiet, setActiveDiet] = useState<Set<'veg' | 'non_veg'>>(new Set());
  // Allergen/dietary tags from the cafe's Omega menu (allergens + dietary on each item). Unlike
  // Veg/Non-Veg these AND together; items a cafe has not tagged have empty lists.
  const [activeTagFilters, setActiveTagFilters] = useState<Set<MenuTagFilter>>(new Set());
  const toggleTagFilter = (id: MenuTagFilter) => setActiveTagFilters(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  // In Stock is on by default (a customer opens the menu wanting to order, not to browse
  // what's sold out) and, unlike New/Rated 4+ below, is a real toggle: removing it reveals
  // unavailable items instead of doing nothing. "New" and "Rated 4+" aren't offered at
  // all - nothing on GrabbitMenuItem backs either one (no per-item rating, no created-at
  // freshness window), and a chip that filters against data that doesn't exist would just
  // silently show nothing, same trap Non-Veg would be in if item.is_veg didn't exist.
  const [activeTags, setActiveTags] = useState<Set<'in_stock' | 'bestseller' | 'highly_reordered' | 'on_offer'>>(new Set(['in_stock']));
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  // Laptop only: the cart is a drawer from the right, not a permanent column.
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  // Set once a laptop customer jumps between dishes inside the item dialog, so it crossfades
  // in place instead of replaying its entrance each time.
  const [sheetSwapped, setSheetSwapped] = useState(false);
  const [query, setQuery] = useState(initialQuery ?? '');
  // The search bar used to sit open and full-width every time, permanently eating a row
  // above the category rail - collapsed to just its icon (matches the compact "Explore
  // items" header reference) until tapped, or until there's already a query to show.
  const [searchOpen, setSearchOpen] = useState(!!initialQuery);
  // Hide the sticky search/filter header while the user scrolls down through items, bring it
  // back on any upward scroll (they likely want to search or filter). Small deltas ignored so
  // touch jitter doesn't flicker it; always shown near the top of the page.
  const [headerHidden, setHeaderHidden] = useState(false);
  const headerSentinelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  // Floating Categories pill + cart bar get out of the way once the user reaches the end of the
  // menu (the Find us footer, or the last 120px of the page when there is no footer).
  const findUsRef = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    let footerVisible = false;
    const update = () => setAtEnd(footerVisible || window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 120);
    const io = findUsRef.current ? new IntersectionObserver(([e]) => { footerVisible = e.isIntersecting; update(); }) : null;
    if (io && findUsRef.current) io.observe(findUsRef.current);
    window.addEventListener('scroll', update, { passive: true });
    return () => { io?.disconnect(); window.removeEventListener('scroll', update); };
  }, [skin]);
  const fabHide: React.CSSProperties = atEnd
    ? { opacity: 0, pointerEvents: 'none', translate: '0 16px' }
    : { opacity: 1, translate: '0 0' };
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 8) return;
      // only once the content under the header has scrolled up past the viewport top. The header
      // keeps its place in the page flow while it is stuck, so hiding it any sooner leaves a blank
      // band (as tall as the header) above the first items until they scroll up into it.
      const stuck = (headerSentinelRef.current?.getBoundingClientRect().top ?? 1) <= -(headerRef.current?.offsetHeight ?? 0);
      setHeaderHidden(dy > 0 && stuck);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [showCategoriesSheet, setShowCategoriesSheet] = useState(false);
  useBodyScrollLock(showCategoriesSheet);
  const categoriesGridRef = useRef<HTMLDivElement>(null);
  const [categoriesScrollable, setCategoriesScrollable] = useState(false);
  const [customizeItem, setCustomizeItem] = useState<GrabbitMenuItem | null>(null);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const { addItem: addItemRaw, updateQty, clearCart, items: heldItems, total, cafeSlug: cartCafe } = useCart();
  // Every add_to_cart call site below still calls `addItem` unchanged - wrapping once
  // here instead of pushing the GA4 event at each of the 4 call sites individually.
  const addItem: typeof addItemRaw = (item, cafeSlugArg) => {
    addItemRaw(item, cafeSlugArg);
    pushAddToCart(item);
  };
  // The cart survives moving between cafes, but it belongs to exactly one: adding
  // anything here replaces it wholesale (see the store's addItem). Until that happens
  // another cafe's basket is not this page's, so nothing here counts it - the rail
  // would otherwise list food this kitchen doesn't make, and the pill would offer a
  // checkout for it under this cafe's slug.
  const cartIsThisCafe = cartCafe === null || cartCafe === slug;
  const cartItems = cartIsThisCafe ? heldItems : [];
  const cartTotal = () => (cartIsThisCafe ? total() : 0);
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  useEffect(() => { if (cartCount === 0) setCartDrawerOpen(false); }, [cartCount]);
  // Inline steppers (menu grid + carousels) have no addon context, so they only ever
  // adjust the plain (no-addon) line. Addon-variant quantities are adjusted on the cart page.
  const plainLineKey = (id: number) => cartLineKey({ menu_item_id: id, addons: undefined });
  // Scoped to that same plain line: counting addon variants here showed a stepper whose
  // -/+ couldn't move it (cart holds only "burger + cheese"), and whose "-" deleted the
  // whole untouched plain line when both existed.
  const qtyOf = (id: number) => cartItems.find(i => cartLineKey(i) === plainLineKey(id))?.quantity ?? 0;

  // Closed cafe: block adding, shake the tapped button, show a self-dismissing toast.
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [closedToast, setClosedToast] = useState(false);
  function guardedAdd(id: number, fn: () => void) {
    if (!open) {
      setShakeId(id);
      setTimeout(() => setShakeId(null), 500);
      setClosedToast(true);
      setTimeout(() => setClosedToast(false), 3000);
      return;
    }
    fn();
  }

  // topItems/favorites are stale snapshots (order history, favorite toggles) that can
  // outlive the item being pulled off the menu or repriced — cross-check against the
  // live menu (`items`) before letting either carousel add to cart.
  const itemById = new Map(items.map(i => [i.id, i]));
  const liveTopItems = topItems.filter(t => itemById.get(t.menu_item_id)?.is_available);

  const addonsBySubcategory = new Map<number, GrabbitMenuAddon[]>();
  for (const a of addons) {
    if (!a.is_available) continue;
    const list = addonsBySubcategory.get(a.subcategory_id) ?? [];
    list.push(a);
    addonsBySubcategory.set(a.subcategory_id, list);
  }
  function addonsFor(item: GrabbitMenuItem): GrabbitMenuAddon[] {
    return item.subcategory_id ? (addonsBySubcategory.get(item.subcategory_id) ?? []) : [];
  }

  // Variations and option groups are per item and pushed from Omega, unlike the legacy
  // add-ons above which the cafe authors against a whole subcategory.
  const variationsByItem = new Map<number, GrabbitMenuVariation[]>();
  for (const v of variations) {
    const list = variationsByItem.get(v.menu_item_id) ?? [];
    list.push(v);
    variationsByItem.set(v.menu_item_id, list);
  }
  const groupsByItem = new Map<number, GrabbitMenuOptionGroup[]>();
  for (const g of optionGroups) {
    const list = groupsByItem.get(g.menu_item_id) ?? [];
    list.push(g);
    groupsByItem.set(g.menu_item_id, list);
  }
  const variationsFor = (item: GrabbitMenuItem) => variationsByItem.get(item.id) ?? [];
  const groupsFor = (item: GrabbitMenuItem) => groupsByItem.get(item.id) ?? [];
  const pricesByName = priceByName(items);
  const mrpByItem = new Map(items.map(i => [i.id, itemMrp(i, variationsFor(i), groupsFor(i), pricesByName)]));

  function addTop(item: TopItem) {
    const live = itemById.get(item.menu_item_id);
    if (!live?.is_available) return;
    addItem({ menu_item_id: item.menu_item_id, name: live.name, price: live.price, quantity: 1, image_url: item.image_url, category: live.category }, slug);
  }

  const favoriteItems = items.filter(i => favIds.has(i.id) && i.is_available);

  // The favourites strip is a fixed-height single row, so a 2nd/3rd favourite added while
  // it's already showing doesn't change the page's height at all - the only disruptive
  // change is the strip mounting or unmounting (0 <-> 1 favourites), which inserts/removes
  // a whole section above everything else on the page. Compensate scroll by exactly that
  // height each way so a user scrolled down doesn't see the page silently shift under
  // them; skip it if they're already at the top, where the change is just normal, visible
  // content moving in the direction they'd expect. Native CSS scroll anchoring would
  // otherwise try to do this too on Chrome/Firefox (doubling up with this) while doing
  // nothing on Safari, so it's turned off globally (globals.css) in favour of this one
  // explicit, cross-browser implementation.
  const favSectionRef = useRef<HTMLDivElement>(null);
  const favSectionHeightRef = useRef(0);
  const hadFavoritesRef = useRef(favoriteItems.length > 0);
  useLayoutEffect(() => {
    if (favSectionRef.current) favSectionHeightRef.current = favSectionRef.current.offsetHeight;
  });
  useLayoutEffect(() => {
    const hasFavorites = favoriteItems.length > 0;
    if (window.scrollY > 0) {
      // behavior: 'instant' matters - html has scroll-smooth (Tailwind), so an
      // unqualified scrollBy here would itself glide over ~300ms and read as exactly
      // the jump this is meant to prevent.
      if (!hadFavoritesRef.current && hasFavorites && favSectionRef.current) {
        window.scrollBy({ top: favSectionRef.current.offsetHeight, behavior: 'instant' });
      } else if (hadFavoritesRef.current && !hasFavorites) {
        window.scrollBy({ top: -favSectionHeightRef.current, behavior: 'instant' });
      }
    }
    hadFavoritesRef.current = hasFavorites;
  }, [favoriteItems.length]);


  useEffect(() => {
    if (cafe?.id) sessionStorage.setItem(`grabbit_cafe_id_${slug}`, String(cafe.id));
  }, [slug, cafe?.id]);

  // Fires once per cafe visit, not on every filter/sort re-render - gated on slug
  // rather than in a dep-less effect since MenuClient stays mounted across
  // client-side nav between cafes in some flows.
  const viewItemFiredRef = useRef<string | null>(null);
  useEffect(() => {
    if (viewItemFiredRef.current === slug || items.length === 0) return;
    viewItemFiredRef.current = slug;
    pushViewItem(items.map(item => ({ id: item.id, name: item.name, price: item.price })));
  }, [slug, items]);

  const q = query.trim().toLowerCase();
  // Matches the item name or its cafe-authored subcategory (e.g. "Mocktails"), not just
  // the category enum - that's coarse (drinks/food/specials/...) and wouldn't match at all.
  // In Stock is a straight AND (on by default, so this behaves exactly like the old
  // hardcoded i.is_available filter until someone removes it), kept apart from the rest
  // of Top Picks, which is an OR-group: picking Bestseller and On Offer together means
  // "show me either", not "only items that are both".
  const otherTags = [...activeTags].filter(t => t !== 'in_stock');
  const available = items.filter(i =>
    (!activeTags.has('in_stock') || i.is_available)
    && (!q || i.name.toLowerCase().includes(q) || i.subcategory_name?.toLowerCase().includes(q))
    // Selecting both (or neither) means no dietary opinion - show everything, same as
    // the reference sheet's two independent toggle pills.
    && (activeDiet.size === 0 || activeDiet.size === 2 || (activeDiet.has('veg') ? i.is_veg : !i.is_veg))
    && matchesTagFilters(i, activeTagFilters)
    && (otherTags.length === 0 || otherTags.some(t =>
        t === 'bestseller' ? i.is_bestseller
        : t === 'highly_reordered' ? i.highly_reordered
        : (mrpByItem.get(i.id) != null && mrpByItem.get(i.id)! > i.price)))
  );
  // Sort applies within the current category/subcategory view — Recommended keeps the
  // cafe's own menu order (sort_order from the backend).
  function sorted(list: MenuItemWithRating[]): MenuItemWithRating[] {
    if (sortMode === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortMode === 'name_az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list; // recommended: keep backend order
  }
  // Every subcategory in the menu, in first-appearance order (the cafe's own sort_order)
  // - same key an item falls under in `sections` below, so the rail/sheet and the section
  // headers always agree on what a "category" is here.
  const allSubcats = (() => {
    const order: string[] = [];
    const seen = new Set<string>();
    for (const i of available) {
      const key = i.subcategory_name || CATEGORY_LABELS[i.category];
      if (!seen.has(key)) { seen.add(key); order.push(key); }
    }
    return order;
  })();
  // Thumbnail for a subcategory: prefer an item that actually has a photo over just the
  // first item in it - otherwise a subcat whose first-added item happens to be photo-less
  // shows the shared placeholder even when its other items have real photos.
  const subcatThumb = (name: string) => {
    const items = available.filter(i => (i.subcategory_name || CATEGORY_LABELS[i.category]) === name);
    return items.find(i => hasRealPhoto(i.image_url, skin)) || items[0];
  };
  useEffect(() => {
    if (!showCategoriesSheet) return;
    const el = categoriesGridRef.current;
    if (el) setCategoriesScrollable(el.scrollHeight - el.clientHeight > 8);
  }, [showCategoriesSheet, allSubcats.length]);
  // In Stock being ON is the default, unchanged state - it shouldn't inflate the count or
  // show as a removable pill until someone actually turns it off.
  const activeFilterCount = (sortMode !== 'recommended' ? 1 : 0) + activeDiet.size + activeTagFilters.size + otherTags.length + (activeTags.has('in_stock') ? 0 : 1);
  // Sections group by the cafe's own subcategory ("Chaap", "Starters", "Cold Coffee"),
  // which is the granularity a real menu is actually organized at - the 5-value category
  // enum is too coarse to make a useful collapsible section on its own (most cafes would
  // only ever produce two: "Drinks" and "Food"). An item with no subcategory on file falls
  // back to its category label so it still lands somewhere instead of going unlisted.
  // Section order follows first appearance in the menu, i.e. the cafe's own sort_order.
  const sections = (() => {
    const filtered = available.filter(i =>
      activeSubcat === 'all' || (i.subcategory_name || CATEGORY_LABELS[i.category]) === activeSubcat);
    const order: string[] = [];
    const byKey = new Map<string, MenuItemWithRating[]>();
    for (const item of filtered) {
      const key = item.subcategory_name || CATEGORY_LABELS[item.category];
      if (!byKey.has(key)) { byKey.set(key, []); order.push(key); }
      byKey.get(key)!.push(item);
    }
    return order.map(key => ({ key, items: sorted(byKey.get(key)!) }));
  })();
  // The cafe's own storefront photo when it has supplied one, then whatever the menu
  // payload already carried, then the stock fallback.
  const cover = (skin && COVER_ART[skin])
    || (cafe as { cover_url?: string | null }).cover_url
    || cafe.image_url
    || ph('photo-1495474472287-4d71bcdd2085', 900, 560);

  // Real signals only — no fabricated ratings/distance (GrabbitCafe has no such fields).
  // Open or closed is the cafe's toggle in Omega and nothing else: staff close early or
  // stay open late, and the schedule below is what the customer plans around, not a
  // second opinion on whether orders are being taken right now.
  const mapCafe = {
    name: cafe.name,
    address: cafe.address,
    city: cafe.city,
    ...(cafe as { latitude?: number | string | null; longitude?: number | string | null }),
  };
  const myCoords = useSavedCoords();
  const myDistance = distanceLabel(mapCafe, myCoords);
  const outlets = useBrandOutlets(slug, cafeList ?? []);
  const outletLine = outlets.current
    ? [outlets.me ? distanceLabel(outlets.current, outlets.me) : null, outlets.current.outlet_area].filter(Boolean).join(' · ')
    : '';

  const open = acceptingOrders;
  const weekly = (cafe as { hours?: DayHours[] | null }).hours ?? null;
  const today = todayHours(weekly);
  const hours = today
    ? `${fmtTime12(today.opens)} – ${fmtTime12(today.closes)}`
    : cafe.opening_time && cafe.closing_time
      ? `${fmtTime12(cafe.opening_time)} – ${fmtTime12(cafe.closing_time)}`
      : 'Hours vary';

  // What goes with what is already in the cart. Suppressed while the cafe is closed,
  // since nothing here can be added anyway.
  const pairings = open ? pairingsFor(items, cartItems.map(i => i.menu_item_id)) : [];

  // Desktop category rail rows. Same two states as the chips, laid out as a list:
  // the active row is inked and carries the marigold marker on its leading edge.
  const railItem = (active: boolean) => ({
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    width: '100%', textAlign: 'left' as const, cursor: 'pointer',
    border: 'none', borderLeft: `3px solid ${active ? 'var(--gb-primary)' : 'transparent'}`,
    background: active ? 'var(--gb-primary-pale)' : 'transparent',
    color: active ? 'var(--gb-text-strong)' : '#5A4E42',
    fontSize: 14, fontWeight: active ? 800 : 600, padding: '10px 12px',
    borderRadius: '0 var(--gb-r-xs) var(--gb-r-xs) 0',
  });
  const chip = (active: boolean) => ({
    flex: 'none' as const, display: 'inline-flex', alignItems: 'center', gap: 5,
    border: `1px solid ${active ? 'var(--gb-ink)' : 'var(--gb-line-3)'}`,
    background: active ? 'var(--gb-ink)' : '#fff', color: active ? '#fff' : '#5A4E42',
    fontSize: 13, fontWeight: 700, padding: '9px 16px', borderRadius: 999, cursor: 'pointer',
  });

  // Filters-sheet chip: compact rounded rectangle, green tint + border once picked.
  const sheetChip = (active: boolean) => ({
    flex: 'none' as const, display: 'inline-flex', alignItems: 'center', gap: 8,
    border: `1.5px solid ${active ? '#34C38F' : 'var(--gb-line-2)'}`,
    background: active ? '#E4F7EE' : '#fff', color: 'var(--gb-text)',
    fontSize: 15, fontWeight: active ? 600 : 500, padding: '6px 12px', borderRadius: 14, cursor: 'pointer', fontFamily: SHEET_FONT,
  });
  const sheetTitle = { fontSize: 19, fontWeight: 500, color: 'var(--gb-text)', marginBottom: 12 } as const;
  // Counts every picked chip, including the default-on In Stock, so the button
  // reads "Apply (1)" the moment the sheet opens - unlike activeFilterCount, which
  // treats In Stock as the baseline and only counts departures from it.
  const sheetSelectedCount = (sortMode !== 'recommended' ? 1 : 0) + activeDiet.size + activeTags.size;

  function handleAddClick(item: GrabbitMenuItem) {
    const customizable =
      variationsFor(item).length > 0 || groupsFor(item).length > 0 || addonsFor(item).length > 0;
    // A cafe with the cooking request box on gets the sheet on every ADD, even for a plain dish.
    if (!customizable && cafe.cooking_request_enabled !== true) {
      addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: item.image_url, is_veg: item.is_veg, category: item.category }, slug);
      return;
    }
    setCustomizeItem(item);
  }

  function confirmCustomization(item: GrabbitMenuItem, selection: CustomizeSelection) {
    // Card-tap now opens this sheet for every item, closed cafe included (browsing stays
    // open), but the actual cart write still has to go through the same closed-cafe gate
    // every other Add path uses - only close the sheet once the add actually went through.
    guardedAdd(item.id, () => {
      addItem({
        menu_item_id: item.id,
        name: item.name,
        // The chosen variation is what the customer is buying, so it is what the line costs.
        price: selection.variation ? selection.variation.price : item.price,
        quantity: selection.quantity,
        image_url: item.image_url,
        is_veg: item.is_veg,
        category: item.category,
        addons: selection.addons,
        variation: selection.variation ? { id: selection.variation.id, name: selection.variation.name } : undefined,
        options: selection.options,
        notes: selection.notes,
      }, slug);
      setCustomizeItem(null);
    });
  }

  const addStep = (item: GrabbitMenuItem) => {
    const qty = qtyOf(item.id);
    if (qty > 0) {
      return (
        <div style={{ position: 'absolute', bottom: -14, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', background: 'var(--gb-add-bg, #fff)', border: '1.5px solid var(--gb-add-line, var(--gb-primary))', borderRadius: 'var(--gb-add-radius, var(--gb-r-xs))', boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
          <button onClick={() => updateQty(plainLineKey(item.id), qty - 1)} style={{ width: 32, height: 34, color: 'var(--gb-add-fg, var(--gb-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={20} /></button>
          <span style={{ minWidth: 20, textAlign: 'center', fontSize: 15, fontWeight: 800, color: 'var(--gb-add-fg, var(--gb-primary))' }}>{qty}</span>
          <button onClick={() => guardedAdd(item.id, () => updateQty(plainLineKey(item.id), qty + 1))} className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ width: 32, height: 34, color: 'var(--gb-add-fg, var(--gb-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={20} /></button>
        </div>
      );
    }
    return (
      <button
        onClick={() => guardedAdd(item.id, () => handleAddClick(item))}
        className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`}
        style={{ position: 'absolute', bottom: -14, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--gb-add-bg, #fff)', border: '1.5px solid var(--gb-add-line, #E7DCCC)', borderRadius: 'var(--gb-add-radius, var(--gb-r-xs))', boxShadow: 'var(--gb-elev-1)', padding: '8px 18px', color: 'var(--gb-add-fg, var(--gb-primary))', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}
      >
        Add<MS name="add" size={16} />
      </button>
    );
  };

  // Grid-card variant: sits in-flow in the price row, which itself is pinned to
  // the bottom of the (flex column) card via marginTop: auto on that row - not
  // absolutely positioned, so it lines up the same way regardless of how much
  // name/description text is above it.
  const gridAddStep = (item: GrabbitMenuItem) => {
    // Only reachable with In Stock off (see `available`'s in_stock gate) - this is a
    // customer choosing to browse what's sold out, not a state that needs to sell.
    if (!item.is_available) {
      return <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--gb-muted-2)', flex: 'none' }}>Sold out</span>;
    }
    const qty = qtyOf(item.id);
    if (qty > 0) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', background: 'var(--gb-add-bg, #fff)', border: '1.5px solid var(--gb-add-line, var(--gb-primary))', borderRadius: 'var(--gb-add-radius, var(--gb-r-xs))', boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
          <button onClick={() => updateQty(plainLineKey(item.id), qty - 1)} style={{ width: 26, height: 28, color: 'var(--gb-add-fg, var(--gb-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={16} /></button>
          <span style={{ minWidth: 16, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--gb-add-fg, var(--gb-primary))' }}>{qty}</span>
          <button onClick={() => guardedAdd(item.id, () => updateQty(plainLineKey(item.id), qty + 1))} className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ width: 26, height: 28, color: 'var(--gb-add-fg, var(--gb-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={16} /></button>
        </div>
      );
    }
    return (
      <button
        onClick={() => guardedAdd(item.id, () => handleAddClick(item))}
        className={`gb-press gb-add-btn ${shakeId === item.id ? 'gb-shake' : ''}`}
        style={{ background: 'var(--gb-add-bg, #fff)', border: '1.5px solid var(--gb-add-line, var(--gb-primary))', borderRadius: 'var(--gb-add-radius, var(--gb-r-xs))', padding: '6px 16px', color: 'var(--gb-add-fg, var(--gb-primary))', fontSize: 13, fontWeight: 800, cursor: 'pointer', boxShadow: 'var(--gb-elev-1)', flex: 'none' }}
      >
        Add
      </button>
    );
  };

  // A guest sent to their table's link sees nothing (not the plain menu) for the moment the page takes to switch.
  if (bouncing && !table) return <div className="gb-app" style={{ minHeight: '100dvh', background: 'var(--gb-surface)' }} />;

  // Browse-only cafe: Ramyun House (ramyun.letsgrabbit.com) has its own landing and photo menu, which
  // handle their own back-button steps; other browse-only cafes open DineInLanding + TablePage.
  if (isBrowseOnly(slug)) {
    const c = cafe as typeof cafe & { cover_url?: string | null };
    if (slug === 'the-ramyun-house') {
      // Its studio dress (browseOnly.ts), as The Hims Cafe's: the landing opens on its name, the cover heads its menu.
      const studio = browseCafe(slug)?.studio;
      return (
        <RamyunExperience
          slug={slug}
          cafeName={cafe.name}
          logoUrl={cafe.logo_url}
          coverUrl={studio ? null : c.cover_url}
          menuCoverUrl={c.cover_url}
          look={studio ? 'studio' : undefined}
          palette={studio?.palette}
          flair={studio?.flair}
          showcase={studio && { title: 'Food & vibe', vibes: studio.vibes }}
          topPicks={studio && []}
          footerInfo={studio && { ...studio.footer, address: cafe.address }}
          bio={cafe.bio}
          instagramHandle={cafe.instagram_handle}
          address={cafe.address}
          hours={(c as { hours?: CafeHours[] }).hours}
          wifi={browse?.wifi}
          reviewUrl={browse?.reviewUrl}
          items={items}
        />
      );
    }
    return browseMenu ? (
      <TablePage slug={slug} cafe={cafe} items={items} offers={[]} isLoggedIn={isLoggedIn} stamp={null} table={table} tableCode={tableCode} cartCount={0}
        qtyOf={() => 0} onAdd={() => {}} onQty={() => {}} onOpen={() => {}} browseOnly onBack={() => window.history.back()} />
    ) : (
      <DineInLanding slug={slug} cafeName={cafe.name} logoUrl={cafe.logo_url} coverUrl={c.cover_url} bio={cafe.bio} brandColor={cafe.brand_color}
        instagramHandle={cafe.instagram_handle} table={table} tableCode={tableCode} stamp={null} skipSplash={landed}
        reviewUrl={browse?.reviewUrl} wifi={browse?.wifi} items={items} hours={(c as { hours?: CafeHours[] }).hours} address={cafe.address} lat={(c as { latitude?: number | null }).latitude} lng={(c as { longitude?: number | null }).longitude}
        onMenu={() => { setLanded(true); window.history.pushState({ browseMenu: 1 }, ''); window.scrollTo(0, 0); setBrowseMenu(true); }} />
    );
  }

  // Shared cart adapter for DistrictMenu-powered cafes (LandingExperience & DistrictExperience).
  const landing = landingCafe(slug);
  const district = districtCafe(slug);
  if (landing || district) {
    const plainAdd = (item: GrabbitMenuItem) =>
      guardedAdd(item.id, () =>
        addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: item.image_url, is_veg: item.is_veg, category: item.category }, slug),
      );
    const districtCart = {
      count: cartCount,
      href: cafePath('/cart'),
      qtyOf,
      // Going up is gated like any add; going down (or out) never is.
      onQty: (id: number, q: number) => (q > qtyOf(id) ? guardedAdd(id, () => updateQty(plainLineKey(id), q)) : updateQty(plainLineKey(id), q)),
      onAdd: plainAdd,
      onAddWith: (item: GrabbitMenuItem, selection: CustomizeSelection) => {
        if (!open) {
          guardedAdd(item.id, () => {});
          return false;
        }
        addItem({
          menu_item_id: item.id,
          name: item.name,
          price: selection.variation ? selection.variation.price : item.price,
          quantity: selection.quantity,
          image_url: item.image_url,
          is_veg: item.is_veg,
          category: item.category,
          addons: selection.addons,
          variation: selection.variation ? { id: selection.variation.id, name: selection.variation.name } : undefined,
          options: selection.options,
          notes: selection.notes,
        }, slug);
        return true;
      },
      allOf: (id: number) => cartItems.reduce((n, i) => (i.menu_item_id === id ? n + i.quantity : n), 0),
      takeOne: (id: number) => {
        const line = cartItems.filter((i) => i.menu_item_id === id).at(-1);
        if (!line) return '';
        updateQty(cartLineKey(line), line.quantity - 1);
        return [line.variation, ...(line.options ?? []), ...(line.addons ?? [])].flatMap((c) => c?.name ?? []).join(', ');
      },
      variationsFor,
      groupsFor,
      addonsFor,
    };
    return (
      <>
        {closedToast && (
          <div role="status" className="gb-glass-ink" style={{ position: 'fixed', top: 'calc(16px + env(safe-area-inset-top))', left: 16, right: 16, maxWidth: 448, margin: '0 auto', zIndex: 95, borderRadius: 'var(--gb-r-sm)', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, boxShadow: 'var(--gb-shadow-bar)' }}>
            <MS name="storefront" size={18} color="#fff" />
            This cafe is closed now, please try again later
          </div>
        )}
        {landing ? (
          <LandingExperience
            slug={slug}
            cafe={cafe}
            items={items}
            offers={offers}
            isLoggedIn={isLoggedIn}
            table={table}
            tableCode={tableCode}
            config={landing}
            cart={districtCart}
            customerName={customerName ?? null}
            topItems={liveTopItems}
          />
        ) : (
          <DistrictExperience
            slug={slug}
            cafe={cafe}
            items={items}
            offers={offers}
            isLoggedIn={isLoggedIn}
            table={table}
            tableCode={tableCode}
            config={district!}
            cart={districtCart}
          />
        )}
      </>
    );
  }

  if (table) {
    return (
      <>
        {closedToast && (
          <div className="gb-glass-ink" style={{ position: 'fixed', top: 'calc(16px + env(safe-area-inset-top))', left: 16, right: 16, maxWidth: 448, margin: '0 auto', zIndex: 70, borderRadius: 'var(--gb-r-sm)', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, boxShadow: 'var(--gb-shadow-bar)' }}>
            <MS name="storefront" size={18} color="#fff" />
            This cafe is closed now, please try again later
          </div>
        )}
        <TablePage
          slug={slug}
          cafe={cafe}
          items={items}
          offers={offers}
          isLoggedIn={isLoggedIn}
          stamp={stamp}
          table={table}
          tableCode={tableCode}
          cartCount={cartCount}
          qtyOf={qtyOf}
          onAdd={(item) => guardedAdd(item.id, () => handleAddClick(item))}
          // Stepper taps: going up is gated like any add; going down (or removing) never is.
          onQty={(id, q) => (q > qtyOf(id) ? guardedAdd(id, () => updateQty(plainLineKey(id), q)) : updateQty(plainLineKey(id), q))}
          onOpen={(item) => setCustomizeItem(item)}
        />
        {customizeItem && (
          <CustomizeSheet
            key={customizeItem.id}
            item={customizeItem}
            variations={variationsFor(customizeItem)}
            groups={groupsFor(customizeItem)}
            addons={addonsFor(customizeItem)}
            items={items}
            cafeOpen={open}
            cafeSlug={skin}
            cookingRequest={cafe.cooking_request_enabled === true}
            onClose={() => { setSheetSwapped(false); setCustomizeItem(null); }}
            onAdd={selection => { setSheetSwapped(false); confirmCustomization(customizeItem, selection); }}
            swapped={sheetSwapped}
            onPick={it => { setSheetSwapped(true); setCustomizeItem(it); }}
          />
        )}
      </>
    );
  }

  // Room the floating cart bar and pairing strip need under the last row.
  const pageBottomPad = cartCount > 0 ? (pairings.length > 0 ? 190 : 142) : 96;

  return (
    <div className="gb-menu-root gb-wide" style={{ minHeight: '100dvh', background: 'var(--gb-surface)', paddingBottom: pageBottomPad }}>
      {closedToast && (
        <div className="gb-glass-ink" style={{ position: 'fixed', top: 'calc(16px + env(safe-area-inset-top))', left: 16, right: 16, maxWidth: 448, margin: '0 auto', zIndex: 60, borderRadius: 'var(--gb-r-sm)', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, boxShadow: 'var(--gb-shadow-bar)', animation: 'fade-in .2s ease' }}>
          <MS name="storefront" size={18} color="#fff" />
          This cafe is closed now, please try again later
        </div>
      )}
      {/* Everything the page owns sits in one measured column on a laptop; on a phone
          this div is inert. */}
      <div className="gb-wide-body">
      {/* CSS filter greys a subtree, not individual children, so ordering is split into two
          filtered blocks around the login nudge below — that stays full colour even when
          closed, since logging in to see past orders/profile doesn't need the cafe to be open. */}
      <div style={{ filter: open ? 'none' : 'grayscale(1)' }}>
      {/* cover */}
      <div className="gb-cover" style={{ position: 'relative', height: 250 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Image src={cover} alt={cafe.name} fill priority sizes="100vw" style={{ objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'var(--gb-cover-overlay, linear-gradient(180deg,rgba(20,12,6,.5) 0%,rgba(20,12,6,0) 34%,rgba(20,12,6,.35) 74%,rgba(20,12,6,.7) 100%))' }} />
        {/* A second back button lives in the sticky filter row below (see its comment) -
            this one only covers the hero itself, since a fixed copy here used to float
            over whatever scrolled underneath it, at one point overlapping the filter
            row closely enough to read as one confused control. */}
        {ownAddress && !table ? (
          <Link href={isLoggedIn ? cafePath('/profile') : `/login?next=${encodeURIComponent(cafePath('/profile'))}`} aria-label="My profile" className="gb-glass gb-press" style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', right: 18, width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <MS name="person" size={22} color="var(--gb-ink)" />
          </Link>
        ) : (
          <button onClick={() => (table ? window.history.back() : router.push('/home'))} aria-label={table ? 'Table options' : 'Back'} className="gb-glass gb-press" style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', left: 18, width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <MS name="arrow_back" size={22} color="var(--gb-ink)" />
          </button>
        )}
        <div style={{ position: 'absolute', bottom: 18, left: 20, right: 20, color: '#fff' }}>
          <div className="gb-serif" style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.05 }}>{outlets.enabled && outlets.current?.brand_name ? outlets.current.brand_name : cafe.name}</div>
          {outlets.enabled && (
            <button
              type="button"
              onClick={outlets.openSheet}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.4)', borderRadius: 999, color: '#fff', cursor: 'pointer', padding: '5px 10px 5px 14px', marginTop: 8, fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}
            >
              {outletLine || 'Change outlet'}
              <MS name="expand_more" size={22} color="#fff" />
            </button>
          )}
          <div style={{ fontSize: 13.5, fontWeight: 500, color: 'rgba(255,255,255,.85)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
            {table ? (
              <>
                <span style={{ background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.4)', borderRadius: 999, padding: '3px 10px', fontWeight: 800, color: '#fff' }}>Dine in · Table {table}</span>
                <a href={cafePath(`/table`)} style={{ color: '#fff', textDecoration: 'underline', fontWeight: 700 }}>Wrong table?</a>
              </>
            ) : tableLinkInvalid
              ? 'This table link did not work. Scan the tag on your table again.'
              : 'Order ahead · Skip the queue'}
          </div>
          {cafe.bio && (
            <div style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,.9)', marginTop: 6, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{cafe.bio}</div>
          )}
          {outlets.sheet}
          {cafe.review_count != null && cafe.review_count > 0 && (
            <button
              onClick={() => setReviewsOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: 6 }}
            >
              <MS name="star" size={13} fill color="#E0A62E" />
              <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{Number(cafe.avg_rating).toFixed(1)}</span>
            </button>
          )}
        </div>
      </div>

      {/* info strip — real signals only */}
      <div style={{ background: '#fff', margin: '-14px 16px 0', position: 'relative', borderRadius: 'var(--gb-r-md)', border: '1px solid var(--gb-line-2)', boxShadow: 'var(--gb-elev-2)', display: 'flex', padding: '14px 6px' }}>
        <div style={{ flex: 1, textAlign: 'center', borderRight: '1px solid var(--gb-line-2)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 14.5, fontWeight: 800, color: open ? 'var(--gb-green)' : 'var(--gb-muted-2)' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: open ? 'var(--gb-green)' : 'var(--gb-muted-2)', flex: 'none' }} />{openStatusLabel(open, reopensAt)}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 2 }}>{today ? `Today ${hours}` : hours}</div>
        </div>
        <div style={{ flex: 1, textAlign: 'center', ...(cafe.city ? { borderRight: '1px solid var(--gb-line-2)' } : {}) }}>
          <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--gb-ink)' }}>Order ahead</div>
          <div style={{ fontSize: 10.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 2 }}>skip the queue</div>
        </div>
        {/* The third cell used to be the city as a dead label. A customer looking at a
            cafe they have never been to is asking where it is, so it hands off to
            Google Maps, which already knows where they are standing. */}
        <a
          href={directionsUrl(mapCafe)}
          target="_blank"
          rel="noopener noreferrer"
          className="gb-press"
          style={{ flex: 1, textAlign: 'center', display: 'block' }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 14.5, fontWeight: 800, color: 'var(--gb-primary)' }}>
            <MS name="directions" size={17} color="var(--gb-primary)" />Directions
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 2 }}>
            {myDistance ?? cafe.city ?? 'open in maps'}
          </div>
        </a>
      </div>
      {/* offers, right under the info strip like the rest of the cafe's headline facts */}
      <OfferStrip offers={offers} />
      <BookingButtons slug={slug} />

      </div>

      {/* login nudge (guest) — full colour even when closed: logging in to see past
          orders/profile doesn't need the cafe to be open. */}
      {!isLoggedIn && (
        <div style={{ padding: '16px 16px 0' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', background: 'var(--gb-primary-soft)', border: '1px solid #EAD6C4', borderRadius: 'var(--gb-r-md)', padding: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 'var(--gb-r-sm)', background: '#fff', display: 'grid', placeItems: 'center', color: 'var(--gb-primary)', flex: 'none' }}>
              <MS name="schedule" size={24} color="var(--gb-primary)" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-primary)' }}>Skip the queue</div>
              <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', marginTop: 1 }}>Order now, pick a 15-min slot, walk past the line.</div>
            </div>
            <Link href={`/login?next=${encodeURIComponent(cafePath())}`} style={{ color: 'var(--gb-primary)', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}>Log in →</Link>
          </div>
        </div>
      )}

      {stamp && !q && (
        <div style={{ padding: '16px 16px 0' }}>
          <StampStrip stamp={stamp} href={`/coins/${slug}`} />
          <WalletButtons slug={slug} />
        </div>
      )}

      {/* search + filter chips, one sticky group at the top of the content so the
          search bar is the first thing under the offers, and it doesn't scroll away
          on its own - it used to sit below the favourites and disappear first,
          leaving no way to search once you'd scrolled a little. */}
      <div ref={headerSentinelRef} aria-hidden />
      <div ref={headerRef} style={{ position: 'sticky', top: 0, zIndex: 20, background: 'var(--gb-surface)', transform: headerHidden && !searchOpen ? 'translateY(-110%)' : 'translateY(0)', opacity: headerHidden && !searchOpen ? 0 : 1, transition: 'transform .75s cubic-bezier(.22,1,.36,1), opacity .5s ease', willChange: 'transform' }}>
      {/* menu search: collapsed to an icon until tapped (or a query is already active) */}
      <div style={{ padding: '18px 16px 0' }}>
        {searchOpen ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #ECE2D4', borderRadius: 'var(--gb-r-sm)', padding: '12px 14px', boxShadow: 'var(--gb-elev-1)' }}>
            <MS name="search" size={20} color="#B0A08C" />
            {/* eslint-disable-next-line jsx-a11y/no-autofocus -- opened by the user's own tap, not on page load */}
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this menu, flat white, croissant…" style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 16, color: 'var(--gb-text)', background: 'transparent', fontFamily: 'var(--gb-sans)', fontWeight: 500 }} />
            <button type="button" onClick={() => { setQuery(''); setSearchOpen(false); }} aria-label="Close search" style={{ display: 'flex', border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><MS name="close" size={20} color="#B0A08C" /></button>
            {!query && <VoiceSearch onResult={setQuery} />}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              {(!ownAddress || table) && (
                <button onClick={() => (table ? window.history.back() : router.push('/home'))} aria-label={table ? 'Table options' : 'Back'} style={{ flex: 'none', width: 38, height: 38, borderRadius: '50%', border: '1px solid var(--gb-line-2)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <MS name="arrow_back" size={19} color="var(--gb-ink)" />
                </button>
              )}
              <button type="button" onClick={() => setShowCategoriesSheet(true)} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--gb-text)' }}>Explore items</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 14, fontWeight: 700, color: 'var(--gb-primary)', marginTop: 2 }}>
                  {activeSubcat === 'all' ? 'All Categories' : activeSubcat}
                  <MS name="expand_more" size={18} color="var(--gb-primary)" />
                </div>
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
              <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search this menu" style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--gb-line-2)', background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: 'var(--gb-elev-1)' }}>
                <MS name="search" size={20} color="var(--gb-primary)" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Categories sheet: a grid of every category (thumbnail from the first available
          item in it, same source as the circle rail), same "tap to browse the whole
          catalogue" affordance as tapping any one circle in that rail - just all of them
          at once, for a menu with more categories than fit in the rail's visible width. */}
      {showCategoriesSheet && createPortal(
        // Centered dialog, not the usual bottom sheet (gb-sheet-in/gb-scrim-in's own
        // slide-up-from-bottom is for the Filters/subcategory sheets) - the reference
        // floats this one mid-screen with margin and rounded corners on every side.
        // Portaled to body: this block lives inside the sticky header (transform) and the
        // closed-cafe grayscale wrapper (filter), and either makes position:fixed pin to
        // that box instead of the viewport, so the dialog hid/clipped with the header.
        // The portal lands outside .gb-app, so the palette class and skin are set here.
        <div className="gb-app" data-cafe={skin} style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(20,12,8,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={() => setShowCategoriesSheet(false)}>
          <div className="gb-glass-sheet" style={{ borderRadius: 24, width: '100%', maxWidth: 420, maxHeight: 'min(80dvh, calc(100dvh - 48px))', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 20px 16px' }}>
              <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--gb-text)' }}>Categories</span>
              <button onClick={() => setShowCategoriesSheet(false)} aria-label="Close" style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'var(--gb-line-2)', display: 'grid', placeItems: 'center', cursor: 'pointer', flex: 'none' }}>
                <MS name="close" size={18} color="var(--gb-muted-2)" />
              </button>
            </div>
            {/* alignItems: 'start' - without it, Grid stretches every card to its row's
                height (auto-sizing that under-measures an aspect-ratio child), and the
                card's own overflow:hidden then quietly clips the label to a sliver. This
                lets each card size to its own natural content instead of a shared row. */}
            {/* flex: 1, minHeight: 0 - without both, a flex child won't shrink below its
                own content size, so overflowY: auto here never actually engages and a
                long category list just spills out past the dialog's rounded corners
                instead of scrolling inside them. */}
            {/* Flex-wrap, not CSS Grid - Grid's `auto` row-track sizing here consistently
                mismeasured these cards (confirmed via computed styles: it sized every row
                to ~67px against cards that actually render at ~147px, regardless of
                aspect-ratio vs the padding-bottom technique below - same bug, not that
                one specific cause), so row 2 started before row 1 had finished, painting
                over row 1's label. Flexbox wrapping doesn't compute a shared row track up
                front; each wrapped line is positioned after the actual rendered height of
                the items already in it, which is the reliable behaviour this needs. */}
            <div
              ref={categoriesGridRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                setCategoriesScrollable(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
              }}
              style={{ overflowY: 'auto', overscrollBehavior: 'contain', padding: '0 20px calc(20px + env(safe-area-inset-bottom))', display: 'flex', flexWrap: 'wrap', gap: 14, alignContent: 'flex-start', flex: 1, minHeight: 0 }}
            >
              {allSubcats.map(name => {
                const thumbItem = subcatThumb(name);
                return (
                  <button key={name} onClick={() => { setActiveSubcat(name); setShowCategoriesSheet(false); }} style={{ width: 'calc((100% - 28px) / 3)', display: 'flex', flexDirection: 'column', border: activeSubcat === name ? '2px solid var(--gb-primary)' : 'none', borderRadius: 'var(--gb-r-md)', background: '#fff', boxShadow: 'var(--gb-elev-1)', overflow: 'hidden', cursor: 'pointer' }}>
                    {/* Edge-to-edge, not inset in a padded box - a thumbnail this small
                        reads as an icon either way, and the reference card treats the
                        photo as the card's own face rather than content sitting inside one. */}
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 5', background: '#F3EEE6', flex: 'none' }}>
                      {thumbItem && <Image src={menuImageSrc(thumbItem.image_url, skin)} alt={name} fill sizes="120px" style={{ objectFit: imageFit(thumbItem.image_url, skin) }} />}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-text)', textAlign: 'center', lineHeight: 1.25, padding: '8px 6px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', flex: 'none' }}>{name}</span>
                  </button>
                );
              })}
            </div>
            {categoriesScrollable && (
              <div className="gb-scroll-hint" style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none', width: 36, height: 36, borderRadius: '50%', background: 'var(--gb-ink)', display: 'grid', placeItems: 'center', boxShadow: 'var(--gb-elev-2)' }}>
                <MS name="expand_more" size={24} color="#fff" />
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Subcategory rail: a circular thumbnail (first available item's photo in it)
          plus label, horizontally scrollable - at the same granularity as `allSubcats`
          and the Categories sheet, not the coarse category enum, so a real menu's
          actual sections (Cold Coffee, Mojitos, Snacks, ...) are what's browsable here. */}
      {allSubcats.length > 0 && (
        <div className="gb-scroll gb-subcat-row" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '14px 16px 2px' }}>
          <button onClick={() => setActiveSubcat('all')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 'none', width: 80, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', background: activeSubcat === 'all' ? 'var(--gb-primary-soft)' : '#F3EEE6', border: activeSubcat === 'all' ? '2px solid var(--gb-primary)' : '1px solid var(--gb-line-2)' }}>
              <MS name="apps" size={22} color={activeSubcat === 'all' ? 'var(--gb-primary)' : 'var(--gb-muted-2)'} />
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: activeSubcat === 'all' ? 'var(--gb-primary)' : 'var(--gb-text)', textAlign: 'center', lineHeight: 1.2, overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>All</span>
          </button>
          {allSubcats.map(name => {
            // Any item in it, not just one with its own photo - menuImageSrc already
            // falls back to the shared placeholder, same as every item card does, so
            // the circle is never just an empty ring while the subcategory has items.
            const thumbItem = subcatThumb(name);
            return (
              <button key={name} onClick={() => setActiveSubcat(name)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 'none', width: 80, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                <div style={{ position: 'relative', width: 56, height: 56, borderRadius: '50%', overflow: 'hidden', background: '#F3EEE6', border: activeSubcat === name ? '2px solid var(--gb-primary)' : '1px solid var(--gb-line-2)' }}>
                  {thumbItem && <Image src={menuImageSrc(thumbItem.image_url, skin)} alt={name} fill sizes="56px" style={{ objectFit: 'cover' }} />}
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: activeSubcat === name ? 'var(--gb-primary)' : 'var(--gb-text)', textAlign: 'center', lineHeight: 1.2, overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* filter chips, in the same sticky group as the search bar above.
          Subcategories share the same row as categories (Zomato-style), with a "+More"
          chip opening a sheet once there are more than fit on one line. The back
          button moved up next to "Explore items" (same row as the title, matching the
          reference) - this row no longer needs one of its own. */}
      <div style={{ boxShadow: '0 6px 10px -8px rgba(15,23,42,.35)', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px' }}>
        {/* Layout picker: grid / list / large list, see viewMode above. Outside the
            horizontally-scrolling chip strip on purpose - that strip clips overflow to
            scroll, and an absolutely-positioned dropdown inside it gets clipped away
            with it instead of floating above the page. A backdrop closes it on any
            outside tap rather than tracking a ref + document listener for three buttons. */}
        <div style={{ position: 'relative', flex: 'none' }}>
          <button style={chip(false)} onClick={() => setShowViewPicker(v => !v)} aria-label="Change menu layout">
            <MS name={viewMode === 'grid' ? 'grid_view' : viewMode === 'list' ? 'view_agenda' : 'view_stream'} size={17} color="var(--gb-primary)" />
          </button>
          {showViewPicker && (
            <>
              <div onClick={() => setShowViewPicker(false)} style={{ position: 'fixed', inset: 0, zIndex: 29 }} />
              <div style={{ position: 'absolute', top: '115%', left: 0, zIndex: 30, background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', boxShadow: 'var(--gb-elev-2)', padding: 6, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 152 }}>
                {([['grid', 'grid_view', 'Grid'], ['list', 'view_agenda', 'List'], ['list-lg', 'view_stream', 'Large list']] as const).map(([m, icon, label]) => (
                  <button key={m} onClick={() => { changeViewMode(m); setShowViewPicker(false); }} style={{ display: 'flex', alignItems: 'center', gap: 9, border: 'none', borderRadius: 8, padding: '9px 10px', cursor: 'pointer', fontSize: 13, fontWeight: 600, background: viewMode === m ? 'var(--gb-primary-soft)' : 'transparent', color: viewMode === m ? 'var(--gb-primary)' : 'var(--gb-text)' }}>
                    <MS name={icon} size={18} color={viewMode === m ? 'var(--gb-primary)' : 'var(--gb-muted-2)'} />
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="gb-scroll" style={{ display: 'flex', alignItems: 'center', gap: 9, overflowX: 'auto', flex: 1, minWidth: 0 }}>
        <button style={chip(activeFilterCount > 0)} onClick={() => setShowSortSheet(true)} aria-label="Sort and filter menu">
          <MS name="tune" size={17} color={activeFilterCount > 0 ? '#fff' : 'var(--gb-primary)'} />Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
        {/* Direct toggle chips, always here - not conditional on anything being active,
            and not the menu's own subcategories (Iced Tea, Hot Brews, ...). This row
            answers "what am I filtering by", the same set the Filters sheet has, just
            one tap away instead of two. Subcategory browsing still lives in the desktop
            rail (gb-cat-rail) and inside the Filters sheet's own "Filter by" picker. */}
        <div className="gb-cat-chips">
          <span style={{ width: 1, height: 22, background: 'var(--gb-line-3)', flex: 'none' }} />
          <button style={chip(activeTags.has('in_stock'))} onClick={() => setActiveTags(prev => { const n = new Set(prev); n.has('in_stock') ? n.delete('in_stock') : n.add('in_stock'); return n; })}>
            In Stock
          </button>
          <button style={chip(activeDiet.has('veg'))} onClick={() => setActiveDiet(prev => { const n = new Set(prev); n.has('veg') ? n.delete('veg') : n.add('veg'); return n; })}>
            <span style={{ width: 12, height: 12, border: `1.5px solid ${activeDiet.has('veg') ? '#fff' : '#3E8E4E'}`, borderRadius: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: activeDiet.has('veg') ? '#fff' : '#3E8E4E' }} />
            </span>
            Veg
          </button>
          <button style={chip(activeDiet.has('non_veg'))} onClick={() => setActiveDiet(prev => { const n = new Set(prev); n.has('non_veg') ? n.delete('non_veg') : n.add('non_veg'); return n; })}>
            <span style={{ width: 12, height: 12, border: `1.5px solid ${activeDiet.has('non_veg') ? '#fff' : '#B23B1E'}`, borderRadius: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <span style={{ width: 0, height: 0, borderLeft: '3.5px solid transparent', borderRight: '3.5px solid transparent', borderBottom: `5px solid ${activeDiet.has('non_veg') ? '#fff' : '#B23B1E'}` }} />
            </span>
            Non-Veg
          </button>
          {MENU_TAG_FILTERS.map(f => (
            <button key={f.id} style={chip(activeTagFilters.has(f.id))} onClick={() => toggleTagFilter(f.id)} aria-pressed={activeTagFilters.has(f.id)}>
              {f.label}
            </button>
          ))}
          {([['bestseller', 'local_fire_department', 'Bestseller'], ['highly_reordered', 'autorenew', 'Highly Ordered'], ['on_offer', 'local_offer', 'On Offer']] as const).map(([id, icon, label]) => (
            <button key={id} style={chip(activeTags.has(id))} onClick={() => setActiveTags(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}>
              <MS name={icon} size={14} color={activeTags.has(id) ? '#fff' : 'var(--gb-primary)'} />
              {label}
            </button>
          ))}
          {sortMode !== 'recommended' && (
            <button style={chip(true)} onClick={() => setSortMode('recommended')}>
              {SORT_MODES.find(m => m.id === sortMode)!.label}<MS name="close" size={15} />
            </button>
          )}
        </div>
        </div>
      </div>
      </div>

      <div style={{ filter: open ? 'none' : 'grayscale(1)' }}>
      {/* greeting + your usuals (returning users) - none of this is a search result, so
          it has no business sitting above (or burying) whatever the customer actually
          searched for. Hidden for the duration of an active query. */}
      {!q && isLoggedIn && customerName && (
        <div style={{ padding: '18px 16px 0' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--gb-primary)' }}>Welcome back</div>
          <div className="gb-serif" style={{ fontSize: 20, fontWeight: 500, marginTop: 2 }}>Hey {customerName}, the usual?</div>
        </div>
      )}
      {!q && isLoggedIn && liveTopItems.length > 0 && (
        <div style={{ padding: '14px 0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 16px', marginBottom: 10 }}>
            <span className="gb-serif" style={{ fontSize: 16, fontWeight: 500 }}>Your usuals</span>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--gb-primary)' }}>Tap to re-add</span>
          </div>
          <div className="gb-scroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '0 16px 4px' }}>
            {liveTopItems.map(item => (
              <div key={item.menu_item_id} style={{ flex: 'none', width: 132, background: 'var(--gb-card)', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-2)' }}>
                <div style={{ position: 'relative', height: 96 }}>
                  <Image src={menuImageSrc(item.image_url, skin)} alt={item.menu_item_name} fill sizes="132px" style={{ objectFit: imageFit(item.image_url, skin) }} />
                  {qtyOf(item.menu_item_id) > 0 ? (
                    <div style={{ position: 'absolute', right: 8, bottom: 8, display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid var(--gb-primary)', borderRadius: 999, boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
                      <button onClick={() => updateQty(plainLineKey(item.menu_item_id), qtyOf(item.menu_item_id) - 1)} aria-label="Remove one" style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={16} /></button>
                      <span style={{ minWidth: 14, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--gb-primary)' }}>{qtyOf(item.menu_item_id)}</span>
                      <button onClick={() => guardedAdd(item.menu_item_id, () => updateQty(plainLineKey(item.menu_item_id), qtyOf(item.menu_item_id) + 1))} aria-label="Add one" className={`gb-press ${shakeId === item.menu_item_id ? 'gb-shake' : ''}`} style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={16} /></button>
                    </div>
                  ) : (
                    <button onClick={() => guardedAdd(item.menu_item_id, () => addTop(item))} aria-label="Add" className={`gb-press ${shakeId === item.menu_item_id ? 'gb-shake' : ''}`} style={{ position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: '50%', border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: '0 3px 10px rgba(255,177,0,.45)' }}>
                      <MS name="add" size={17} />
                    </button>
                  )}
                </div>
                <div style={{ padding: '8px 10px 10px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.menu_item_name}</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)', marginTop: 4 }}>{inr(itemById.get(item.menu_item_id)!.price)}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--gb-muted-2)', marginTop: 2 }}>Ordered {item.total_ordered}×</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {!q && isLoggedIn && favoriteItems.length > 0 && (
        <div ref={favSectionRef} style={{ padding: '14px 0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 16px', marginBottom: 10 }}>
            <span className="gb-serif" style={{ fontSize: 16, fontWeight: 500 }}>Your favourites</span>
          </div>
          <div className="gb-scroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '0 16px 4px' }}>
            {favoriteItems.map(item => (
              <div key={item.id} style={{ flex: 'none', width: 132, background: 'var(--gb-card)', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-2)' }}>
                <div style={{ position: 'relative', height: 96 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <Image src={menuImageSrc(item.image_url, skin)} alt={item.name} fill sizes="132px" style={{ objectFit: imageFit(item.image_url, skin) }} />
                  <button onClick={() => toggleFavorite(item.id)} aria-label="Remove favourite" style={{ position: 'absolute', left: 6, top: 6, width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: 'var(--gb-elev-1)' }}>
                    <MS name="favorite" size={15} fill color="#C0392B" />
                  </button>
                  {qtyOf(item.id) > 0 ? (
                    <div style={{ position: 'absolute', right: 8, bottom: 8, display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid var(--gb-primary)', borderRadius: 999, boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
                      <button onClick={() => updateQty(plainLineKey(item.id), qtyOf(item.id) - 1)} aria-label="Remove one" style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={16} /></button>
                      <span style={{ minWidth: 14, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--gb-primary)' }}>{qtyOf(item.id)}</span>
                      <button onClick={() => guardedAdd(item.id, () => updateQty(plainLineKey(item.id), qtyOf(item.id) + 1))} aria-label="Add one" className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={16} /></button>
                    </div>
                  ) : (
                    <button onClick={() => guardedAdd(item.id, () => handleAddClick(item))} aria-label="Add" className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: '50%', border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: '0 3px 10px rgba(255,177,0,.45)' }}>

                      <MS name="add" size={17} />
                    </button>
                  )}
                </div>
                <div style={{ padding: '8px 10px 10px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)', marginTop: 4 }}>{inr(item.price)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Menu proper. One column on a phone; on a laptop the categories move into a
          rail and the cart out of the pill, so the middle is only ever the food. */}
      <div className="gb-menu-cols">

      <aside className="gb-cat-rail">
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--gb-muted-2)', padding: '0 12px 10px' }}>Menu</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button style={railItem(activeSubcat === 'all')} onClick={() => setActiveSubcat('all')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
              <span style={{ width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--gb-primary-soft)', flex: 'none' }}><MS name="apps" size={20} color="var(--gb-primary)" /></span>
              All items
            </span><span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted-2)' }}>{available.length}</span>
          </button>
          {allSubcats.map(name => (
            <button key={name} style={railItem(activeSubcat === name)} onClick={() => setActiveSubcat(name)}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                <span style={{ position: 'relative', width: 40, height: 40, borderRadius: 10, overflow: 'hidden', background: '#F3EEE6', flex: 'none' }}>
                  {(() => { const t = subcatThumb(name); return t ? <Image src={menuImageSrc(t.image_url, skin)} alt="" fill sizes="40px" style={{ objectFit: 'cover' }} /> : null; })()}
                </span>
                <span>{name}</span>
              </span>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted-2)' }}>{available.filter(i => (i.subcategory_name || CATEGORY_LABELS[i.category]) === name).length}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div>
      {/* menu */}
      <div style={{ padding: '6px 16px 0' }}>
        {sections.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--gb-muted)', fontSize: 14, padding: '48px 0', fontWeight: 500 }}>No items match your search</p>
        )}
        {sections.map(({ key, items: catItems }) => {
          const collapsed = collapsedSections.has(key);
          return (
            <div key={key}>
              {/* Bigger and its own row now, not a small label that blended into the
                  page - and tappable to collapse (Zomato-style), for a menu long enough
                  that scrolling past sections you don't want is its own kind of work. */}
              <button
                onClick={() => setCollapsedSections(prev => {
                  const next = new Set(prev);
                  next.has(key) ? next.delete(key) : next.add(key);
                  return next;
                })}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', margin: '22px 0 4px', padding: '0 4px 10px', border: 'none', borderBottom: '1px solid var(--gb-line-2)', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <span className="gb-serif" style={{ fontSize: 21, fontWeight: 700, color: 'var(--gb-text)' }}>{key}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 12.5, fontWeight: 700, color: 'var(--gb-muted)' }}>
                  {catItems.length}
                  <MS name={collapsed ? 'expand_more' : 'expand_less'} size={22} color="var(--gb-muted-2)" />
                </span>
              </button>
              {!collapsed && (
              <div className={viewMode === 'grid' ? 'gb-menu-grid' : undefined} style={viewMode !== 'grid' ? { display: 'flex', flexDirection: 'column', gap: 12 } : undefined}>
                {catItems.map(item => {
                  // Name/veg/highly-reordered row, description, price+add - identical between
                  // list and large-list, which differ only in where and how big the photo is.
                  // Grid keeps its own copy below: its name row wraps a "flex-start" chip
                  // (highly-reordered) inline with a 2-line-clamped name in a way the other
                  // two don't need, so sharing it would cost more than it'd save.
                  const meta = (
                    <>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5, flex: 1, minWidth: '60%' }}>
                          <div style={{ flex: 'none', height: 18, display: 'flex', alignItems: 'center' }}><Veg veg={item.is_veg} /></div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3 }}>{item.name}</div>
                        </div>
                        {item.highly_reordered && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 'none', marginTop: 2, background: 'var(--gb-green-tint)', color: 'var(--gb-green)', fontSize: 10.5, fontWeight: 800, padding: '3px 7px', borderRadius: 999 }}>
                            <MS name="autorenew" size={11} fill color="var(--gb-green)" />
                            Highly reordered
                          </div>
                        )}
                      </div>
                      {item.description && (() => { const n = splitNutrition(item.description); return (<>{n.text && <div style={{ fontSize: 12, color: 'var(--gb-muted)', lineHeight: 1.35, marginTop: 3, fontWeight: 500 }}>{n.text}</div>}{n.nutrition && <div style={{ fontSize: 11.5, color: 'var(--gb-primary)', lineHeight: 1.35, marginTop: 3, fontWeight: 700 }}>{n.nutrition}</div>}</>); })()}
                      <TagBadges item={item} />
                      <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: viewMode === 'list' ? 'auto' : 10, paddingTop: 8 }}>
                        {mrpByItem.get(item.id) != null && mrpByItem.get(item.id)! > item.price ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                              <span style={{ fontSize: 11, color: 'var(--gb-muted-2)', textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>{inr(mrpByItem.get(item.id)!)}</span>
                              <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(item.price)}</span>
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gb-green)' }}>{Math.round((1 - item.price / mrpByItem.get(item.id)!) * 100)}% OFF</div>
                          </div>
                        ) : (
                          <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(item.price)}</div>
                        )}
                        {gridAddStep(item)}
                      </div>
                    </>
                  );

                  if (viewMode === 'list') {
                    // Compact row: photo right, everything else left - scan a long menu fast.
                    return (
                      <div key={item.id} onClick={() => setCustomizeItem(item)} style={{ display: 'flex', gap: 12, background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', boxShadow: 'var(--gb-elev-1)', padding: 12, cursor: 'pointer', opacity: item.is_available ? 1 : 0.55 }}>
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>{meta}</div>
                        <div style={{ position: 'relative', width: 88, height: 88, borderRadius: 'var(--gb-r-sm)', overflow: 'hidden', flex: 'none' }}>
                          <Image src={menuImageSrc(item.image_url, skin)} alt={item.name} fill sizes="88px" style={{ objectFit: 'cover' }} />
                        </div>
                      </div>
                    );
                  }

                  if (viewMode === 'list-lg') {
                    // Large list: full-width photo up top, same as the grid card but one
                    // column and a bigger picture - browsing a menu for the food, not speed.
                    return (
                      <div key={item.id} onClick={() => setCustomizeItem(item)} style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-1)', cursor: 'pointer', opacity: item.is_available ? 1 : 0.55 }}>
                        <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', background: '#fff' }}>
                          <Image src={menuImageSrc(item.image_url, skin)} alt={item.name} fill sizes="(max-width: 480px) 100vw, 520px" style={{ objectFit: imageFit(item.image_url, skin) }} />
                          {item.is_bestseller && (
                            <div style={{ position: 'absolute', bottom: 8, left: 8, display: 'flex', alignItems: 'center', gap: 3, background: 'rgba(30,22,14,.86)', color: '#FFD27A', fontSize: 10, fontWeight: 800, padding: '4px 8px 4px 6px', borderRadius: 999, letterSpacing: 0.3 }}>
                              <MS name="local_fire_department" size={12} fill color="#FFD27A" />
                              BESTSELLER
                            </div>
                          )}
                          {isLoggedIn && (
                            <button onClick={(e) => { e.stopPropagation(); toggleFavorite(item.id); }} aria-label={favIds.has(item.id) ? 'Remove favourite' : 'Add favourite'} style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: 'var(--gb-elev-1)' }}>
                              <MS name={favIds.has(item.id) ? 'favorite' : 'favorite_border'} size={15} fill={favIds.has(item.id)} color={favIds.has(item.id) ? '#C0392B' : 'var(--gb-muted-2)'} />
                            </button>
                          )}
                        </div>
                        <div style={{ padding: '10px 12px 14px' }}>{meta}</div>
                      </div>
                    );
                  }

                  // Default: the original 2-up grid card.
                  return (
                  <div key={item.id} onClick={() => setCustomizeItem(item)} style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-1)', display: 'flex', flexDirection: 'column', height: '100%', cursor: 'pointer', opacity: item.is_available ? 1 : 0.55 }}>
                    <div className="gb-card-photo" style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1' }}>
                      <Image src={menuImageSrc(item.image_url, skin)} alt={item.name} fill sizes="(max-width: 480px) 50vw, 300px" style={{ objectFit: 'cover' }} />
                      {item.is_bestseller && (
                        <div style={{ position: 'absolute', bottom: 8, left: 8, display: 'flex', alignItems: 'center', gap: 3, // Opaque, not blurred: this badge repeats once per card, and a backdrop-filter
                            // inside a scrolling list forces a GPU repaint per frame on every one of them.
                            background: 'rgba(30,22,14,.86)', color: '#FFD27A', fontSize: 10, fontWeight: 800, padding: '4px 8px 4px 6px', borderRadius: 999, letterSpacing: 0.3 }}>
                          <MS name="local_fire_department" size={12} fill color="#FFD27A" />
                          BESTSELLER
                        </div>
                      )}
                      {isLoggedIn && (
                        <button onClick={(e) => { e.stopPropagation(); toggleFavorite(item.id); }} aria-label={favIds.has(item.id) ? 'Remove favourite' : 'Add favourite'} style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.92)', display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: 'var(--gb-elev-1)' }}>
                          <MS name={favIds.has(item.id) ? 'favorite' : 'favorite_border'} size={15} fill={favIds.has(item.id)} color={favIds.has(item.id) ? '#C0392B' : 'var(--gb-muted-2)'} />
                        </button>
                      )}
                    </div>
                    <div style={{ padding: '10px 12px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 6, minHeight: 36 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5, flex: 1, minWidth: '60%' }}>
                          <div style={{ flex: 'none', height: 18, display: 'flex', alignItems: 'center' }}><Veg veg={item.is_veg} /></div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.name}</div>
                        </div>
                        {item.highly_reordered && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 'none', marginTop: 2, background: 'var(--gb-green-tint)', color: 'var(--gb-green)', fontSize: 10.5, fontWeight: 800, padding: '3px 7px', borderRadius: 999 }}>
                            <MS name="autorenew" size={11} fill color="var(--gb-green)" />
                            Highly reordered
                          </div>
                        )}
                      </div>
                      {item.description && (() => { const n = splitNutrition(item.description); return (<>{n.text && <div className="gb-card-desc" style={{ fontSize: 12, color: 'var(--gb-muted)', lineHeight: 1.35, marginTop: 3, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.text}</div>}{n.nutrition && <div style={{ fontSize: 11.5, color: 'var(--gb-primary)', lineHeight: 1.35, marginTop: 3, fontWeight: 700 }}>{n.nutrition}</div>}</>); })()}
                      <TagBadges item={item} />
                      <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
                        {mrpByItem.get(item.id) != null && mrpByItem.get(item.id)! > item.price ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                              <span style={{ fontSize: 11, color: 'var(--gb-muted-2)', textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>{inr(mrpByItem.get(item.id)!)}</span>
                              <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(item.price)}</span>
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gb-green)' }}>{Math.round((1 - item.price / mrpByItem.get(item.id)!) * 100)}% OFF</div>
                          </div>
                        ) : (
                          <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(item.price)}</div>
                        )}
                        {gridAddStep(item)}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
              )}
            </div>
          );
        })}
      </div>
      </div>

      {/* The cart the phone can only afford to show as a pill. Same store and the same
          steppers as the grid; checkout still happens on the cart page. */}
      {cartDrawerOpen && <div className="gb-drawer-scrim" onClick={() => setCartDrawerOpen(false)} />}
      <aside className="gb-cart-rail" data-open={cartDrawerOpen}>
        <div style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', boxShadow: 'var(--gb-elev-2)', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid var(--gb-line)' }}>
            <MS name="shopping_bag" size={18} fill color="var(--gb-primary)" />
            <span className="gb-serif" style={{ flex: 1, fontSize: 16, fontWeight: 500 }}>Your order</span>
            {cartCount > 0 && (
              <button onClick={() => setShowClearConfirm(true)} style={{ border: 'none', background: 'transparent', color: 'var(--gb-muted)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Clear</button>
            )}
            <button className="gb-drawer-close" onClick={() => setCartDrawerOpen(false)} aria-label="Close cart"><MS name="close" size={20} /></button>
          </div>

          {cartCount === 0 ? (
            <div style={{ padding: '28px 20px', textAlign: 'center', fontSize: 13, fontWeight: 600, color: 'var(--gb-muted)', lineHeight: 1.5 }}>
              Nothing here yet.<br />Add something from the menu.
            </div>
          ) : (
            <>
              <div className="gb-scroll" style={{ maxHeight: '46vh', overflowY: 'auto', padding: '4px 0' }}>
                {cartItems.map(line => {
                  const key = cartLineKey(line);
                  const extras = [
                    ...(line.variation ? [line.variation.name] : []),
                    ...(line.options ?? []).map(o => o.name),
                    ...(line.addons ?? []).map(a => a.name),
                  ];
                  const unit = line.price
                    + (line.addons ?? []).reduce((sum, a) => sum + a.price, 0)
                    + (line.options ?? []).reduce((sum, o) => sum + o.price, 0);
                  return (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: '1px solid var(--gb-line)' }}>
                      <div style={{ position: 'relative', width: 64, height: 64, borderRadius: 12, overflow: 'hidden', background: '#F3EEE6', flex: 'none' }}>
                        <Image src={menuImageSrc(line.image_url, skin)} alt="" fill sizes="64px" style={{ objectFit: 'cover' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3 }}>{line.name}</div>
                        {extras.length > 0 && (
                          <div className="clamp2" style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 2 }}>{extras.join(' · ')}</div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', overflow: 'hidden' }}>
                            <button onClick={() => updateQty(key, line.quantity - 1)} aria-label={`Remove one ${line.name}`} style={{ width: 34, height: 34, border: 'none', background: 'transparent', color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><MS name="remove" size={18} /></button>
                            <span style={{ minWidth: 24, textAlign: 'center', fontSize: 14.5, fontWeight: 800, color: 'var(--gb-primary)' }}>{line.quantity}</span>
                            <button onClick={() => guardedAdd(line.menu_item_id, () => updateQty(key, line.quantity + 1))} aria-label={`Add one ${line.name}`} style={{ width: 34, height: 34, border: 'none', background: 'transparent', color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><MS name="add" size={18} /></button>
                          </div>
                          <span style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(unit * line.quantity)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {pairings.length > 0 && (
                  <div style={{ padding: '18px 20px 8px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--gb-muted-2)', marginBottom: 8 }}>{pairings[0].prompt}</div>
                    {pairings[0].items.slice(0, 4).map(it => (
                      <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
                        <div style={{ position: 'relative', width: 48, height: 48, borderRadius: 10, overflow: 'hidden', background: '#F3EEE6', flex: 'none' }}>
                          <Image src={menuImageSrc(it.image_url, skin)} alt="" fill sizes="48px" style={{ objectFit: 'cover' }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--gb-text)' }}>{it.name}</div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(it.price)}</div>
                        </div>
                        <button
                          onClick={() => guardedAdd(it.id, () => addItem({ menu_item_id: it.id, name: it.name, price: it.price, quantity: 1, image_url: it.image_url, is_veg: it.is_veg }, slug))}
                          className="gb-press"
                          style={{ flex: 'none', border: '1.5px solid var(--gb-primary)', background: '#fff', color: 'var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', padding: '6px 16px', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--gb-line)', padding: '16px 20px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, color: 'var(--gb-text)' }}>
                  <span>Item total</span><span>{inr(cartTotal())}</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 3 }}>Offers and the pickup slot come next.</div>
                <Link href={cafePath(`/cart`)} className="gb-press" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, borderRadius: 'var(--gb-r-sm)', padding: '12px 0', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14.5, fontWeight: 800, boxShadow: '0 12px 24px -14px rgba(177,90,50,.6)' }}>
                  Checkout<MS name="arrow_forward" size={18} />
                </Link>
              </div>
            </>
          )}
        </div>
      </aside>

      </div>


      </div>
      <CafeSoldBy tradingName={cafe.name} legalName={cafe.legal_name} address={cafe.address} fssai={cafe.fssai_number} />
      {skin && FIND_US[skin] && (
        <div ref={findUsRef}>
        <CafeFindUs
          info={FIND_US[skin]}
          hours={hours}
          pageBottomPad={pageBottomPad}
        />
        </div>
      )}
      </div>

      {/* The cart bar and Categories shortcut live OUTSIDE the grayscale-filtered block above.
          CSS `filter` on an ancestor becomes the containing block for `position: fixed`
          descendants, so while the cafe is closed (grayscale on) they pinned to that block's
          box instead of the viewport and drifted over the grid as the page scrolled. */}
      {/* floating cart bar - solid brand blue, not the translucent glass card style,
          matching the reference's flat bright bar rather than a frosted panel */}
      {cartCount > 0 && (
        <div className="gb-press gb-cart-pill" style={{ position: 'fixed', bottom: 'calc(24px + env(safe-area-inset-bottom))', left: 16, right: 16, maxWidth: 448, margin: '0 auto', zIndex: 35, borderRadius: 'var(--gb-r-md)', padding: '12px 12px 12px 18px', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--gb-primary)', boxShadow: 'var(--gb-elev-2)', transition: 'opacity .3s ease, translate .4s cubic-bezier(.22,1,.36,1)', ...fabHide }}>
          <Link href={cafePath(`/cart`)} onClick={(e) => { if (window.matchMedia('(min-width: 860px)').matches) { e.preventDefault(); setCartDrawerOpen(true); } }} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, color: '#fff', minWidth: 0 }}>
            <span style={{ background: 'rgba(255,255,255,.22)', color: '#fff', borderRadius: 'var(--gb-r-xs)', padding: '6px 9px', fontSize: 13, fontWeight: 800 }}>{cartCount}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 700 }}>View cart · {inr(cartTotal())}</span>
            {/* The arrow gets its own well rather than floating beside the label: the
                CTA reads as one machined part instead of text with an icon after it. */}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: '#fff' }}>
              Next
              <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,.22)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <MS name="arrow_forward" size={18} color="#fff" />
              </span>
            </span>
          </Link>
          <button onClick={() => setShowClearConfirm(true)} aria-label="Clear cart" style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,.22)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
            <MS name="close" size={16} />
          </button>
        </div>
      )}

      {/* Floating shortcut to the same Categories dialog the rail's "All Categories" text
          opens - a second entry point for it while scrolled down into the item grid,
          past where that text has scrolled out of the sticky header's view. Sits above
          the cart pill when one's showing, otherwise takes its spot at the bottom.
          Hidden while the dialog it opens is already open - a button sitting there
          pointing at a dialog already on screen has nothing left to do. */}
      {!showCategoriesSheet && (
      <button
        onClick={() => setShowCategoriesSheet(true)}
        className="gb-press gb-cats-fab"
        style={{
          position: 'fixed', bottom: cartCount > 0 ? 'calc(84px + env(safe-area-inset-bottom))' : 'calc(24px + env(safe-area-inset-bottom))',
          // Centred with auto margins, not translateX(-50%): .gb-press:active sets its own
          // transform (scale), which replaced the translate and snapped the button half its
          // width sideways on every press, and a transform on a fixed element is also the
          // thing iOS Safari mispositions while its toolbar collapses during a scroll.
          left: 0, right: 0, margin: '0 auto', width: 'fit-content', zIndex: 34,
          display: 'flex', alignItems: 'center', gap: 8, border: 'none', borderRadius: 999,
          background: 'var(--gb-ink)', color: '#fff', fontSize: 13.5, fontWeight: 700,
          padding: '11px 18px', cursor: 'pointer', boxShadow: 'var(--gb-elev-2)',
          transition: 'opacity .3s ease, translate .4s cubic-bezier(.22,1,.36,1)', ...fabHide,
        }}
      >
        <MS name="menu" size={17} color="#fff" />
        Categories
      </button>
      )}

      {/* Rendered outside the grayscale-filtered block above: CSS `filter` on an ancestor
          becomes the containing block for descendant `position: fixed` elements (same as
          `transform`), so a sheet/dialog nested inside it pins to that div's box instead of
          the real viewport - it'd render off past the bottom of the screen once the cafe
          closes and the filter kicks in. */}
      {/* Same reason as the sheets below: rendered outside the filtered block so the
          strip and its sheet pin to the viewport, not to that div's box. */}
      {cartCount > 0 && (
        <PairingSheet
          pairings={pairings}
          cafeSlug={skin}
          qtyOf={qtyOf}
          onAdd={(item) => guardedAdd(item.id, () => addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: item.image_url, is_veg: item.is_veg }, slug))}
          onQty={(id, qty) => guardedAdd(id, () => updateQty(plainLineKey(id), qty))}
        />
      )}

      {showSortSheet && (
        <div className="gb-scrim-in" style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(20,12,8,.5)', display: 'flex', alignItems: 'flex-end' }} onClick={() => setShowSortSheet(false)}>
          <div className="gb-glass-sheet gb-sheet-in" style={{ borderRadius: '22px 22px 0 0', width: '100%', maxWidth: 448, margin: '0 auto', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: 'var(--gb-surface)', overflow: 'hidden', fontFamily: SHEET_FONT }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 12px 18px', background: '#fff', borderBottom: '1px solid var(--gb-line)', flex: 'none' }}>
              <span style={{ fontSize: 18.5, fontWeight: 700, color: 'var(--gb-text)' }}>Filters and Sorting</span>
              <button onClick={() => setShowSortSheet(false)} aria-label="Close" style={{ width: 30, height: 30, borderRadius: '50%', border: 'none', background: '#E4E4E7', display: 'grid', placeItems: 'center', cursor: 'pointer', flex: 'none' }}>
                <MS name="close" size={18} color="var(--gb-text)" />
              </button>
            </div>
            {/* Each group is a flat white card on the sheet's grey ground, with compact
                wrapping chips; a picked chip turns green (tint + border) instead of
                filling dark. */}
            <div style={{ overflowY: 'auto', padding: '10px 12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#fff', borderRadius: 14, padding: '14px 14px 16px' }}>
                <div style={sheetTitle}>Sort by</div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                  {/* No per-item rating on the item type (only the cafe-level avg_rating), so
                      the third sort is Name A-Z, not Rating - a rating sort would order by
                      data that doesn't exist. */}
                  {SORT_MODES.filter(m => m.id !== 'recommended').map(m => {
                    const active = sortMode === m.id;
                    return (
                      <button key={m.id} onClick={() => setSortMode(active ? 'recommended' : m.id)} style={sheetChip(active)}>
                        <MS name={m.icon} size={18} color="var(--gb-text)" />
                        {m.label.replace(': ', ' - ')}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ background: '#fff', borderRadius: 14, padding: '14px 14px 16px' }}>
                <div style={sheetTitle}>Dietary Preference</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button style={sheetChip(activeDiet.has('veg'))} onClick={() => setActiveDiet(prev => { const n = new Set(prev); n.has('veg') ? n.delete('veg') : n.add('veg'); return n; })}>
                    <span style={{ width: 16, height: 16, border: '2px solid #3E8E4E', borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3E8E4E' }} />
                    </span>
                    Veg
                  </button>
                  <button style={sheetChip(activeDiet.has('non_veg'))} onClick={() => setActiveDiet(prev => { const n = new Set(prev); n.has('non_veg') ? n.delete('non_veg') : n.add('non_veg'); return n; })}>
                    {/* Same square-outline mark as Veg, not the Material Symbols triangle -
                        that glyph reads as a generic warning/play-style shape at this size, not
                        the FSSAI brown-triangle-in-a-square dietary mark this needs to echo. */}
                    <span style={{ width: 16, height: 16, border: '2px solid #B23B1E', borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      <span style={{ width: 0, height: 0, borderLeft: '4px solid transparent', borderRight: '4px solid transparent', borderBottom: '7px solid #B23B1E' }} />
                    </span>
                    Non-Veg
                  </button>
                  {MENU_TAG_FILTERS.map(f => (
                    <button key={f.id} style={sheetChip(activeTagFilters.has(f.id))} onClick={() => toggleTagFilter(f.id)} aria-pressed={activeTagFilters.has(f.id)}>
                      {f.label}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--gb-muted)', lineHeight: 1.4, marginTop: 10 }}>
                  Based on what each cafe has listed. For a severe allergy, check with the cafe before ordering.
                </div>
              </div>
              <div style={{ background: '#fff', borderRadius: 14, padding: '14px 14px 16px' }}>
                <div style={sheetTitle}>Top Picks</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {/* New and Rated 4+ aren't offered: items carry no created-at or per-item
                      rating to filter on. Bestseller has no icon, as in the reference. */}
                  {([['in_stock', 'inventory_2', 'In Stock'], ['bestseller', null, 'Bestseller'], ['highly_reordered', 'trending_up', 'Highly Ordered'], ['on_offer', 'local_offer', 'On Offer']] as const).map(([id, icon, label]) => (
                    <button key={id} style={sheetChip(activeTags.has(id))} onClick={() => setActiveTags(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}>
                      {icon && <MS name={icon} size={18} color={id === 'on_offer' ? 'var(--gb-primary)' : 'var(--gb-text)'} />}
                      {label}
                      {activeTags.has(id) && <MS name="close" size={16} color="var(--gb-text)" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, padding: '12px 14px calc(12px + env(safe-area-inset-bottom))', background: '#fff', boxShadow: '0 -2px 10px rgba(0,0,0,.07)', flex: 'none' }}>
              <button onClick={() => { setSortMode('recommended'); setActiveDiet(new Set()); setActiveTagFilters(new Set()); setActiveTags(new Set(['in_stock'])); }} style={{ flex: 1, height: 50, borderRadius: 14, border: '1px solid var(--gb-line-3)', background: '#fff', fontWeight: 500, fontSize: 17, cursor: 'pointer', color: 'var(--gb-text)', fontFamily: SHEET_FONT }}>
                Clear All
              </button>
              <button onClick={() => setShowSortSheet(false)} style={{ flex: 1, height: 50, borderRadius: 14, border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontWeight: 600, fontSize: 17, cursor: 'pointer', fontFamily: SHEET_FONT }}>
                Apply{sheetSelectedCount > 0 ? ` (${sheetSelectedCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearConfirm && (
        <div className="gb-scrim-in" style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(20,12,8,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={() => setShowClearConfirm(false)}>
          <div className="gb-glass-sheet gb-dialog-in" style={{ borderRadius: 'var(--gb-r-lg)', padding: 22, width: '100%', maxWidth: 340 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--gb-text)' }}>Clear cart?</div>
            <div style={{ fontSize: 14, color: 'var(--gb-muted)', marginTop: 6, lineHeight: 1.4 }}>Your {cartCount} item{cartCount > 1 ? 's' : ''} will be removed.</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button onClick={() => setShowClearConfirm(false)} style={{ flex: 1, padding: '12px 0', borderRadius: 'var(--gb-r-sm)', border: '1px solid var(--gb-line-2)', background: '#fff', color: 'var(--gb-text)', fontSize: 14.5, fontWeight: 700, cursor: 'pointer' }}>No</button>
              <button onClick={() => { clearCart(); setShowClearConfirm(false); }} style={{ flex: 1, padding: '12px 0', borderRadius: 'var(--gb-r-sm)', border: 'none', background: 'var(--gb-ink)', color: '#fff', fontSize: 14.5, fontWeight: 700, cursor: 'pointer' }}>Yes</button>
            </div>
          </div>
        </div>
      )}

      {customizeItem && (
        <CustomizeSheet
          key={customizeItem.id}
          item={customizeItem}
          variations={variationsFor(customizeItem)}
          groups={groupsFor(customizeItem)}
          addons={addonsFor(customizeItem)}
          items={items}
          cafeOpen={open}
          cafeSlug={skin}
          cookingRequest={cafe.cooking_request_enabled === true}
          onClose={() => { setSheetSwapped(false); setCustomizeItem(null); }}
          onAdd={selection => { setSheetSwapped(false); confirmCustomization(customizeItem, selection); }}
          swapped={sheetSwapped}
          onPick={it => { setSheetSwapped(true); setCustomizeItem(it); }}
        />
      )}

      <AnimatePresence>
        {reviewsOpen && (
          <CafeReviewsSheet cafeSlug={slug} cafeName={cafe.name} onClose={() => setReviewsOpen(false)} />
        )}
      </AnimatePresence>

    </div>
  );
}
