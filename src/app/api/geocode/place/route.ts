import { NextResponse, type NextRequest } from 'next/server';

/**
 * Server-side proxy to Ola Maps' Place Details API. Autocomplete predictions carry a
 * place_id, and (like the Google-shaped API it mirrors) may or may not include the
 * coordinates inline - this resolves them for the one prediction the customer actually
 * picked, not every row in the dropdown.
 */
export async function GET(req: NextRequest) {
  const placeId = req.nextUrl.searchParams.get('place_id');
  if (!placeId) {
    return NextResponse.json({ error: 'place_id is required' }, { status: 400 });
  }

  const apiKey = process.env.OLA_MAPS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Geocoding is not configured' }, { status: 503 });
  }

  const url = `https://api.olamaps.io/places/v1/details?api_key=${encodeURIComponent(apiKey)}&place_id=${encodeURIComponent(placeId)}`;
  const res = await fetch(url);
  if (!res.ok) {
    return NextResponse.json({ error: 'Place details failed' }, { status: res.status });
  }
  return NextResponse.json(await res.json());
}
