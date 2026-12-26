import { describe, expect, it } from 'vitest';
import { distanceKm } from '@/components/stay/map';
import { toMinutes, type HotelHours } from '@/lib/hotel/hours';
import { HOTELS, hotelBySlug, type Hotel, type HotelPlace } from './hotels';

/** Every place a hotel's guide shows: the groups nearby and the ones under Help. */
const placesOf = (hotel: Hotel): HotelPlace[] => [
  ...hotel.nearby.flatMap((group) => group.places),
  ...hotel.help.places,
];

/** Every photo the guide shows of a place, a service, a restaurant, a request or settling in. */
const photosOf = (hotel: Hotel) =>
  [...placesOf(hotel), ...hotel.services, ...hotel.dining, ...hotel.requests, ...hotel.settle].flatMap((thing) =>
    thing.photo ? [thing.photo] : [],
  );

/** Every set of opening hours the guide works out "open now" from. */
const hoursOf = (hotel: Hotel): HotelHours[] => [
  ...(hotel.breakfast ? [hotel.breakfast.hours] : []),
  ...hotel.dining.flatMap((outlet) => outlet.hours.map((h) => h.open)),
  ...[...hotel.services, ...hotel.room].flatMap((item) => (item.open ? [item.open] : [])),
  ...(hotel.menu?.sections.map((section) => section.hours) ?? []),
];

/** The pages of a hotel's guide, under /hotel/<slug>/: '' is its home. */
const PAGES = ['', 'dining', 'cart', 'requests', 'nearby'];

describe('hotel guides', () => {
  it('gives every hotel its own URL-safe slug', () => {
    const slugs = HOTELS.map((h) => h.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it('finds a hotel by its slug, and nothing for an unknown one', () => {
    for (const hotel of HOTELS) expect(hotelBySlug(hotel.slug)).toBe(hotel);
    expect(hotelBySlug('no-such-hotel')).toBeUndefined();
  });

  it('has the times, the front desk and every section a guest looks for', () => {
    for (const hotel of HOTELS) {
      expect(hotel.checkIn.time.trim()).not.toBe('');
      expect(hotel.checkOut.time.trim()).not.toBe('');
      expect(hotel.frontDesk.dial.trim()).not.toBe('');
      for (const list of [
        hotel.arrive.gettingHere,
        hotel.arrive.atCheckIn,
        hotel.room,
        hotel.dining,
        hotel.services,
        hotel.rules,
        hotel.tips,
        hotel.checkout,
        hotel.help.lines,
      ])
        expect(list.length).toBeGreaterThan(0);
    }
  });

  it('names each room-phone extension once, with something to press', () => {
    for (const hotel of HOTELS) {
      const labels = hotel.dial.map((d) => d.label);
      expect(new Set(labels).size).toBe(labels.length);
      for (const d of hotel.dial) expect(d.ext.trim()).not.toBe('');
    }
  });

  it('gives each item in a list its own title, which keys it on the page', () => {
    for (const hotel of HOTELS)
      for (const list of [hotel.arrive.gettingHere, hotel.arrive.atCheckIn, hotel.room, hotel.services, hotel.rules, hotel.tips, hotel.checkout]) {
        const titles = list.map((item) => item.title);
        expect(new Set(titles).size).toBe(titles.length);
      }
  });

  it('dials helplines as numbers', () => {
    for (const hotel of HOTELS) {
      const numbers = hotel.help.lines.map((line) => line.number);
      expect(new Set(numbers).size).toBe(numbers.length);
      for (const number of numbers) expect(number).toMatch(/^\d{3,12}$/);
    }
  });

  it('links every place to a map over https', () => {
    for (const hotel of HOTELS) for (const place of placesOf(hotel)) expect(place.maps).toMatch(/^https:\/\//);
  });

  it('serves every photo over https, with its size and no tracking parameters', () => {
    for (const hotel of HOTELS)
      for (const photo of photosOf(hotel)) {
        expect(photo.src).toMatch(/^https:\/\//);
        expect(photo.src).not.toMatch(/[?&]utm_/);
        expect(photo.w).toBeGreaterThan(0);
        expect(photo.h).toBeGreaterThan(0);
      }
  });

  it('credits every photo: its own page, its author and an open licence', () => {
    for (const hotel of HOTELS)
      for (const photo of photosOf(hotel)) {
        expect(photo.credit.author.trim()).not.toBe('');
        expect(photo.credit.url).toMatch(
          /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|www\.flickr\.com\/photos\/[^/]+\/\d+$)/,
        );
        // Reusable with credit: no NonCommercial or NoDerivatives.
        expect(photo.credit.license).toMatch(/^(?:CC BY(?:-SA)? \d\.\d|CC0|Public domain)$/);
      }
  });

  it('says on the photo when a photo is not of the place itself, in a line that fits a card', () => {
    for (const hotel of HOTELS)
      for (const photo of photosOf(hotel)) {
        const caption = photo.caption;
        if (caption === undefined) continue;
        expect(caption.trim()).not.toBe('');
        expect(caption.length).toBeLessThanOrEqual(34);
      }
  });

  it('puts every point on the map near the hotel, latitude first', () => {
    for (const hotel of HOTELS) {
      const home = hotel.location.at;
      const points = [
        ...(hotel.location.pins ?? []).map((pin) => pin.at),
        ...placesOf(hotel).flatMap((place) => (place.at ? [place.at] : [])),
      ];
      expect(Math.abs(home[0])).toBeLessThanOrEqual(90);
      expect(Math.abs(home[1])).toBeLessThanOrEqual(180);
      // A swapped pair, or a slip of a digit, lands far outside the city.
      for (const at of points) expect(distanceKm(home, at)).toBeLessThan(60);
    }
  });

  it('keeps the walkable groups walkable and the trips further out', () => {
    for (const hotel of HOTELS)
      for (const group of hotel.nearby) {
        if (group.topic === 'trips') continue;
        for (const place of group.places) if (place.at) expect(distanceKm(hotel.location.at, place.at)).toBeLessThan(3.5);
      }
  });

  it('gives each group of places its own topic, which names its part of the page', () => {
    for (const hotel of HOTELS) {
      const topics = hotel.nearby.map((group) => group.topic);
      expect(new Set(topics).size).toBe(topics.length);
    }
  });

  it('says how far every place is, or where it is', () => {
    for (const hotel of HOTELS)
      for (const place of placesOf(hotel)) expect(Boolean(place.at) || Boolean(place.distance)).toBe(true);
  });

  it('backs its city facts with https sources', () => {
    for (const hotel of HOTELS) {
      expect(hotel.sources.length).toBeGreaterThan(0);
      for (const source of hotel.sources) {
        expect(source.url).toMatch(/^https:\/\//);
        expect(source.for.trim()).not.toBe('');
      }
    }
  });

  it('keeps its clock in a real time zone, and every opening time as 24-hour HH:MM', () => {
    for (const hotel of HOTELS) {
      expect(() => new Intl.DateTimeFormat('en-GB', { timeZone: hotel.timeZone })).not.toThrow();
      if (hotel.checkOut.at) expect(() => toMinutes(hotel.checkOut.at ?? '')).not.toThrow();
      for (const hours of hoursOf(hotel)) {
        if (hours === 'always') continue;
        expect(hours.length).toBeGreaterThan(0);
        for (const window of hours)
          for (const time of [window.from, window.to]) {
            expect(time).toMatch(/^\d{2}:\d{2}$/);
            expect(() => toMinutes(time)).not.toThrow();
          }
      }
    }
  });

  it('lists the first things to do once each, and sends each one somewhere real', () => {
    for (const hotel of HOTELS) {
      const ids = hotel.settle.map((item) => item.id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      const requests = new Set(hotel.requests.map((type) => type.id));
      for (const { action } of hotel.settle) {
        if (!action) continue;
        expect(action.label.trim()).not.toBe('');
        if ('request' in action) expect(requests.has(action.request)).toBe(true);
        if ('copy' in action) expect(action.copy.trim()).not.toBe('');
        if ('href' in action) {
          const [page, anchor] = action.href.split('#');
          expect(PAGES).toContain(page);
          if (page === 'dining' && anchor) expect(hotel.menu?.sections.some((section) => section.id === anchor)).toBe(true);
        }
      }
    }
  });

  it('lets guests ask for things by id, each going to a team with a way to say what is needed', () => {
    for (const hotel of HOTELS) {
      const ids = hotel.requests.map((type) => type.id);
      const labels = hotel.requests.map((type) => type.label);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(labels).size).toBe(labels.length);
      for (const type of hotel.requests) {
        expect(type.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
        expect(type.team.trim()).not.toBe('');
        const ask = type.ask;
        if (ask.kind === 'count') {
          expect(ask.max).toBeGreaterThanOrEqual(1);
          for (const noun of ask.noun) expect(noun.trim()).not.toBe('');
        }
        if (ask.kind === 'pick') {
          expect(ask.options.length).toBeGreaterThanOrEqual(2);
          expect(new Set(ask.options).size).toBe(ask.options.length);
        }
        if (type.steps) {
          expect(type.steps.length).toBeGreaterThanOrEqual(2);
          expect(new Set(type.steps).size).toBe(type.steps.length);
        }
      }
    }
  });

  it('fills whole rows of four with the quick requests', () => {
    for (const hotel of HOTELS) {
      const quick = hotel.requests.filter((type) => type.quick).length;
      expect(quick).toBeGreaterThan(0);
      expect(quick % 4).toBe(0);
    }
  });

  it('links services and room items only to requests that exist', () => {
    for (const hotel of HOTELS) {
      const ids = new Set(hotel.requests.map((type) => type.id));
      for (const item of [...hotel.services, ...hotel.room]) if (item.request) expect(ids.has(item.request)).toBe(true);
    }
  });

  it('lists in-room dining among the restaurants exactly when it has a menu', () => {
    for (const hotel of HOTELS) expect(hotel.dining.filter((outlet) => outlet.menu)).toHaveLength(hotel.menu ? 1 : 0);
  });

  it('gives every service a photo, each a different one, said to be an example unless it is the hotel’s own', () => {
    for (const hotel of HOTELS) {
      const photos = hotel.services.map((item) => item.photo);
      for (const photo of photos) expect(photo?.caption ?? (hotel.mock ? undefined : '')).toBeDefined();
      expect(new Set(photos.map((photo) => photo?.src)).size).toBe(photos.length);
    }
  });

  it('pictures its restaurants and breakfast only with dishes on its menu that have a photo', () => {
    for (const hotel of HOTELS) {
      const dishes = hotel.menu?.sections.flatMap((section) => section.dishes) ?? [];
      for (const id of [...hotel.dining.map((outlet) => outlet.dish), hotel.breakfast?.dish]) {
        if (id === undefined) continue;
        expect(dishes.find((dish) => dish.id === id)?.photo).toBeDefined();
      }
    }
  });
});
