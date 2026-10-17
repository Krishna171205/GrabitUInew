import { headers } from 'next/headers';
import { brandSlugForHost } from '@/lib/cafeSkin';
import CustomerShell from './CustomerShell';

export default async function CustomerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const h = await headers();
  // A cafe's skin shows only on that cafe's own address, not at /<slug> on the main site.
  const brand = brandSlugForHost(h.get('x-forwarded-host') ?? h.get('host'));
  return <CustomerShell skin={brand === slug ? brand : null}>{children}</CustomerShell>;
}
