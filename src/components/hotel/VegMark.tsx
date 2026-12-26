import type { HotelDiet } from '@/content/hotelMenu';
import d from './dining.module.css';

/** India's food mark: a green dot in a square for vegetarian, a brown triangle for not. */
export function VegMark({ diet }: { diet: HotelDiet }) {
  const veg = diet === 'veg';
  const label = veg ? 'Vegetarian' : 'Non-vegetarian';
  return <span className={veg ? d.veg : d.nonveg} role="img" aria-label={label} title={label} />;
}
