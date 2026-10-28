import { describe, expect, it } from 'vitest';
import { personalAsOffer, offerHeadline, offerTerms, type PersonalOffer } from './offers';

const base: PersonalOffer = {
  id: 42,
  offerType: 'percent',
  percentOff: 10,
  flatOff: null,
  maxDiscount: 50,
  minOrderValue: 500,
  expiresAt: '2026-10-31T18:29:59Z',
  title: 'Personal offer: 10% off up to ₹50 on orders above ₹500 (till Fri 31 Oct)',
};

describe('personalAsOffer', () => {
  it('negates the id so checkout can tell it apart from cafe offers', () => {
    const o = personalAsOffer(base, 7);
    expect(o.id).toBe(-42);
    expect(o.personal).toBe(true);
    expect(o.cafe_id).toBe(7);
  });

  it('maps percent terms and says it is just for this customer', () => {
    const o = personalAsOffer(base, 7);
    expect(o.offer_type).toBe('PERCENT');
    expect(offerHeadline(o)).toBe('10% off');
    expect(o.description).toBe('Just for you');
    expect(offerTerms(o).slice(0, 2)).toEqual(['On orders above ₹500', 'Up to ₹50 off']);
  });

  it('maps a flat offer and drops a zero minimum', () => {
    const o = personalAsOffer({ ...base, offerType: 'flat', percentOff: null, flatOff: 75, maxDiscount: null, minOrderValue: 0 }, 7);
    expect(o.offer_type).toBe('FLAT');
    expect(offerHeadline(o)).toBe('₹75 off');
    expect(o.min_order_value).toBeNull();
  });
});
