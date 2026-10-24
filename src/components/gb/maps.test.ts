import { describe, expect, it } from 'vitest';
import { distanceLabel } from './maps';

const cafe = { name: 'Raydee', latitude: 28.749606, longitude: 77.11814 };

describe('distanceLabel', () => {
  it('showsNothingWithoutAFixOrAPin', () => {
    expect(distanceLabel(cafe, null)).toBeNull();
    expect(distanceLabel({ name: 'No pin' }, { lat: 28.75, lng: 77.1177 })).toBeNull();
  });

  it('showsNothingWhenThePointIsAnAreaNotAGpsFix', () => {
    // 61 m from the cafe: it used to read "50 m away" for anyone who picked the area.
    expect(distanceLabel(cafe, { lat: 28.75, lng: 77.1177, approx: true })).toBeNull();
  });

  it('doesNotPromiseUnder100mPrecision', () => {
    expect(distanceLabel(cafe, { lat: 28.75, lng: 77.1177 })).toBe('Under 100 m away');
  });

  it('roundsBetween100mAndOneKmToTheNearest50m', () => {
    // about 270 m east of the cafe
    expect(distanceLabel(cafe, { lat: 28.749606, lng: 77.1154 })).toBe('250 m away');
  });

  it('usesKilometresFromOneKmUp', () => {
    expect(distanceLabel(cafe, { lat: 28.731205, lng: 77.109249 })).toBe('2.2 km away');
  });
});
