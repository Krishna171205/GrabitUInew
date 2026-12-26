import { describe, expect, it } from 'vitest';
import type { HotelMenu } from '@/content/hotelMenu';
import {
  MAX_QTY,
  ORDER_STEPS,
  addToCart,
  countOf,
  deliverySlots,
  demoStep,
  inr,
  lineKey,
  orderStep,
  requestStep,
  servedAt,
  setQty,
  slotLabel,
  viewCart,
} from './order';

const MENU: HotelMenu = {
  eta: [30, 40],
  tax: { label: 'GST', rate: 0.05 },
  picks: [],
  notes: [],
  sections: [
    {
      id: 'breakfast',
      name: 'Breakfast',
      hours: [{ from: '06:30', to: '11:00' }],
      dishes: [{ id: 'idli', name: 'Idli', price: 295, diet: 'veg' }],
    },
    {
      id: 'dinner',
      name: 'Dinner',
      hours: [{ from: '19:00', to: '23:00' }],
      dishes: [{ id: 'dal', name: 'Dal makhani', price: 445, diet: 'veg' }],
    },
    {
      id: 'any',
      name: 'Any hour',
      hours: 'always',
      dishes: [
        { id: 'chai', name: 'Chai', price: 145, diet: 'veg' },
        { id: 'lassi', name: 'Lassi', price: 195, diet: 'veg', choice: { label: 'How', options: ['Sweet', 'Salted'] } },
      ],
    },
  ],
};

const TZ = 'Asia/Kolkata';
/** An instant at a time of day in Delhi (UTC+5:30) on 26 December 2026. */
const delhi = (hh: number, mm = 0) => Date.UTC(2026, 11, 26, hh, mm) - 330 * 60_000;
const MINUTE = 60_000;

describe('the in-room dining cart', () => {
  it('adds a dish, then counts it up on the same line', () => {
    const cart = addToCart(addToCart([], 'chai'), 'chai');
    expect(cart).toEqual([{ key: 'chai', dishId: 'chai', qty: 2 }]);
  });

  it('keeps each pick of a dish on its own line', () => {
    const cart = addToCart(addToCart([], 'lassi', 'Sweet'), 'lassi', 'Salted');
    expect(cart.map((line) => line.key)).toEqual([lineKey('lassi', 'Sweet'), lineKey('lassi', 'Salted')]);
    expect(countOf(cart, 'lassi')).toBe(2);
    expect(lineKey('chai')).toBe('chai');
  });

  it('caps a line, and takes it out at nought', () => {
    let cart = setQty(addToCart([], 'chai'), 'chai', 99);
    expect(cart[0].qty).toBe(MAX_QTY);
    cart = addToCart(cart, 'chai');
    expect(cart[0].qty).toBe(MAX_QTY);
    expect(setQty(cart, 'chai', 0)).toEqual([]);
  });

  it('bills the cart with tax to the paisa, and drops dishes no longer on the menu', () => {
    const lines = [...addToCart(addToCart([], 'idli'), 'chai'), { key: 'gone', dishId: 'gone', qty: 3 }];
    const view = viewCart(lines, MENU);
    expect(view.count).toBe(2);
    expect(view.subtotal).toBe(440);
    expect(view.tax).toBe(22);
    expect(view.total).toBe(462);

    const eighteen = viewCart(setQty(addToCart([], 'chai'), 'chai', 3), { ...MENU, tax: { label: 'GST', rate: 0.18 } });
    expect(eighteen.tax).toBe(78.3);
    expect(eighteen.total).toBe(513.3);
  });

  it('writes rupees the Indian way', () => {
    expect(inr(1295)).toBe('₹1,295');
    expect(inr(125000)).toBe('₹1,25,000');
    expect(inr(61.7)).toBe('₹61.70');
  });
});

describe('when an order can come', () => {
  it('knows when the kitchen serves everything in the cart', () => {
    const view = viewCart(addToCart(addToCart([], 'idli'), 'chai'), MENU);
    expect(servedAt(view, 8 * 60)).toBe(true);
    expect(servedAt(view, 20 * 60)).toBe(false);
  });

  it('offers later times on the quarter hour, within a day, only when every dish is served', () => {
    const now = delhi(20, 10);
    const view = viewCart(addToCart([], 'idli'), MENU);
    const slots = deliverySlots(view, now, TZ);
    expect(slots.length).toBeGreaterThan(0);
    for (const at of slots) {
      expect(at % (15 * MINUTE)).toBe(0);
      expect(at).toBeGreaterThanOrEqual(now + 45 * MINUTE);
      expect(at).toBeLessThanOrEqual(now + 24 * 60 * MINUTE);
    }
    expect(slotLabel(slots[0], now, TZ)).toBe('Tomorrow, 6:30 AM');
    expect(slotLabel(slots[slots.length - 1], now, TZ)).toBe('Tomorrow, 10:30 AM');

    const chai = deliverySlots(viewCart(addToCart([], 'chai'), MENU), now, TZ);
    expect(slotLabel(chai[0], now, TZ)).toBe('Today, 9 PM');
  });

  it('offers no time for dishes never served together', () => {
    const view = viewCart(addToCart(addToCart([], 'idli'), 'dal'), MENU);
    expect(deliverySlots(view, delhi(12), TZ)).toEqual([]);
  });
});

describe('the steps an order and a request go through', () => {
  it('moves a sample’s steps on by themselves, on its timings', () => {
    const at = delhi(12);
    expect(demoStep(at, at, [0, 6, 16], 3)).toBe(0);
    expect(demoStep(at, at + 6_000, [0, 6, 16], 3)).toBe(1);
    expect(demoStep(at, at + 60_000, [0, 6, 16], 3)).toBe(2);
    expect(orderStep({ at, deliverAt: null }, at + 120_000, true)).toBe(ORDER_STEPS.length - 1);
  });

  it('holds a real hotel’s order where it is, for its kitchen to move on', () => {
    const at = delhi(12);
    expect(orderStep({ at, deliverAt: null }, at + 120_000, false)).toBe(0);
  });

  it('keeps an order for later with the kitchen until its time', () => {
    const at = delhi(12);
    expect(orderStep({ at, deliverAt: at + 60 * MINUTE }, at + 120_000, true)).toBe(1);
  });

  it('follows a request’s own steps to the last', () => {
    const at = delhi(12);
    const steps = ['Sent', 'Set'];
    expect(requestStep({ at, steps }, at + 1_000, true)).toBe(0);
    expect(requestStep({ at, steps }, at + 10 * MINUTE, true)).toBe(1);
    expect(requestStep({ at, steps }, at + 10 * MINUTE, false)).toBe(0);
  });
});
