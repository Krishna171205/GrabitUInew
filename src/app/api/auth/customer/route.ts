import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { apiFetch } from '@/lib/api';

export async function POST(req: NextRequest) {
  const body = await req.json();
  let apiRes: Response;
  try {
    // 20s rather than the module default: this is a login, and someone watching a dead
    // spinner retypes the code and burns an attempt against the send cap.
    apiRes = await apiFetch('/api/grabit/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeoutMs: 20_000,
    });
  } catch {
    // No response at all: timed out, refused, DNS. Letting this throw would hand the
    // browser Next's HTML error page where the caller is doing res.json().
    return NextResponse.json({ error: 'Could not reach the server' }, { status: 504 });
  }
  const data = await apiRes.json();
  if (!apiRes.ok) return NextResponse.json(data, { status: apiRes.status });

  const cookieStore = await cookies();
  cookieStore.set('grabbit_customer_token', data.token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
    secure: process.env.NODE_ENV === 'production'
  });
  return NextResponse.json({ customer: data.customer });
}
