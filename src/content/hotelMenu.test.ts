import { describe, expect, it } from 'vitest';
import { HOTELS } from './hotels';
import type { HotelDish, HotelMenu } from './hotelMenu';

const menus: HotelMenu[] = HOTELS.flatMap((hotel) => (hotel.menu ? [hotel.menu] : []));
const dishesOf = (menu: HotelMenu): HotelDish[] => menu.sections.flatMap((section) => section.dishes);

describe('in-room menus', () => {
  it('are there to order from', () => {
    expect(menus.length).toBeGreaterThan(0);
    for (const menu of menus) for (const section of menu.sections) expect(section.dishes.length).toBeGreaterThan(0);
  });

  it('give every dish an id of its own across the menu, which keys the cart', () => {
    for (const menu of menus) {
      const ids = dishesOf(menu).map((dish) => dish.id);
      expect(new Set(ids).size).toBe(ids.length);
      // The cart joins a dish and its pick with "|".
      for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('anchor each section by a URL-safe id of its own', () => {
    for (const menu of menus) {
      const ids = menu.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('price every dish in whole rupees', () => {
    for (const menu of menus)
      for (const dish of dishesOf(menu)) {
        expect(Number.isInteger(dish.price)).toBe(true);
        expect(dish.price).toBeGreaterThan(0);
        expect(dish.price).toBeLessThan(10_000);
      }
  });

  it('pick favourites from the menu, each once', () => {
    for (const menu of menus) {
      const ids = new Set(dishesOf(menu).map((dish) => dish.id));
      expect(new Set(menu.picks).size).toBe(menu.picks.length);
      for (const id of menu.picks) expect(ids.has(id)).toBe(true);
    }
  });

  it('give a dish with a pick at least two different options', () => {
    for (const menu of menus)
      for (const dish of dishesOf(menu)) {
        if (!dish.choice) continue;
        expect(dish.choice.label.trim()).not.toBe('');
        expect(dish.choice.options.length).toBeGreaterThanOrEqual(2);
        expect(new Set(dish.choice.options).size).toBe(dish.choice.options.length);
        for (const option of dish.choice.options) expect(option).not.toContain('|');
      }
  });

  it('quote the time to the door as a range, and GST at one of its rates for food', () => {
    for (const menu of menus) {
      expect(menu.eta[0]).toBeGreaterThan(0);
      expect(menu.eta[1]).toBeGreaterThan(menu.eta[0]);
      // Restaurant service is 5%, or 18% in a hotel with rooms over ₹7,500 a night.
      expect([0.05, 0.18]).toContain(menu.tax.rate);
    }
  });

  it('keep the notes for the kitchen short and different', () => {
    for (const menu of menus) {
      expect(new Set(menu.notes).size).toBe(menu.notes.length);
      for (const note of menu.notes) expect(note.length).toBeLessThanOrEqual(24);
    }
  });

  it('serve every dish photo over https, with its size and no tracking parameters', () => {
    for (const menu of menus)
      for (const dish of dishesOf(menu)) {
        if (!dish.photo) continue;
        expect(dish.photo.src).toMatch(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\//);
        expect(dish.photo.src).not.toMatch(/[?&]utm_/);
        expect(dish.photo.w).toBeGreaterThan(0);
        expect(dish.photo.h).toBeGreaterThan(0);
      }
  });

  it('credit every dish photo: its own page, its author and an open licence', () => {
    for (const menu of menus)
      for (const dish of dishesOf(menu)) {
        if (!dish.photo) continue;
        expect(dish.photo.credit.author.trim()).not.toBe('');
        expect(dish.photo.credit.url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
        expect(dish.photo.credit.license).toMatch(/^(?:CC BY(?:-SA)? \d\.\d|CC0|Public domain)$/);
      }
  });

  it('use each photo for one dish only', () => {
    for (const menu of menus) {
      const photos = dishesOf(menu).flatMap((dish) => (dish.photo ? [dish.photo.src] : []));
      expect(new Set(photos).size).toBe(photos.length);
    }
  });
});
