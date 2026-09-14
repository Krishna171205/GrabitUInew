import type { Metadata } from 'next';
import LandingNav from '@/components/landing/LandingNav';
import LandingFooter from '@/components/landing/LandingFooter';
import { type RealCafe } from '@/components/gb/cards';
import { SITE_URL, canonicalUrl, cafeSchema, breadcrumbList, type CafeSeoInput } from '@/lib/seo';
import CafeListing from './CafeListing';

export const metadata: Metadata = {
  title: 'Cafes on Grabbit | LetsGrabbit — Cafe Pre-order Platform',
  description: 'Browse every cafe on Grabbit, see their menus, hours and location, and order ahead.',
  alternates: { canonical: `${SITE_URL}/cafes` },
  robots: { index: true, follow: true },
};

async function getCafes(): Promise<RealCafe[]> {
  // Without this guard, a missing NEXT_PUBLIC_API_URL produces the malformed URL
  // "undefined/api/grabit/cafes". A real absolute URL that never responds is bounded by
  // the AbortSignal below - but Next's own fetch instrumentation for `next: {revalidate}`
  // does not honor that signal for a malformed URL during `next build`'s static
  // generation: the promise never settles at all, confirmed by reproducing it locally
  // (fetch started, never resolved or rejected) against the exact env this repo's CI runs
  // with, where the var is genuinely unset. Not relying on a signal here; not calling
  // fetch at all is what actually bounds it.
  if (!process.env.NEXT_PUBLIC_API_URL) return [];
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/grabit/cafes`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function CafesPage() {
  const cafes = await getCafes();

  // ItemList of the live cafes, each expanded to its full Restaurant node. The
  // list page is what a crawler reaches first, so naming every cafe here is
  // what gets the individual cafe pages discovered and understood together.
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Cafes on Grabbit',
      description: 'Every cafe in Delhi you can pre-order from on Grabbit.',
      numberOfItems: cafes.length,
      itemListElement: cafes.map((cafe, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: canonicalUrl(`/${cafe.slug}`),
        item: cafeSchema(cafe as unknown as CafeSeoInput),
      })),
    },
    breadcrumbList([{ name: 'Cafes', path: '/cafes' }]),
  ];

  return (
    <div className="gb-app bg-[#F8FAFC] min-h-screen text-[#0F172A]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LandingNav />
      <main className="pt-24 sm:pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        <CafeListing cafes={cafes} />
      </main>
      <LandingFooter />
    </div>
  );
}
