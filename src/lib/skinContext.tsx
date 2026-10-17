'use client';
import { createContext, useContext } from 'react';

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
