import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { menuCacheTag } from '@/lib/menuCache';

// Called server-to-server by the Grabit API right after an Omega menu push lands, so a
// reordered or edited menu shows at once instead of when the 5-minute page cache expires.
// Guarded by the same INTERNAL_SECRET the API already shares with this app.

function sameSecret(given: string | null, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!sameSecret(req.headers.get('x-internal-secret'), process.env.INTERNAL_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const slug = typeof body?.slug === 'string' ? body.slug : '';
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) {
    return NextResponse.json({ error: 'Invalid slug' }, { status: 400 });
  }
  revalidateTag(menuCacheTag(slug));
  return NextResponse.json({ revalidated: true });
}
