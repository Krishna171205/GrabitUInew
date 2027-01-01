import { describe, expect, it } from 'vitest';
import { choicesOf } from './menuChoices';

const size = { id: 1, menu_item_id: 7, name: 'Large', price: 149, sort_order: 0 };
const group = { id: 2, menu_item_id: 7, name: 'Milk', min_select: 0, max_select: 1, sort_order: 0, options: [] };
const extra = { id: 3, subcategory_id: 5, cafe_id: 1, name: 'Cheese', price: 20, is_available: true, sort_order: 0 };
const menu = { variations: [size], option_groups: [group], addons: [extra, { ...extra, id: 4, is_available: false }] };

describe('choicesOf', () => {
  it("gives a dish its own sizes and groups, and its section's extras that are in stock", () => {
    expect(choicesOf(menu, { id: 7, subcategory_id: 5 })).toEqual({ variations: [size], groups: [group], addons: [extra] });
  });
  it('is null where there is nothing to choose', () => {
    expect(choicesOf(menu, { id: 8, subcategory_id: 6 })).toBeNull();
    expect(choicesOf({}, { id: 7, subcategory_id: 5 })).toBeNull();
  });
});
