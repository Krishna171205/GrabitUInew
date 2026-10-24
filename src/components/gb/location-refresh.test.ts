import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GPS_REFRESH_MIN_MOVE_M, GPS_REFRESH_MIN_MS, getSavedCoords, movedMetres, needsGpsRefresh,
  refreshGpsCoords, setSavedCoords, setSavedLocation, getSavedLocation,
} from './location';

const NOW = 1_800_000_000_000;

describe('needsGpsRefresh', () => {
  it('neverForAnAreaPickOrNothingSaved', () => {
    expect(needsGpsRefresh(null, NOW)).toBe(false);
    expect(needsGpsRefresh({ lat: 1, lng: 1 }, NOW)).toBe(false);
  });
  it('notBeforeTheThrottleWindowIsUp', () => {
    expect(needsGpsRefresh({ lat: 1, lng: 1, gps: true, at: NOW - GPS_REFRESH_MIN_MS + 1000 }, NOW)).toBe(false);
  });
  it('dueOnceTheWindowIsUpOrTheTimeIsUnknown', () => {
    expect(needsGpsRefresh({ lat: 1, lng: 1, gps: true, at: NOW - GPS_REFRESH_MIN_MS }, NOW)).toBe(true);
    expect(needsGpsRefresh({ lat: 1, lng: 1, gps: true }, NOW)).toBe(true);
  });
});

describe('movedMetres', () => {
  it('isZeroForTheSamePointAndRoughlyRightForOneDegreeOfLatitude', () => {
    expect(movedMetres({ lat: 28.7, lng: 77.1 }, { lat: 28.7, lng: 77.1 })).toBe(0);
    expect(Math.round(movedMetres({ lat: 28, lng: 77 }, { lat: 29, lng: 77 }) / 1000)).toBe(111);
  });
});

describe('refreshGpsCoords', () => {
  let store: Map<string, string>;
  let getCurrentPosition: ReturnType<typeof vi.fn>;
  let dispatched: string[];
  const grant = (state: string) => ({ query: vi.fn().mockResolvedValue({ state }) });
  const fix = (lat: number, lng: number) =>
    getCurrentPosition.mockImplementation((ok: (p: unknown) => void) => ok({ coords: { latitude: lat, longitude: lng } }));
  const setNavigator = (permissions: unknown) =>
    Object.defineProperty(globalThis, 'navigator', { value: { geolocation: { getCurrentPosition }, permissions }, configurable: true });
  const saveOldGps = () => {
    vi.setSystemTime(NOW - GPS_REFRESH_MIN_MS - 1);
    setSavedCoords(28.7, 77.1, 'gps');
    vi.setSystemTime(NOW);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    store = new Map();
    dispatched = [];
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
      dispatchEvent: (e: { type: string }) => { dispatched.push(e.type); return true; },
    };
    (globalThis as unknown as { Event: unknown }).Event = class { constructor(public type: string) {} };
    getCurrentPosition = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    setNavigator(grant('granted'));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('movesTheSavedPointAndTellsTheScreenWhenTheCustomerWalkedFarEnough', async () => {
    saveOldGps();
    fix(28.75, 77.1); // about 5.5 km north
    expect(await refreshGpsCoords()).toBe(true);
    expect(getSavedCoords()).toEqual({ lat: 28.75, lng: 77.1 });
    expect(dispatched).toContain('grabbit:coords');
  });

  it('keepsThePointButRenewsTheClockWhenTheMoveIsSmall', async () => {
    saveOldGps();
    fix(28.7005, 77.1); // about 55 m
    expect(movedMetres({ lat: 28.7, lng: 77.1 }, { lat: 28.7005, lng: 77.1 })).toBeLessThan(GPS_REFRESH_MIN_MOVE_M);
    expect(await refreshGpsCoords()).toBe(false);
    expect(getSavedCoords()).toEqual({ lat: 28.7, lng: 77.1 });
    expect(JSON.parse(store.get('grabbit_location_coords')!).at).toBe(NOW);
    expect(dispatched).toEqual([]);
  });

  it('isThrottled', async () => {
    saveOldGps();
    fix(28.75, 77.1);
    await refreshGpsCoords();
    getCurrentPosition.mockClear();
    expect(await refreshGpsCoords()).toBe(false);
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('neverAsksForPermission', async () => {
    saveOldGps();
    fix(28.75, 77.1);
    for (const p of [grant('prompt'), grant('denied'), undefined]) {
      setNavigator(p);
      expect(await refreshGpsCoords()).toBe(false);
    }
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('leavesAnAreaPickAlone', async () => {
    setSavedCoords(28.7, 77.1, 'area');
    fix(28.75, 77.1);
    expect(await refreshGpsCoords()).toBe(false);
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('keepsTheOldPointQuietlyWhenThereIsNoFix', async () => {
    saveOldGps();
    getCurrentPosition.mockImplementation((_ok: unknown, err: () => void) => err());
    expect(await refreshGpsCoords()).toBe(false);
    expect(getSavedCoords()).toEqual({ lat: 28.7, lng: 77.1 });
  });

  it('doesNotOverwriteAPlaceTheCustomerPickedWhileItWaited', async () => {
    saveOldGps();
    getCurrentPosition.mockImplementation((ok: (p: unknown) => void) => {
      setSavedCoords(28.9, 77.3, 'area'); // customer picked an area meanwhile
      ok({ coords: { latitude: 28.75, longitude: 77.1 } });
    });
    expect(await refreshGpsCoords()).toBe(false);
    expect(getSavedCoords()).toEqual({ lat: 28.9, lng: 77.3, approx: true });
  });

  it('keepsTheOldLabelWhenTheAddressLookupFails', async () => {
    saveOldGps();
    setSavedLocation('Rohini, Delhi', 'Delhi');
    fix(28.75, 77.1);
    await refreshGpsCoords();
    expect(getSavedLocation()).toBe('Rohini, Delhi');
  });
});
