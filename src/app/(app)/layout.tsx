/**
 * Grabbit consumer app shell. Applies the warm editorial theme (.gb-app).
 * Width is owned per-page via .gb-shell (narrow, always) or .gb-shell-wide
 * (expands on desktop), see globals.css.
 */
import { cookies, headers } from 'next/headers';
import { brandSlugForHost } from '@/lib/cafeSkin';
import { SkinScope } from '@/lib/skinContext';
import { ReviewGate } from '@/components/gb/ReviewSheet';
import { LocationGate } from '@/components/gb/LocationGate';
import { DesktopTopNav } from '@/components/gb/kit';
import { PolicyReminder } from '@/components/consent/PolicyReminder';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const signedIn = !!(await cookies()).get('grabbit_customer_token')?.value;
  // On a cafe's own address these pages wear that cafe's skin, and drop the Grabbit-wide chrome
  // (laptop top nav, the location prompt) that belongs to the main site.
  const h = await headers();
  const brand = brandSlugForHost(h.get('x-forwarded-host') ?? h.get('host'));
  return (
    <SkinScope skin={brand}>
    <div className="gb-app" data-cafe={brand ?? undefined}>
      <div style={{ minHeight: '100dvh', position: 'relative' }}>
        {/* Desktop-only (CSS-toggled at 860px). Lives here rather than in the tabs
            layout so Favourites, Offers, Notifications, Settings and Support are
            reachable on a laptop too - they had no navigation at all before. */}
        {!brand && <DesktopTopNav signedIn={signedIn} />}
        {children}
        <ReviewGate />
        {signedIn && <PolicyReminder />}
        {/* Swiggy/Zomato-style: a location must be chosen before browsing the app. */}
        {!brand && <LocationGate />}
      </div>
    </div>
    </SkinScope>
  );
}
