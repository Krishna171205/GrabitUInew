import type { LatLng } from '@/content/stays';
import type { HotelPlace } from '@/content/hotels';
import { distanceKm, formatKm } from '@/components/stay/map';

/** Straight-line distances this short are given as a walk; anything further, in km. */
const WALK_KM = 1.6;

/**
 * How far a place is: "12 min walk" close by, "4.2 km" further. A walk is the straight line
 * stretched by a third for the streets, at an easy 4.5 km an hour, so it is only a guide.
 */
export function awayFrom(from: LatLng, place: HotelPlace): string | undefined {
  if (!place.at) return place.distance;
  const km = distanceKm(from, place.at);
  if (km > WALK_KM) return formatKm(km);
  return `${Math.max(1, Math.round(((km * 1.3) / 4.5) * 60))} min walk`;
}
