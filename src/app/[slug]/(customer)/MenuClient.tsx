'use client';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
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
import { OfferStrip } from '@/components/gb/OfferStrip';
import type { GrabbitOffer } from '@/components/gb/offers';
import { PairingSheet } from '@/components/gb/PairingSheet';
import { pairingsFor } from '@/components/gb/pairings';
import { itemMrp, priceByName } from '@/components/gb/combo-price';
import { CustomizeSheet, type CustomizeSelection } from '@/components/gb/CustomizeSheet';
import { CafeReviewsSheet } from '@/components/gb/CafeReviewsSheet';
import { useBackTo } from '@/lib/useBackTo';
import { directionsUrl, distanceLabel } from '@/components/gb/maps';
import { getSavedCoords } from '@/components/gb/location';
import { menuImageSrc } from '@/lib/menu-image';

const CATEGORIES: GrabbitMenuCategory[] = ['drinks', 'food', 'specials', 'desserts', 'addons'];
const CATEGORY_LABELS: Record<GrabbitMenuCategory, string> = {
  drinks: 'Drinks', food: 'Food', specials: 'Specials', desserts: 'Desserts', addons: 'Add-ons',
};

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
type CafeWithRating = GrabbitCafe & { avg_rating?: number | null; review_count?: number };

interface Props {
  slug: string;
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
  initialQuery?: string | null;
  initialAcceptingOrders?: boolean;
  initialReopensAt?: string | null;
}

export default function MenuClient({ slug, cafe, items: initialItems, addons, variations = [], optionGroups = [], customerName, topItems = [], favorites = [], offers: initialOffers = [], isLoggedIn = false, table = null, initialQuery = null, initialAcceptingOrders, initialReopensAt = null }: Props) {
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

  useEffect(() => {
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
  }, [slug]);

  // Omega's store-status toggle, on top of the scheduled hours below. Seeded server-side
  // (initialAcceptingOrders) so the page renders open/closed correct on first paint; only
  // re-fetch client-side if the server didn't know. Defaults true (fail-open) otherwise.
  const [acceptingOrders, setAcceptingOrders] = useState(initialAcceptingOrders !== false);
  const [reopensAt, setReopensAt] = useState<string | null>(initialReopensAt);
  useEffect(() => {
    if (initialAcceptingOrders !== undefined) return;
    fetch(`/api/proxy/grabit/cafes/${slug}/status`)
      .then(res => res.ok ? res.json() : null)
      .then(d => { if (d) { setAcceptingOrders(d.acceptingOrders !== false); setReopensAt(d.reopensAt ?? null); } })
      .catch(() => {});
  }, [slug, initialAcceptingOrders]);

  // A customer browsing this page while the cafe goes offline (or back online) had no
  // way to find out short of reloading. Unlike delivery/COD there's no event to listen
  // for here: /cafes/{slug}/status is a live, uncached passthrough straight to Omega's
  // own outlet-status endpoint on every call (OmegaPushService.isAcceptingOrders), so
  // the only gap is that this page just never called it again after mount. A 45s poll
  // plus a refetch on refocus is the honest fix for a field with no push signal, same
  // shape as the order-tracking page's own poll backstop.
  useEffect(() => {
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
  }, [slug]);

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
  useBackTo('/home'); // browser back matches the hero back arrow

  // Dine-in QR entry (/{slug}?table=N): remember the table for this session so cart/checkout become
  // dine-in (no pickup slot); a plain visit (no ?table) clears it back to pickup.
  useEffect(() => {
    if (table) sessionStorage.setItem('grabbit_table', table);
    else sessionStorage.removeItem('grabbit_table');
  }, [table]);
  const [activeCat, setActiveCat] = useState<GrabbitMenuCategory | 'all'>('all');
  // Subcategory chips are multi-select (Zomato-style: pick Paneer AND Wheat Crust at
  // once) - category above stays single-select, it's the coarse top-level tab.
  const [activeSubs, setActiveSubs] = useState<Set<string>>(new Set());
  function toggleSub(s: string) {
    setActiveSubs(prev => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  }
  // Which menu sections are collapsed (Zomato-style), keyed by section key (see
  // `sections` below) - a set of the collapsed ones, not the open ones, so every section
  // starts expanded without having to know the full list up front.
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [showSubSheet, setShowSubSheet] = useState(false);
  const VISIBLE_SUBS = 3;
  const [sortMode, setSortMode] = useState<SortModeId>('recommended');
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [query, setQuery] = useState(initialQuery ?? '');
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
  const available = items.filter(i => i.is_available && (!q || i.name.toLowerCase().includes(q) || i.subcategory_name?.toLowerCase().includes(q)));
  // Sort applies within the current category/subcategory view — Recommended keeps the
  // cafe's own menu order (sort_order from the backend).
  function sorted(list: MenuItemWithRating[]): MenuItemWithRating[] {
    if (sortMode === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortMode === 'name_az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list; // recommended: keep backend order
  }
  const categoriesPresent = CATEGORIES.filter(c => available.some(i => i.category === c));
  // Subcategories are scoped to the selected category (or all categories, when none picked yet).
  const subsPresent = Array.from(new Set(
    available
      .filter(i => activeCat === 'all' || i.category === activeCat)
      .map(i => i.subcategory_name)
      .filter((s): s is string => !!s)
  ));
  // Selected subs first (stable sort keeps each group's own relative order), so an
  // active filter never scrolls out of view behind "+more" just because it wasn't
  // among the first few in the cafe's own list order.
  const orderedSubs = [...subsPresent].sort((a, b) => Number(activeSubs.has(b)) - Number(activeSubs.has(a)));
  // Sections group by the cafe's own subcategory ("Chaap", "Starters", "Cold Coffee"),
  // which is the granularity a real menu is actually organized at - the 5-value category
  // enum is too coarse to make a useful collapsible section on its own (most cafes would
  // only ever produce two: "Drinks" and "Food"). An item with no subcategory on file falls
  // back to its category label so it still lands somewhere instead of going unlisted.
  // Section order follows first appearance in the menu, i.e. the cafe's own sort_order.
  const sections = (() => {
    const filtered = available.filter(i =>
      (activeCat === 'all' || i.category === activeCat) &&
      (activeSubs.size === 0 || (i.subcategory_name != null && activeSubs.has(i.subcategory_name))));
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
  const cover = (cafe as { cover_url?: string | null }).cover_url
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
  const [myCoords, setMyCoords] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => { setMyCoords(getSavedCoords()); }, []);
  const myDistance = distanceLabel(mapCafe, myCoords);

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
  const railSub = (active: boolean) => ({
    ...railItem(active), fontSize: 12.5, padding: '7px 10px', borderLeft: 'none',
    borderRadius: 'var(--gb-r-xs)',
  });

  const chip = (active: boolean) => ({
    flex: 'none' as const, display: 'inline-flex', alignItems: 'center', gap: 5,
    border: `1px solid ${active ? 'var(--gb-ink)' : 'var(--gb-line-3)'}`,
    background: active ? 'var(--gb-ink)' : '#fff', color: active ? '#fff' : '#5A4E42',
    fontSize: 13, fontWeight: 700, padding: '9px 16px', borderRadius: 999, cursor: 'pointer',
  });

  function handleAddClick(item: GrabbitMenuItem) {
    const customizable =
      variationsFor(item).length > 0 || groupsFor(item).length > 0 || addonsFor(item).length > 0;
    if (!customizable) {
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
      }, slug);
      setCustomizeItem(null);
    });
  }

  const addStep = (item: GrabbitMenuItem) => {
    const qty = qtyOf(item.id);
    if (qty > 0) {
      return (
        <div style={{ position: 'absolute', bottom: -14, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
          <button onClick={() => updateQty(plainLineKey(item.id), qty - 1)} style={{ width: 32, height: 34, color: 'var(--gb-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={20} /></button>
          <span style={{ minWidth: 20, textAlign: 'center', fontSize: 15, fontWeight: 800, color: 'var(--gb-primary)' }}>{qty}</span>
          <button onClick={() => guardedAdd(item.id, () => updateQty(plainLineKey(item.id), qty + 1))} className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ width: 32, height: 34, color: 'var(--gb-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={20} /></button>
        </div>
      );
    }
    return (
      <button
        onClick={() => guardedAdd(item.id, () => handleAddClick(item))}
        className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`}
        style={{ position: 'absolute', bottom: -14, left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fff', border: '1.5px solid #E7DCCC', borderRadius: 'var(--gb-r-xs)', boxShadow: 'var(--gb-elev-1)', padding: '8px 18px', color: 'var(--gb-primary)', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}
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
    const qty = qtyOf(item.id);
    if (qty > 0) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', boxShadow: 'var(--gb-elev-1)', overflow: 'hidden' }}>
          <button onClick={() => updateQty(plainLineKey(item.id), qty - 1)} style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="remove" size={16} /></button>
          <span style={{ minWidth: 16, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--gb-primary)' }}>{qty}</span>
          <button onClick={() => guardedAdd(item.id, () => updateQty(plainLineKey(item.id), qty + 1))} className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`} style={{ width: 26, height: 28, color: 'var(--gb-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', cursor: 'pointer' }}><MS name="add" size={16} /></button>
        </div>
      );
    }
    return (
      <button
        onClick={() => guardedAdd(item.id, () => handleAddClick(item))}
        className={`gb-press ${shakeId === item.id ? 'gb-shake' : ''}`}
        style={{ background: '#fff', border: '1.5px solid var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', padding: '6px 16px', color: 'var(--gb-primary)', fontSize: 13, fontWeight: 800, cursor: 'pointer', boxShadow: 'var(--gb-elev-1)', flex: 'none' }}
      >
        Add
      </button>
    );
  };

  return (
    <div className="gb-menu-root gb-wide" style={{ minHeight: '100dvh', background: 'var(--gb-surface)', paddingBottom: cartCount > 0 ? (pairings.length > 0 ? 166 : 110) : 24 }}>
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
      <div style={{ position: 'relative', height: 250 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Image src={cover} alt={cafe.name} fill priority sizes="100vw" style={{ objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(20,12,6,.5) 0%,rgba(20,12,6,0) 34%,rgba(20,12,6,.35) 74%,rgba(20,12,6,.7) 100%)' }} />
        {/* A second back button lives in the sticky filter row below (see its comment) -
            this one only covers the hero itself, since a fixed copy here used to float
            over whatever scrolled underneath it, at one point overlapping the filter
            row closely enough to read as one confused control. */}
        <button onClick={() => router.push('/home')} aria-label="Back" className="gb-glass gb-press" style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', left: 18, width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <MS name="arrow_back" size={22} color="var(--gb-ink)" />
        </button>
        <div style={{ position: 'absolute', bottom: 18, left: 20, right: 20, color: '#fff' }}>
          <div className="gb-serif" style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.05 }}>{cafe.name}</div>
          <div style={{ fontSize: 13.5, fontWeight: 500, color: 'rgba(255,255,255,.85)', marginTop: 4 }}>Order ahead · Skip the queue</div>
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
            <Link href={`/login?next=/${slug}`} style={{ color: 'var(--gb-primary)', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}>Log in →</Link>
          </div>
        </div>
      )}

      {/* search + filter chips, one sticky group at the top of the content so the
          search bar is the first thing under the offers, and it doesn't scroll away
          on its own - it used to sit below the favourites and disappear first,
          leaving no way to search once you'd scrolled a little. */}
      <div style={{ position: 'sticky', top: 0, zIndex: 20, background: 'var(--gb-surface)' }}>
      {/* menu search */}
      <div style={{ padding: '18px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #ECE2D4', borderRadius: 'var(--gb-r-sm)', padding: '12px 14px', boxShadow: 'var(--gb-elev-1)' }}>
          <MS name="search" size={20} color="#B0A08C" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this menu, flat white, croissant…" style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 16, color: 'var(--gb-text)', background: 'transparent', fontFamily: 'var(--gb-sans)', fontWeight: 500 }} />
          {query
            ? <button type="button" onClick={() => setQuery('')} aria-label="Clear search" style={{ display: 'flex', border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><MS name="close" size={20} color="#B0A08C" /></button>
            : <VoiceSearch onResult={setQuery} />}
        </div>
      </div>

      {/* filter chips, in the same sticky group as the search bar above.
          Subcategories share the same row as categories (Zomato-style), with a "+More"
          chip opening a sheet once there are more than fit on one line.
          A back button rides along at the start of this row, outside the scrolling
          chip strip so it can't scroll off sideways with them. Once this group has
          stuck to the top, it's the only back affordance on screen - the cover
          photo's own back button (above) has long since scrolled away by then, the
          reason for having this one at all. */}
      <div style={{ boxShadow: '0 6px 10px -8px rgba(15,23,42,.35)', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px' }}>
        <button onClick={() => router.push('/home')} aria-label="Back" style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--gb-line-2)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <MS name="arrow_back" size={19} color="var(--gb-ink)" />
        </button>
        <div className="gb-scroll" style={{ display: 'flex', alignItems: 'center', gap: 9, overflowX: 'auto', flex: 1, minWidth: 0 }}>
        <button style={chip(sortMode !== 'recommended')} onClick={() => setShowSortSheet(true)} aria-label="Sort and filter menu">
          <MS name="tune" size={17} color={sortMode !== 'recommended' ? '#fff' : 'var(--gb-primary)'} />Filters
        </button>
        <div className="gb-cat-chips">
        <button style={chip(activeCat === 'all')} onClick={() => { setActiveCat('all'); setActiveSubs(new Set()); }}>All</button>
        {categoriesPresent.map(c => (
          <button key={c} style={chip(activeCat === c)} onClick={() => { setActiveCat(c); setActiveSubs(new Set()); }}>{CATEGORY_LABELS[c]}</button>
        ))}
        {subsPresent.length > 0 && (
          <>
            <span style={{ width: 1, height: 22, background: 'var(--gb-line-3)', flex: 'none' }} />
            {/* Pick any number at once (Zomato-style) - selected ones sort to the front
                (orderedSubs) so picking a 4th+ filter never bumps an already-active one
                out of view behind "+more". */}
            {orderedSubs.slice(0, VISIBLE_SUBS).map(s => (
              <button key={s} style={chip(activeSubs.has(s))} onClick={() => toggleSub(s)}>
                {s}{activeSubs.has(s) && <MS name="close" size={15} />}
              </button>
            ))}
            {orderedSubs.length > VISIBLE_SUBS && (
              <button style={chip(false)} onClick={() => setShowSubSheet(true)}>
                +{orderedSubs.length - VISIBLE_SUBS} more<MS name="expand_more" size={16} />
              </button>
            )}
          </>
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
                  <Image src={menuImageSrc(item.image_url)} alt={item.menu_item_name} fill sizes="132px" style={{ objectFit: 'cover' }} />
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
                  <Image src={menuImageSrc(item.image_url)} alt={item.name} fill sizes="132px" style={{ objectFit: 'cover' }} />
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
          <button style={railItem(activeCat === 'all')} onClick={() => { setActiveCat('all'); setActiveSubs(new Set()); }}>
            All items<span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted-2)' }}>{available.length}</span>
          </button>
          {categoriesPresent.map(c => (
            <div key={c}>
              <button style={railItem(activeCat === c)} onClick={() => { setActiveCat(c); setActiveSubs(new Set()); }}>
                {CATEGORY_LABELS[c]}
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted-2)' }}>{available.filter(i => i.category === c).length}</span>
              </button>
              {/* Subcategories belong to the open category, so they only show under it. */}
              {activeCat === c && subsPresent.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, margin: '3px 0 8px 14px', paddingLeft: 8, borderLeft: '1px solid var(--gb-line-3)' }}>
                  <button style={railSub(activeSubs.size === 0)} onClick={() => setActiveSubs(new Set())}>Everything</button>
                  {subsPresent.map(sc => (
                    <button key={sc} style={railSub(activeSubs.has(sc))} onClick={() => toggleSub(sc)}>{sc}</button>
                  ))}
                </div>
              )}
            </div>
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
              <div className="gb-menu-grid">
                {catItems.map(item => (
                  <div key={item.id} onClick={() => setCustomizeItem(item)} style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', overflow: 'hidden', boxShadow: 'var(--gb-elev-1)', display: 'flex', flexDirection: 'column', height: '100%', cursor: 'pointer' }}>
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1' }}>
                      <Image src={menuImageSrc(item.image_url)} alt={item.name} fill sizes="(max-width: 480px) 50vw, 220px" style={{ objectFit: 'cover' }} />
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
                          {/* ponytail: grabit_menu_items has no is_veg column at all (items sync
                              from Omega POS, whose own veg flag isn't mapped over) - item.is_veg
                              is always null. Every current item genuinely is veg, so hardcoding
                              the mark is accurate today; add the real column + Omega sync mapping
                              before this cafe's menu ever adds a non-veg item, or this mark lies. */}
                          <div style={{ marginTop: 2, flex: 'none' }}><Veg veg={true} /></div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.name}</div>
                        </div>
                        {item.highly_reordered && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 'none', marginTop: 2, background: 'var(--gb-green-tint)', color: 'var(--gb-green)', fontSize: 10.5, fontWeight: 800, padding: '3px 7px', borderRadius: 999 }}>
                            <MS name="autorenew" size={11} fill color="var(--gb-green)" />
                            Highly reordered
                          </div>
                        )}
                      </div>
                      {item.description && <div style={{ fontSize: 12, color: 'var(--gb-muted)', lineHeight: 1.35, marginTop: 3, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.description}</div>}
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
                ))}
              </div>
              )}
            </div>
          );
        })}
      </div>
      </div>

      {/* The cart the phone can only afford to show as a pill. Same store and the same
          steppers as the grid; checkout still happens on the cart page. */}
      <aside className="gb-cart-rail">
        <div style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', boxShadow: 'var(--gb-elev-2)', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid var(--gb-line)' }}>
            <MS name="shopping_bag" size={18} fill color="var(--gb-primary)" />
            <span className="gb-serif" style={{ flex: 1, fontSize: 16, fontWeight: 500 }}>Your order</span>
            {cartCount > 0 && (
              <button onClick={() => setShowClearConfirm(true)} style={{ border: 'none', background: 'transparent', color: 'var(--gb-muted)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Clear</button>
            )}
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
                    <div key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 16px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--gb-text)', lineHeight: 1.3 }}>{line.name}</div>
                        {extras.length > 0 && (
                          <div className="clamp2" style={{ fontSize: 11.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 2 }}>{extras.join(' · ')}</div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 7 }}>
                          <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', overflow: 'hidden' }}>
                            <button onClick={() => updateQty(key, line.quantity - 1)} aria-label={`Remove one ${line.name}`} style={{ width: 24, height: 26, border: 'none', background: 'transparent', color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><MS name="remove" size={15} /></button>
                            <span style={{ minWidth: 16, textAlign: 'center', fontSize: 12.5, fontWeight: 800, color: 'var(--gb-primary)' }}>{line.quantity}</span>
                            <button onClick={() => guardedAdd(line.menu_item_id, () => updateQty(key, line.quantity + 1))} aria-label={`Add one ${line.name}`} style={{ width: 24, height: 26, border: 'none', background: 'transparent', color: 'var(--gb-primary)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><MS name="add" size={15} /></button>
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(unit * line.quantity)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ borderTop: '1px solid var(--gb-line)', padding: '12px 16px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700, color: 'var(--gb-text)' }}>
                  <span>Item total</span><span>{inr(cartTotal())}</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 3 }}>Offers and the pickup slot come next.</div>
                <Link href={`/${slug}/cart`} className="gb-press" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, borderRadius: 'var(--gb-r-sm)', padding: '12px 0', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14.5, fontWeight: 800, boxShadow: '0 12px 24px -14px rgba(177,90,50,.6)' }}>
                  Checkout<MS name="arrow_forward" size={18} />
                </Link>
              </div>
            </>
          )}
        </div>
      </aside>

      </div>

      {/* floating cart bar */}
      {cartCount > 0 && (
        <div className="gb-glass gb-press gb-cart-pill" style={{ position: 'fixed', bottom: 'calc(24px + env(safe-area-inset-bottom))', left: 16, right: 16, maxWidth: 448, margin: '0 auto', zIndex: 35, borderRadius: 'var(--gb-r-md)', padding: '12px 12px 12px 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link href={`/${slug}/cart`} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, color: 'var(--gb-text)', minWidth: 0 }}>
            <span style={{ background: 'var(--gb-primary-soft)', color: 'var(--gb-primary)', borderRadius: 'var(--gb-r-xs)', padding: '6px 9px', fontSize: 13, fontWeight: 800 }}>{cartCount}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 700 }}>View cart · {inr(cartTotal())}</span>
            {/* The arrow gets its own well rather than floating beside the label: the
                CTA reads as one machined part instead of text with an icon after it. */}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: 'var(--gb-primary)' }}>
              Next
              <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <MS name="arrow_forward" size={18} color="var(--gb-primary)" />
              </span>
            </span>
          </Link>
          <button onClick={() => setShowClearConfirm(true)} aria-label="Clear cart" style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(15,23,42,.06)', color: 'var(--gb-icon)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
            <MS name="close" size={16} />
          </button>
        </div>
      )}

      </div>
      </div>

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
          qtyOf={qtyOf}
          onAdd={(item) => guardedAdd(item.id, () => addItem({ menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, image_url: item.image_url, is_veg: item.is_veg }, slug))}
          onQty={(id, qty) => guardedAdd(id, () => updateQty(plainLineKey(id), qty))}
        />
      )}

      {showSubSheet && (
        <div className="gb-scrim-in" style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(20,12,8,.5)', display: 'flex', alignItems: 'flex-end' }} onClick={() => setShowSubSheet(false)}>
          <div className="gb-glass-sheet gb-sheet-in" style={{ borderRadius: '22px 22px 0 0', padding: '14px 20px calc(20px + env(safe-area-inset-bottom))', width: '100%', maxHeight: '70vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="gb-sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--gb-text)', marginBottom: 14 }}>Filter by</div>
            {/* Pick any number - the sheet stays open across taps (unlike a single-select
                list, there's no one answer that settles it) and closes on backdrop tap. */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
              <button style={chip(activeSubs.size === 0)} onClick={() => { setActiveSubs(new Set()); setShowSubSheet(false); }}>All</button>
              {subsPresent.map(s => (
                <button key={s} style={chip(activeSubs.has(s))} onClick={() => toggleSub(s)}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showSortSheet && (
        <div className="gb-scrim-in" style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(20,12,8,.5)', display: 'flex', alignItems: 'flex-end' }} onClick={() => setShowSortSheet(false)}>
          <div className="gb-glass-sheet gb-sheet-in" style={{ borderRadius: '22px 22px 0 0', padding: '14px 20px calc(20px + env(safe-area-inset-bottom))', width: '100%', maxWidth: 448, margin: '0 auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="gb-sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--gb-text)', marginBottom: 14 }}>Sort & filter</div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {SORT_MODES.map(m => {
                const active = sortMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => { setSortMode(m.id); setShowSortSheet(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: '13px 6px', border: 'none',
                      background: 'transparent', cursor: 'pointer', borderBottom: '1px solid var(--gb-line)',
                      fontSize: 14.5, fontWeight: active ? 800 : 600, color: active ? 'var(--gb-primary)' : 'var(--gb-text)',
                    }}
                  >
                    <MS name={m.icon} size={18} color={active ? 'var(--gb-primary)' : 'var(--gb-muted-2)'} />
                    <span style={{ flex: 1, textAlign: 'left' }}>{m.label}</span>
                    {active && <MS name="check" size={18} color="var(--gb-primary)" />}
                  </button>
                );
              })}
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
          item={customizeItem}
          variations={variationsFor(customizeItem)}
          groups={groupsFor(customizeItem)}
          addons={addonsFor(customizeItem)}
          items={items}
          cafeOpen={open}
          onClose={() => setCustomizeItem(null)}
          onAdd={selection => confirmCustomization(customizeItem, selection)}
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
