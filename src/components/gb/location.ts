'use client';
/** Saved delivery-area label, client-only (no saved-address backend yet). */
import { useEffect, useState } from 'react';
import { distanceKm } from './maps';

const KEY = 'grabbit_location';
const CITY_KEY = 'grabbit_location_city';
export const DEFAULT_LOCATION = 'DTU, Delhi';
const DEFAULT_CITY = 'Delhi';

// No hand-written places. "DTU, Delhi" used to sit here with a made-up point that was
// saved as if it were the customer's position and put Raydee "50 m away" for everyone
// who tapped it. Customers search for their area or use their current location.
export const SUGGESTED_LOCATIONS: LocationResult[] = [];

export function getSavedLocation(): string {
  if (typeof window === 'undefined') return DEFAULT_LOCATION;
  return window.localStorage.getItem(KEY) || DEFAULT_LOCATION;
}

export function getSavedCity(): string {
  if (typeof window === 'undefined') return DEFAULT_CITY;
  return window.localStorage.getItem(CITY_KEY) || DEFAULT_CITY;
}

export function setSavedLocation(label: string, city?: string) {
  window.localStorage.setItem(KEY, label);
  window.localStorage.setItem(CITY_KEY, city || label.split(',').pop()?.trim() || label);
}

const COORDS_KEY = 'grabbit_location_coords';

export type CoordsSource = 'gps' | 'area';

/**
 * The point behind the saved label. `gps` is the customer's own fix. `area` is the
 * centre of a place they searched for: good enough to sort cafes by, never good
 * enough to print a distance from (see distanceLabel). The default is the safe one.
 */
export function setSavedCoords(latitude: number, longitude: number, source: CoordsSource = 'area') {
  window.localStorage.setItem(
    COORDS_KEY,
    JSON.stringify({ lat: latitude, lng: longitude, ...(source === 'gps' ? { gps: true, at: Date.now() } : {}) }),
  );
}

type RawCoords = { lat: number; lng: number; gps?: boolean; at?: number };

function readRawCoords(): RawCoords | null {
  try {
    const raw = window.localStorage.getItem(COORDS_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as RawCoords;
    return Number.isFinite(v?.lat) && Number.isFinite(v?.lng) ? v : null;
  } catch {
    return null;
  }
}

export function clearSavedCoords() {
  window.localStorage.removeItem(COORDS_KEY);
}

/**
 * `approx` is set unless the point is a GPS fix. Coordinates saved before the source
 * was recorded have no known source, so they count as approximate too.
 */
export function getSavedCoords(): { lat: number; lng: number; approx?: true } | null {
  if (typeof window === 'undefined') return null;
  const v = readRawCoords();
  if (!v) return null;
  return v.gps === true ? { lat: v.lat, lng: v.lng } : { lat: v.lat, lng: v.lng, approx: true };
}

// Keeping a GPS-sourced point fresh. The point is saved once, so a customer who walks
// (or rides) away and reopens the app would otherwise keep seeing distances from where
// they used to be. Only GPS-sourced points are ever refreshed, only when permission was
// already granted (never a prompt), at most every 10 minutes, and only moved when the
// customer went about 200 m or more.
export const GPS_REFRESH_MIN_MS = 10 * 60 * 1000;
export const GPS_REFRESH_MIN_MOVE_M = 200;
export const COORDS_EVENT = 'grabbit:coords';

export function needsGpsRefresh(saved: { lat: number; lng: number; gps?: boolean; at?: number } | null, now: number): boolean {
  if (!saved || saved.gps !== true) return false;
  return saved.at == null || now - saved.at >= GPS_REFRESH_MIN_MS;
}

export function movedMetres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  return distanceKm(a, b) * 1000;
}

let refreshInFlight: Promise<boolean> | null = null;

/** Resolves true only when the saved point actually moved. Never throws, never prompts. */
export function refreshGpsCoords(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = doRefreshGpsCoords().catch(() => false).finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}

async function doRefreshGpsCoords(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('geolocation' in navigator)) return false;
  const saved = readRawCoords();
  if (!needsGpsRefresh(saved, Date.now()) || !saved) return false;
  // Ask the browser whether it would prompt; if it might, do nothing.
  const perm = await navigator.permissions?.query({ name: 'geolocation' as PermissionName }).catch(() => null);
  if (perm?.state !== 'granted') return false;
  const pos = await new Promise<GeolocationPosition | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { timeout: 8000, maximumAge: 60_000 });
  });
  if (!pos) return false;
  // The customer may have picked a place by name while this waited: that choice wins.
  const now = readRawCoords();
  if (!now || now.gps !== true) return false;
  const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
  const moved = movedMetres(now, next) >= GPS_REFRESH_MIN_MOVE_M;
  if (!moved) {
    setSavedCoords(now.lat, now.lng, 'gps'); // renews the clock only
    return false;
  }
  setSavedCoords(next.lat, next.lng, 'gps');
  try {
    const { label, city } = await reverseGeocode(next.lat, next.lng);
    setSavedLocation(label, city);
  } catch {
    // keep the old label rather than show a made-up one
  }
  window.dispatchEvent(new Event(COORDS_EVENT));
  return true;
}

/** Reverse-geocodes coords to an "area, city" label + bare city via OSM Nominatim (free, no key). */
export async function reverseGeocode(latitude: number, longitude: number): Promise<{ label: string; city: string }> {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&accept-language=en&lat=${latitude}&lon=${longitude}`);
  const data = await res.json();
  const city = data?.address?.city || data?.address?.town || data?.address?.village || DEFAULT_CITY;
  const area = data?.address?.suburb || data?.address?.neighbourhood;
  return { label: [area, city].filter(Boolean).join(', ') || `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`, city };
}

/** `lat`/`lng` are absent for a hand-curated suggestion (no search hit behind it) -
 *  present for anything Nominatim actually resolved to a point, area or street level. */
export interface LocationResult { label: string; city: string; lat?: number; lng?: number; }

/** Forward-geocodes free-text (area/street/city) to matching places via OSM Nominatim. */
export async function searchLocations(query: string): Promise<LocationResult[]> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(query)}`
  );
  const results: Array<{ address?: Record<string, string>; display_name: string; lat: string; lon: string }> = await res.json();
  const seen = new Set<string>();
  const out: LocationResult[] = [];
  for (const r of results) {
    const a = r.address || {};
    const city = a.city || a.town || a.village || DEFAULT_CITY;
    const area = a.suburb || a.neighbourhood || a.road;
    const label = [area, city].filter(Boolean).join(', ') || r.display_name;
    if (seen.has(label)) continue;
    seen.add(label);
    const lat = Number(r.lat);
    const lng = Number(r.lon);
    out.push({ label, city, ...(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}) });
  }
  return out;
}

/**
 * Reads the saved location (or the Delhi default). Acquisition is owned by the
 * LocationGate — by the time this hook runs, a location is always already saved,
 * so it never triggers a browser permission prompt on its own.
 */
export function useSavedLocation() {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [city, setCity] = useState(DEFAULT_CITY);

  useEffect(() => {
    setLocation(getSavedLocation());
    setCity(getSavedCity());
  }, []);

  return { location, city };
}

/**
 * The saved point for display, kept current: it refreshes (see refreshGpsCoords) when
 * a screen mounts and when the customer comes back to a minimised tab, and every screen
 * using it updates when the point moves.
 */
export function useSavedCoords(): { lat: number; lng: number; approx?: true } | null {
  const [me, setMe] = useState<{ lat: number; lng: number; approx?: true } | null>(null);
  useEffect(() => {
    setMe(getSavedCoords());
    const onMoved = () => setMe(getSavedCoords());
    const onVisible = () => { if (document.visibilityState === 'visible') void refreshGpsCoords(); };
    window.addEventListener(COORDS_EVENT, onMoved);
    document.addEventListener('visibilitychange', onVisible);
    void refreshGpsCoords();
    return () => {
      window.removeEventListener(COORDS_EVENT, onMoved);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return me;
}
