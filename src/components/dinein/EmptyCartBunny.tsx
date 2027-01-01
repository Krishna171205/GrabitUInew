'use client';
/**
 * The mascot on an empty cart, where the cafe has a menu app (AppMenu): the landing's own, in 3D, waving hello (the bunny in
 * its sunglasses if it has put them on, or the cafe's own mascot), with the styles the landing otherwise brings. A file of
 * its own because the cart loads it only when it's shown: GrabbitMascot sets three.js loading as soon as it's imported, and
 * every other cafe's cart would be fetching it for nothing.
 */
import GrabbitMascot, { MASCOT_CSS } from './GrabbitMascot';
import { MascotKindContext, type MascotKind } from './mascotKind';

export default function EmptyCartBunny({ mascot = 'bunny' }: { mascot?: MascotKind }) {
  return (
    <span className="gb-cart-bun" aria-hidden="true">
      <style>{MASCOT_CSS}</style>
      <MascotKindContext.Provider value={mascot}>
        <GrabbitMascot pose="hello" shades />
      </MascotKindContext.Provider>
    </span>
  );
}
