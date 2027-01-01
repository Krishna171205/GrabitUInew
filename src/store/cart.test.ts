import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GrabbitCartLine } from './cart';

// The store saves to localStorage, which tests run without: give it one in memory, before the store is made.
const saved = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
});

const { cartLineKey, useCart } = await import('./cart');

const line = (id: number, size: number, more: Partial<GrabbitCartLine> = {}): GrabbitCartLine => ({
  menu_item_id: id, name: `Dish ${id}`, price: 100 + size, quantity: 1, image_url: null, addons: [], options: [], variation: { id: size, name: `Size ${size}` }, ...more,
});
const lines = () => useCart.getState().items.map((i) => `${i.menu_item_id}/${i.variation?.id} x${i.quantity}`);

describe('swapLine', () => {
  beforeEach(() => useCart.setState({ cafeSlug: 'a', items: [line(1, 1, { quantity: 2, notes: 'hot' }), line(2, 1), line(1, 2)] }));
  it('changes a line in its place', () => {
    useCart.getState().swapLine(cartLineKey(line(1, 1)), line(1, 3, { quantity: 2 }));
    expect(lines()).toEqual(['1/3 x2', '2/1 x1', '1/2 x1']);
  });
  it('takes in the line it becomes the same as', () => {
    useCart.getState().swapLine(cartLineKey(line(1, 1)), line(1, 2, { quantity: 2 }));
    expect(lines()).toEqual(['1/2 x3', '2/1 x1']);
  });
  it('leaves the order alone when the line has gone, or is as it was', () => {
    useCart.getState().swapLine('9:::', line(1, 2));
    useCart.getState().swapLine(cartLineKey(line(2, 1)), line(2, 1));
    expect(lines()).toEqual(['1/1 x2', '2/1 x1', '1/2 x1']);
  });
});
