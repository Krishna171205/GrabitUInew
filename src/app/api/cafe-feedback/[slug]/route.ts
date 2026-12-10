import { NextResponse } from 'next/server';
import { browseCafe } from '@/lib/browseOnly';

const OMEGA = process.env.OMEGA_PUBLIC_URL || 'https://api.pepperpe.com';

/** Anonymous feedback from a browse-only cafe's page, filed in the cafe's Omega inbox. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const conf = browseCafe((await params).slug);
  if (!conf) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { rating?: number; comment?: string | null } | null;
  if (!body || !Number.isInteger(body.rating)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const r = await fetch(`${OMEGA}/public/cafe/${encodeURIComponent(conf.omegaSlug)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: body.rating, comment: body.comment ?? null }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  return new NextResponse(null, { status: r?.ok ? 204 : r?.status ?? 502 });
}
