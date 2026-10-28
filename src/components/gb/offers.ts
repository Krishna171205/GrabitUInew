/** Live cafe offers, as returned by GET /api/grabit/offers/{slug}. */
export interface GrabbitOffer {
  id: number;
  cafe_id: number;
  title: string;
  description: string | null;
  offer_type: 'PERCENT' | 'FLAT' | 'FIRST_ORDER' | 'FREE_ITEM';
  percent_off: number | null;
  flat_off: number | null;
  max_discount: number | null;
  min_order_value: number | null;
  ends_at: string | null;
  free_item_menu_item_id: number | null;
  free_item_name: string | null;
  free_item_price: number | null;
  /** The customer's own offer from the cafe (Omega personal offer). Its id is negative. */
  personal?: boolean;
}

/** The signed-in customer's own offer, as returned by GET /api/grabit/loyalty/personal-offer. */
export interface PersonalOffer {
  id: number;
  offerType: 'percent' | 'flat';
  percentOff: number | null;
  flatOff: number | null;
  maxDiscount: number | null;
  minOrderValue: number | null;
  expiresAt: string;
  title: string;
}

/**
 * A personal offer in the cafe-offer shape, so the cart's banner, picker and preview maths
 * treat it like any other offer. The id is negated to keep it apart from cafe offer ids;
 * checkout sends it back as personal_offer_id.
 */
export function personalAsOffer(p: PersonalOffer, cafeId: number): GrabbitOffer {
  return {
    id: -p.id,
    cafe_id: cafeId,
    title: p.title,
    // The banner and picker list the terms next to this already.
    description: 'Just for you',
    offer_type: p.offerType === 'flat' ? 'FLAT' : 'PERCENT',
    percent_off: p.percentOff,
    flat_off: p.flatOff,
    max_discount: p.maxDiscount,
    min_order_value: p.minOrderValue != null && p.minOrderValue > 0 ? p.minOrderValue : null,
    ends_at: p.expiresAt,
    free_item_menu_item_id: null,
    free_item_name: null,
    free_item_price: null,
    personal: true,
  };
}

/** Short "what you get" line, e.g. "20% off" or "Free Cold Coffee". */
export function offerHeadline(o: GrabbitOffer): string {
  switch (o.offer_type) {
    case 'PERCENT': return `${o.percent_off ?? 0}% off`;
    case 'FLAT': return `₹${o.flat_off ?? 0} off`;
    case 'FREE_ITEM': return `Free ${o.free_item_name ?? 'item'}`;
    // FIRST_ORDER is a percent offer that only applies to a customer's first order
    // at that cafe, so say both rather than falling back to the cafe's own title.
    case 'FIRST_ORDER': return o.percent_off != null ? `${o.percent_off}% off your first order` : o.title;
    default: return o.title;
  }
}

/** The conditions worth showing up front, in the order a customer reads them. */
export function offerTerms(o: GrabbitOffer): string[] {
  const terms: string[] = [];
  if (o.min_order_value != null) terms.push(`On orders above ₹${o.min_order_value}`);
  if (o.offer_type === 'PERCENT' && o.max_discount != null) terms.push(`Up to ₹${o.max_discount} off`);
  if (o.ends_at) {
    const till = new Date(o.ends_at);
    if (!Number.isNaN(till.getTime())) {
      terms.push(`Valid till ${till.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`);
    }
  }
  return terms;
}
