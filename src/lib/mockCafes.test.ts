import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MOCK_BRAND_SHOWCASES,
  MOCK_CAFES,
  getMockBookingInfo,
  getMockBookingSlots,
  getMockCafeMenu,
  getMockOffers,
  getMockReviews,
  getMockSlots,
  nearbyMockCafes,
  searchMockCafes,
  searchMockDishes,
} from './mockCafes';
import { MOCK_OMEGA_RAMYUN, RAMYUN_HEAT_PRESETS, enrichRamyunItem } from './ramyunCatalog';
import { RAMYUN_PHOTOS, ramyunPhotoFor, ramyunPhotoKey, ramyunPhotoPath } from './ramyunPhotos';
import { brandRoute } from './cafeSkin';

describe('mockCafes', () => {
  it('provides full live-matched menu payloads for all 11 current Grabit outlets', () => {
    expect(MOCK_CAFES).toHaveLength(11);
    const expectedCounts: Record<string, number> = {
      raydee: 72,
      'the-hims-cafe': 98,
      'the-hims-cafe-knowledge-park': 64,
      'the-naked-bowl': 22,
      'tee-cafe': 79,
      'know-your-coffee': 60,
      'know-your-coffee-sainik-vihar': 56,
      'cookiepookie-ashok-vihar': 48,
      'cookiepookie-rajinder-nagar': 43,
      'cookiepookie-pitampura': 43,
      'cookiepookie-shalimar-bagh': 48,
    };
    for (const c of MOCK_CAFES) {
      const menu = getMockCafeMenu(c.slug);
      expect(menu).not.toBeNull();
      expect(menu?.cafe.slug).toBe(c.slug);
      expect(menu?.cafe.id).toBe(c.id);
      expect(menu?.items).toHaveLength(expectedCounts[c.slug]);
    }
  });

  it('includes active mock offers and sanitized reviews', () => {
    expect(getMockOffers('raydee')).toHaveLength(2);
    expect(getMockOffers('the-hims-cafe')).toHaveLength(2);
    expect(getMockOffers('cookiepookie-ashok-vihar')).toHaveLength(1);
    const rev = getMockReviews('raydee');
    expect(rev.review_count).toBe(134);
    expect(rev.reviews.some((r) => (r.comment ?? '').includes('<img'))).toBe(false);
  });

  it('lists all 7 brand showcases including Ramyun House', () => {
    expect(MOCK_BRAND_SHOWCASES.map((b) => b.key)).toEqual([
      'the-ramyun-house',
      'raydee',
      'the-naked-bowl',
      'the-hims-cafe',
      'tee-cafe',
      'know-your-coffee',
      'cookiepookie',
    ]);
  });

  it('searches mock cafes and dishes by query', () => {
    expect(searchMockCafes('dtu').map((c) => c.slug)).toEqual(['the-hims-cafe', 'raydee']);
    expect(searchMockDishes('coffee').length).toBeGreaterThan(0);
    expect(nearbyMockCafes(28.75, 77.11, 10).length).toBeGreaterThan(0);
  });

  it('has table bookings on only where a page tries them out, with free times while the outlet is open', () => {
    expect(getMockBookingInfo('raydee').bookings_open).toBe(false);
    const hims = getMockBookingInfo('the-hims-cafe-knowledge-park');
    expect(hims.bookings_open && hims.waitlist_open).toBe(true);
    const tomorrow = new Date(Date.now() + 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
    const times = getMockBookingSlots('the-hims-cafe-knowledge-park', tomorrow).map((iso) =>
      new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(11, 16),
    );
    expect(times[0]).toBe('11:00');
    expect(times.at(-1)).toBe('21:30');
    expect(times.every((t) => t.endsWith(':00') || t.endsWith(':30'))).toBe(true);
    expect(getMockBookingSlots('raydee', tomorrow)).toEqual([]);
  });

  it('generates future-dated IST pickup slots for any valid mock cafe slug', () => {
    const tomorrow = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const slots = getMockSlots('raydee', tomorrow);
    expect(slots.length).toBeGreaterThan(20);
    expect(slots[0].available_count).toBeGreaterThan(0);
    expect(getMockSlots('non-existent-cafe', tomorrow)).toEqual([]);
  });
});

describe('ramyunCatalog & brandRoute', () => {
  it('enriches all 44 Ramyun House Omega items with kind and spice tiers', () => {
    const allItems = MOCK_OMEGA_RAMYUN.groups.flatMap((g) =>
      g.items.map((it) => ({ group: g.name, item: it })),
    );
    expect(allItems).toHaveLength(44);
    for (const { group, item } of allItems) {
      const meta = enrichRamyunItem(item.name, group);
      expect(meta.note.length).toBeGreaterThan(10);
      if (group === 'Drinks') expect(meta.spice).toBe(0);
    }
    expect(enrichRamyunItem('Buldak 3X', 'Instant Ramen').spice).toBe(5);
    expect(enrichRamyunItem('Binggrae', 'Drinks').spice).toBe(0);
  });

  it('tells the kitchen Rapokki bowl apart from the Rapokki pack of the same name', () => {
    const bowl = enrichRamyunItem('Rapokki / Tapokki', 'Ramen & Rapokki');
    const pack = enrichRamyunItem('Rapokki / Tapokki', 'Instant Ramen');
    expect(bowl.kind).toBe('bowl');
    expect(bowl.art.glyph).toBe('bowl');
    expect(pack.kind).toBe('instant');
    expect(pack.art.glyph).toBe('pack');
    expect(pack.featured).toBeFalsy();
  });

  it('never describes a veg item with meat or egg', () => {
    const nonVeg = /\b(chicken|eggs?|meat|beef|pork|sausage|fish|prawns?|mutton|ham|bacon)\b/i;
    for (const g of MOCK_OMEGA_RAMYUN.groups) {
      for (const it of g.items.filter((i) => i.veg)) {
        expect(enrichRamyunItem(it.name, g.name).note, it.name).not.toMatch(nonVeg);
      }
    }
  });

  it('mirrors Omega in the fallback: no invented bestsellers, and art for every item', () => {
    for (const g of MOCK_OMEGA_RAMYUN.groups) {
      for (const it of g.items) {
        expect(it.bestseller, it.name).toBe(false);
        const { art } = enrichRamyunItem(it.name, g.name);
        expect(art.glyph, it.name).toBeTruthy();
        expect(art.tint, it.name).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('pairs a dish only with something on the menu', () => {
    const names = new Set(MOCK_OMEGA_RAMYUN.groups.flatMap((g) => g.items.map((i) => i.name)));
    for (const g of MOCK_OMEGA_RAMYUN.groups) {
      for (const it of g.items) {
        const { pairing } = enrichRamyunItem(it.name, g.name);
        if (pairing) expect(names.has(pairing), `${it.name} -> ${pairing}`).toBe(true);
      }
    }
  });

  it('has a photo for every item, cut at all three sizes, and no photo nothing uses', () => {
    const publicDir = fileURLToPath(new URL('../../public', import.meta.url));
    const used = new Set<string>();
    for (const g of MOCK_OMEGA_RAMYUN.groups) {
      for (const it of g.items) {
        const key = ramyunPhotoKey(it.name, g.name);
        expect(key, it.name).toBeTruthy();
        used.add(key!);
      }
    }
    for (const key of Object.keys(RAMYUN_PHOTOS)) {
      expect(used.has(key), `${key} is credited but unused`).toBe(true);
      for (const size of ['sm', 'md', 'lg'] as const) {
        expect(existsSync(`${publicDir}${ramyunPhotoPath(key, size)}`), `${key}-${size}.webp`).toBe(true);
      }
    }
  });

  it('shows the kitchen Rapokki bowl and the Rapokki pack in different photos', () => {
    expect(ramyunPhotoKey('Rapokki / Tapokki', 'Ramen & Rapokki')).toBe('bowl-rapokki');
    expect(ramyunPhotoKey('Rapokki / Tapokki', 'Instant Ramen')).toBe('rapokki-pack');
  });

  it("prefers the cafe's own photo from Omega to the stock one", () => {
    expect(ramyunPhotoFor('Coke', 'Drinks', 'https://cdn.example/coke.jpg')).toEqual({ kind: 'own', src: 'https://cdn.example/coke.jpg' });
    expect(ramyunPhotoFor('Coke', 'Drinks', null)).toMatchObject({ kind: 'stock', key: 'coke' });
    expect(ramyunPhotoFor('A New Dish', 'Snacks')).toBeNull();
  });

  it('maps every heat preset combo and vegCombo to valid Ramyun House items', () => {
    const allItems = MOCK_OMEGA_RAMYUN.groups.flatMap((g) => g.items);
    const byName = new Map(allItems.map((i) => [i.name, i]));
    for (const preset of RAMYUN_HEAT_PRESETS) {
      for (const name of [preset.combo.noodle, preset.combo.snack, preset.combo.drink]) {
        expect(byName.has(name), `${preset.id} combo: ${name}`).toBe(true);
      }
      for (const name of [preset.vegCombo.noodle, preset.vegCombo.snack, preset.vegCombo.drink]) {
        const item = byName.get(name);
        expect(item, `${preset.id} vegCombo: ${name}`).toBeDefined();
        expect(item?.veg, `${preset.id} vegCombo ${name} must be veg`).toBe(true);
      }
    }
  });

  it('routes /play on ramyun.letsgrabbit.com to /the-ramyun-house/play', () => {
    expect(brandRoute('/play', 'the-ramyun-house')).toEqual({
      action: 'rewrite',
      to: '/the-ramyun-house/play',
    });
  });
});
