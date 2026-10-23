import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { BRAND_LOGIN, brandSlugForHost } from '@/lib/cafeSkin';
import { BottomNav, MS } from '@/components/gb/kit';

/**
 * Tab screens (Home / Explore / Orders / Profile) share the phone's bottom bar,
 * guests browse without it. The desktop top nav is applied one level up, in the
 * app layout, since every app screen needs it and not just these four.
 *
 * On a cafe's own address the tabs are Menu / Orders / Profile, these screens get a way
 * back to the cafe, and a guest is sent to sign in (they have no orders or profile to show).
 */
export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get('grabbit_customer_token')?.value;
  const h = await headers();
  const brand = brandSlugForHost(h.get('x-forwarded-host') ?? h.get('host'));
  if (brand && !token) redirect('/login');
  return (
    <>
      {brand && (
        <Link href="/" aria-label="Back to menu" className="gb-press" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: 'calc(12px + env(safe-area-inset-top)) 16px 4px', color: 'var(--gb-ink)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
          <MS name="arrow_back" size={22} color="var(--gb-ink)" />
          {BRAND_LOGIN[brand]?.name ?? 'Menu'}
        </Link>
      )}
      {children}
      {token && <BottomNav brand={!!brand} />}
    </>
  );
}
