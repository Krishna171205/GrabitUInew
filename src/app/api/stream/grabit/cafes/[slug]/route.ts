import { NextResponse, type NextRequest } from 'next/server';
import { upstreamPath } from '@/lib/upstream-path';
import { MOCKS_ALLOWED } from '@/lib/mockMode';

// Long-lived SSE passthrough for cafe-config changes (delivery/COD toggles, Omega
// menu-push). Public, unlike the order streams: a storefront visitor has no session
// to authenticate, and nothing in this stream is sensitive - it only ever means
// "refetch /menu/{slug}, something about this cafe changed". Same shape as
// api/stream/grabit/orders/order/[orderId]/route.ts otherwise.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const slug = upstreamPath([(await params).slug]);
  if (slug === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Developing without the API: an idle stream, so the page doesn't keep reconnecting. Never in production.
  if (!process.env.NEXT_PUBLIC_API_URL && MOCKS_ALLOWED) {
    const encoder = new TextEncoder();
    let keepAlive: ReturnType<typeof setInterval> | null = null;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(': mock stream\n\n'));
        keepAlive = setInterval(() => {
          try { controller.enqueue(encoder.encode(': ping\n\n')); } catch {}
        }, 25_000);
        req.signal.addEventListener('abort', () => {
          if (keepAlive) clearInterval(keepAlive);
          try { controller.close(); } catch {}
        });
      },
      cancel() {
        if (keepAlive) clearInterval(keepAlive);
      },
    });
    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  const headers: Record<string, string> = { Accept: 'text/event-stream' };
  const lastEventId = req.headers.get('last-event-id');
  if (lastEventId) headers['Last-Event-ID'] = lastEventId;

  // Backend can be mid-restart (deploy) when a live SSE connection is open; fetch()
  // throws TypeError in that case rather than resolving, so this needs its own catch -
  // the client's EventSource reconnects on its own regardless.
  let upstream: Response;
  try {
    upstream = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/grabit/cafes/${slug}/stream`,
      { headers, cache: 'no-store' },
    );
  } catch {
    return NextResponse.json({ error: 'Stream unavailable' }, { status: 503 });
  }

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: 'Stream unavailable' }, { status: upstream.status });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
