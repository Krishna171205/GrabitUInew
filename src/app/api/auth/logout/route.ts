import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  // Revoke server-side first: clearing the cookie alone leaves a copied token valid until it expires.
  // Best effort, so a dead or missing token never stops the cookies being cleared.
  const customerToken = cookieStore.get('grabbit_customer_token')?.value;
  if (customerToken) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    }).catch(() => {});
  }
  cookieStore.delete('grabbit_customer_token');
  cookieStore.delete('grabbit_staff_token');
  return NextResponse.json({ success: true });
}
