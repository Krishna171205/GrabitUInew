import { describe, expect, it } from 'vitest';
import { distanceKm } from '@/components/stay/map';
import { HOTELS, hotelBySlug, type Hotel, type HotelPlace } from './hotels';

/** Every place a hotel's guide shows: the groups nearby and the ones under Help. */
const placesOf = (hotel: Hotel): HotelPlace[] => [
  ...hotel.nearby.flatMap((group) => group.places),
  ...hotel.help.places,
];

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
      for (const place of placesOf(hotel)) {
        if (!place.photo) continue;
        expect(place.photo.src).toMatch(/^https:\/\//);
        expect(place.photo.src).not.toMatch(/[?&]utm_/);
        expect(place.photo.w).toBeGreaterThan(0);
        expect(place.photo.h).toBeGreaterThan(0);
      }
  });

  it('credits every photo: its own page, its author and an open licence', () => {
    for (const hotel of HOTELS)
      for (const place of placesOf(hotel)) {
        if (!place.photo) continue;
        expect(place.photo.credit.author.trim()).not.toBe('');
        expect(place.photo.credit.url).toMatch(
          /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|www\.flickr\.com\/photos\/[^/]+\/\d+$)/,
        );
        // Reusable with credit: no NonCommercial or NoDerivatives.
        expect(place.photo.credit.license).toMatch(/^(?:CC BY(?:-SA)? \d\.\d|CC0|Public domain)$/);
      }
  });

  it('says on the photo when a photo is not of the place itself, in a line that fits a card', () => {
    for (const hotel of HOTELS)
      for (const place of placesOf(hotel)) {
        const caption = place.photo?.caption;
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
});
