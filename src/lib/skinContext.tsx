'use client';
import { createContext, useCallback, useContext } from 'react';

/** Slug of the cafe skin in effect for this request (set by the customer layout when the
 *  visitor arrived on that cafe's own address), or null for the standard Grabit look. */
const SkinContext = createContext<string | null>(null);

export const SkinProvider = SkinContext.Provider;

/** Component form of the provider, so a server component can render it. */
export function SkinScope({ skin, children }: { skin: string | null; children: React.ReactNode }) {
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}

/** The active cafe skin slug, or undefined. Pass straight to skin lookups. */
export function useSkin(): string | undefined {
  return useContext(SkinContext) ?? undefined;
}

/**
 * Builds a path inside a cafe's customer pages. On the cafe's own address the cafe name is left
 * out (/cart, not /the-naked-bowl/cart), since the address already says whose it is; everywhere
 * else it is the usual /<slug>/... Passing the short form to the router avoids the redirect
 * (and full page reload) the long form would trigger there.
 */
export function useCafePath(slug: string): (rest?: string) => string {
  const skin = useSkin();
  return useCallback(
    (rest = '') => (skin && skin === slug ? (rest.startsWith('/') ? rest : `/${rest}`) : `/${slug}${rest}`),
    [skin, slug],
  );
}
