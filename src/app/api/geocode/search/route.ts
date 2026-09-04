import { NextResponse, type NextRequest } from 'next/server';

/** Server-side proxy to Ola Maps' Autocomplete API - see reverse/route.ts for why this
 *  isn't called straight from the browser the way Nominatim was. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q');
  if (!q) {
    return NextResponse.json({ error: 'q is required' }, { status: 400 });
  }

  const apiKey = process.env.OLA_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Geocoding is not configured' }, { status: 503 });
  }

  const params = new URLSearchParams({ api_key: apiKey, input: q });
  // Biases results toward this area without excluding anything outside it - the same
  // "location helps, doesn't restrict" behaviour Ola's own docs describe for this param.
  const location = req.nextUrl.searchParams.get('location');
  if (location) params.set('location', location);

  const res = await fetch(`https://api.olamaps.io/places/v1/autocomplete?${params.toString()}`);
  if (!res.ok) {
    return NextResponse.json({ error: 'Place search failed' }, { status: res.status });
  }
  return NextResponse.json(await res.json());
}
