import { describe, expect, it } from 'vitest';
import { distanceKm } from '@/components/stay/map';
import { STAYS, stayBySlug, type StayPhoto } from './stays';

/** Every photo a stay shows: the tour, the beds and the places nearby. */
function photosOf(stay: (typeof STAYS)[number]): StayPhoto[] {
  return [
    ...(stay.photos?.cover ?? []),
    ...(stay.photos?.rooms.flatMap((room) => room.photos) ?? []),
    ...(stay.instagram?.photos ?? []),
    ...(stay.host.otherStays?.flatMap((prop) => (prop.photo ? [prop.photo] : [])) ?? []),
    ...(stay.beds?.flatMap((bed) => (bed.photo ? [bed.photo] : [])) ?? []),
    ...(stay.nearby?.flatMap((group) => group.places.flatMap((place) => (place.photo ? [place.photo] : []))) ?? []),
  ];
}

describe('stay guides', () => {
  it('gives every stay its own URL-safe slug', () => {
    const slugs = STAYS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it('finds a stay by its slug, and nothing for an unknown one', () => {
    for (const stay of STAYS) expect(stayBySlug(stay.slug)).toBe(stay);
    expect(stayBySlug('no-such-stay')).toBeUndefined();
  });

  it('has house rules in every group', () => {
    for (const stay of STAYS) {
      expect(stay.rules.length).toBeGreaterThan(0);
      for (const group of stay.rules) expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it('links every nearby place to a map over https', () => {
    for (const stay of STAYS)
      for (const group of stay.nearby ?? [])
        for (const place of group.places) expect(place.maps).toMatch(/^https:\/\//);
  });

  it('serves every photo over https, with its size', () => {
    for (const stay of STAYS)
      for (const photo of photosOf(stay)) {
        expect(photo.src).toMatch(/^https:\/\//);
        expect(photo.w).toBeGreaterThan(0);
        expect(photo.h).toBeGreaterThan(0);
      }
  });

  it('credits every photo of a place: its Commons page, its author and an open licence', () => {
    for (const stay of STAYS)
      for (const group of stay.nearby ?? [])
        for (const place of group.places) {
          if (!place.photo) continue;
          expect(place.photo.credit.author).not.toBe('');
          // The footer says "via Wikimedia Commons" for every one.
          expect(place.photo.credit.url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
          // Reusable with credit: no NonCommercial or NoDerivatives.
          expect(place.photo.credit.license).toMatch(/^(?:CC BY(?:-SA)? \d\.\d|CC0|Public domain)$/);
        }
  });

  it('says on the photo when a photo is not of the place itself, in a line that fits a card', () => {
    for (const stay of STAYS)
      for (const group of stay.nearby ?? [])
        for (const place of group.places) {
          const caption = place.photo?.caption;
          if (caption === undefined) continue;
          expect(caption.trim()).not.toBe('');
          expect(caption.length).toBeLessThanOrEqual(34);
        }
  });

  it('has the cover photos in the photo tour, which opens on them', () => {
    for (const stay of STAYS) {
      if (!stay.photos) continue;
      const tour = new Set(stay.photos.rooms.flatMap((room) => room.photos.map((photo) => photo.src)));
      expect(stay.photos.cover.length).toBeGreaterThan(0);
      for (const photo of stay.photos.cover) expect(tour.has(photo.src)).toBe(true);
    }
  });

  it('previews only amenities that are in the full list', () => {
    for (const stay of STAYS) {
      if (!stay.amenities) continue;
      const names = stay.amenities.groups.flatMap((group) => group.items.map((item) => item.name));
      expect(new Set(stay.amenities.preview).size).toBe(stay.amenities.preview.length);
      for (const name of stay.amenities.preview) expect(names).toContain(name);
    }
  });

  it('puts every point on the map near the home, latitude first', () => {
    for (const stay of STAYS) {
      if (!stay.location) continue;
      const home = stay.location.at;
      const points = [
        ...(stay.location.pins ?? []).map((pin) => pin.at),
        ...(stay.nearby ?? []).flatMap((group) => group.places.flatMap((place) => (place.at ? [place.at] : []))),
      ];
      expect(Math.abs(home[0])).toBeLessThanOrEqual(90);
      expect(Math.abs(home[1])).toBeLessThanOrEqual(180);
      // A swapped pair, or a slip of a digit, lands far outside the city.
      for (const at of points) expect(distanceKm(home, at)).toBeLessThan(60);
    }
  });

  it('gives each group of places its own topic, which names its part of the page', () => {
    for (const stay of STAYS) {
      const topics = (stay.nearby ?? []).map((group) => group.topic);
      expect(new Set(topics).size).toBe(topics.length);
    }
  });

  it('says how far every nearby place is, or where it is', () => {
    for (const stay of STAYS)
      for (const group of stay.nearby ?? [])
        for (const place of group.places) expect(Boolean(place.at && stay.location) || Boolean(place.distance)).toBe(true);
  });

  it('uses https links and valid ratings for reviews and Instagram', () => {
    for (const stay of STAYS) {
      if (stay.reviews) {
        expect(stay.reviews.rating).toBeGreaterThanOrEqual(0);
        expect(stay.reviews.rating).toBeLessThanOrEqual(5);
        expect(stay.reviews.count).toBeGreaterThanOrEqual(0);
        expect(stay.reviews.url).toMatch(/^https:\/\//);
        if (stay.reviews.writeUrl) expect(stay.reviews.writeUrl).toMatch(/^https:\/\//);
      }
      if (stay.instagram) {
        expect(stay.instagram.handle.trim()).not.toBe('');
        expect(stay.instagram.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('uses safe links and non-empty fields for other properties by the same host', () => {
    for (const stay of STAYS) {
      if (stay.host.profileUrl) expect(stay.host.profileUrl).toMatch(/^https:\/\//);
      for (const prop of stay.host.otherStays ?? []) {
        expect(prop.name.trim()).not.toBe('');
        expect(prop.area.trim()).not.toBe('');
        expect(prop.url).toMatch(/^(?:https:\/\/|\/stay\/[a-z0-9]+(?:-[a-z0-9]+)*$)/);
      }
    }
  });
});
