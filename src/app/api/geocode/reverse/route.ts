import { NextResponse, type NextRequest } from 'next/server';

/**
 * Server-side proxy to Ola Maps' Reverse Geocode API (api.olamaps.io/places/v1/reverse-geocode).
 * The key is a paid credential (Ola's prepaid-credit billing), so it stays server-only -
 * `delivery.ts` used to call Nominatim directly from the browser because that needs no key
 * at all; this replaces it, not the pattern of calling straight from the client.
 */
export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lng = req.nextUrl.searchParams.get('lng');
  if (!lat || !lng) {
    return NextResponse.json({ error: 'lat and lng are required' }, { status: 400 });
  }

  const apiKey = process.env.OLA_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Geocoding is not configured' }, { status: 503 });
  }

  const url = `https://api.olamaps.io/places/v1/reverse-geocode?api_key=${encodeURIComponent(apiKey)}&latlng=${encodeURIComponent(`${lat},${lng}`)}`;
  const res = await fetch(url);
  if (!res.ok) {
    return NextResponse.json({ error: 'Reverse geocode failed' }, { status: res.status });
  }
  return NextResponse.json(await res.json());
}
