'use client';
/**
 * The bunny on an empty cart, where the cafe has a menu app (AppMenu): the landing's own 3D mascot waving hello, in its
 * sunglasses if it has put them on, with the styles the landing otherwise brings. A file of its own because the cart
 * loads it only when it's shown: GrabbitMascot sets three.js loading as soon as it's imported, and every other cafe's
 * cart would be fetching it for nothing.
 */
import GrabbitMascot, { MASCOT_CSS } from './GrabbitMascot';

export default function EmptyCartBunny() {
  return (
    <span className="gb-cart-bun" aria-hidden="true">
      <style>{MASCOT_CSS}</style>
      <GrabbitMascot pose="hello" shades />
    </span>
  );
}
