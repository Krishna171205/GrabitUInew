import { headers } from 'next/headers';
import { brandSlugForHost } from '@/lib/cafeSkin';
import { SkinScope } from '@/lib/skinContext';

/** Gives a page outside /<slug> (sign-in, profile) the cafe skin when it is served on a
 *  cafe's own address. The cafe pages themselves do this in their own layout. */
export default async function BrandSkinProvider({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const brand = brandSlugForHost(h.get('x-forwarded-host') ?? h.get('host'));
  return <SkinScope skin={brand}>{children}</SkinScope>;
}
