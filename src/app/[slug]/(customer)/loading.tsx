'use client';
import { useParams, usePathname } from 'next/navigation';
import { landingCafe } from '@/lib/cafeLanding';

export default function Loading() {
  const { slug } = useParams<{ slug: string }>();
  const path = usePathname();
  // A cafe with a landing of its own (cafeLanding) streams in on the dotted paper its welcome sits on, not
  // the grey skeleton, which flashed up first. Its other pages keep the skeleton.
  if (slug && landingCafe(slug) && (path === '/' || path === `/${slug}`)) {
    return <div className="gb-route-loading gb-landing-loading" />;
  }
  return (
    <div className="gb-route-loading min-h-screen bg-surface animate-pulse">
      <div className="h-16 bg-surface border-b border-zinc-100" />
      <div className="h-48 bg-zinc-100 mx-4 mt-4 rounded-3xl" />
      <div className="px-4 mt-6 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 bg-zinc-100 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
