import { headers } from 'next/headers';
import { brandSlugForHost } from '@/lib/cafeSkin';
import { isBrowseOnly } from '@/lib/browseOnly';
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
  // A cafe's skin shows on its own address (e.g. nakedbowl.letsgrabbit.com, ramyun.letsgrabbit.com),
  // and browse-only microsites like the-ramyun-house always wear their brand skin even via /<slug>.
  const brand = brandSlugForHost(h.get('x-forwarded-host') ?? h.get('host'));
  const skin = brand === slug ? brand : isBrowseOnly(slug) ? slug : null;
  return <CustomerShell skin={skin}>{children}</CustomerShell>;
}
