import { beforeEach, describe, expect, it } from 'vitest';
import { SUGGESTED_LOCATIONS, clearSavedCoords, getSavedCoords, setSavedCoords } from './location';

function stubStorage() {
  const store = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  };
  return store;
}

describe('saved coordinates', () => {
  let store: Map<string, string>;
  beforeEach(() => { store = stubStorage(); });

  it('aGpsFixIsExact', () => {
    setSavedCoords(28.7, 77.1, 'gps');
    expect(getSavedCoords()).toEqual({ lat: 28.7, lng: 77.1 });
  });

  it('anAreaPickIsMarkedApproximate', () => {
    setSavedCoords(28.7, 77.1, 'area');
    expect(getSavedCoords()).toEqual({ lat: 28.7, lng: 77.1, approx: true });
  });

  it('theDefaultSourceIsTheSafeOne', () => {
    setSavedCoords(28.7, 77.1);
    expect(getSavedCoords()?.approx).toBe(true);
  });

  it('coordinatesSavedBeforeThisFixHaveNoKnownSourceSoCountAsApproximate', () => {
    store.set('grabbit_location_coords', JSON.stringify({ lat: 28.75, lng: 77.1177 }));
    expect(getSavedCoords()).toEqual({ lat: 28.75, lng: 77.1177, approx: true });
  });

  it('clearRemovesThem', () => {
    setSavedCoords(28.7, 77.1, 'gps');
    clearSavedCoords();
    expect(getSavedCoords()).toBeNull();
  });
});

describe('suggested locations', () => {
  it('thePickerOffersNoHandWrittenPlaces', () => {
    // "DTU, Delhi" used to sit here with a made-up point; customers search or use GPS instead.
    expect(SUGGESTED_LOCATIONS).toEqual([]);
  });
});
