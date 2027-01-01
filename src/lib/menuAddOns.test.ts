import { afterEach, describe, expect, it, vi } from 'vitest';
import { isDrink, withAddOns } from './menuAddOns';
import { getMockCafeMenu } from './mockCafes';
import rawData from './mockMenusData.json';

const KP = 'the-hims-cafe-knowledge-park';
/** Knowledge Park's menu as its own record has it, and as it's shown in sample mode. */
const own = (rawData as unknown as { catalogs: Record<string, NonNullable<ReturnType<typeof getMockCafeMenu>>> }).catalogs[KP];
const menu = getMockCafeMenu(KP)!;

const dish = (name: string) => {
  const d = menu.items.find((i) => i.name === name);
  if (!d) throw new Error(`no ${name} on the menu`);
  return d;
};
const sizes = (name: string) => menu.variations.filter((v) => v.menu_item_id === dish(name).id).map((v) => `${v.name} ${v.price}`);
const groups = (name: string) => menu.option_groups.filter((g) => g.menu_item_id === dish(name).id);
const names = (name: string) => groups(name).map((g) => g.name);
const choices = (name: string, group: string) => groups(name).find((g) => g.name === group)?.options.map((o) => o.name) ?? [];

afterEach(() => vi.unstubAllEnvs());

describe('add-ons put on by what a dish is', () => {
  it('gives a milky coffee everything, in the order of the sheets it follows', () => {
    for (const coffee of ['Cafe Latte', 'Cappuccino', 'Cafe Mocha', 'Iced Latte', 'Iced Mocha', 'Cold Coffee']) {
      expect(names(coffee), coffee).toEqual(['Strength', 'Flavours', 'Milk option', 'Protein addon', 'Sweetener choice']);
    }
    expect(sizes('Cafe Latte')).toEqual(['Regular 119', 'Large 149']);
    expect(choices('Cafe Mocha', 'Flavours')).toEqual(['Hazelnut', 'Irish', 'Chocolate', 'Strawberry Crush', 'Caramel', 'Vanilla', 'Cinnamon']);
  });

  it('leaves off what makes no sense on a drink', () => {
    // Black coffee has no milk to swap; condensed milk is the sugar too; cocoa has no coffee to make stronger.
    expect(names('Iced Americano')).toEqual(['Strength', 'Flavours', 'Sweetener choice']);
    expect(names('Iced Spanish')).toEqual(['Strength', 'Flavours']);
    expect(names('Iced Vietnamese')).toEqual(['Strength', 'Flavours']);
    expect(names('Hot Chocolate')).not.toContain('Strength');
    expect(names('Crunchy Hazelnut Frappe')).toEqual(['Strength', 'Flavours', 'Milk option', 'Protein addon']);
    expect(names('Belgian Chocolate')).toEqual(['Protein addon']);
    expect(names('Fresh Lime Soda')).toEqual(['Sweetener choice']);
    expect(names('Passionfruit Mojito')).toEqual([]);
    expect(sizes('Espresso Shot')).toEqual([]);
  });

  it('never offers a flavour the drink already is', () => {
    expect(choices('Iced Caramel Latte', 'Flavours')).not.toContain('Caramel');
    expect(choices('Iced Hazelnut Latte', 'Flavours')).not.toContain('Hazelnut');
    expect(choices('Iced Vanilla Latte', 'Flavours')).not.toContain('Vanilla');
    expect(choices('Choco Frappe', 'Flavours')).not.toContain('Chocolate');
    expect(choices('Hot Chocolate', 'Flavours')).not.toContain('Chocolate');
  });

  it('gives every drink on the menu a size, but for the espresso shot', () => {
    const drinks = menu.items.filter(isDrink);
    expect(drinks).toHaveLength(38);
    for (const d of drinks) {
      const [regular, large, more] = menu.variations.filter((v) => v.menu_item_id === d.id);
      if (d.name === 'Espresso Shot') {
        expect(regular).toBeUndefined();
        continue;
      }
      expect(regular.price, d.name).toBe(d.price);
      expect(large.price, d.name).toBe(d.price + 30);
      expect(more).toBeUndefined();
    }
  });

  it('sells momos by the piece, next to the drink the cafe already offers with them', () => {
    expect(sizes('Himalayan Steam Momos')).toEqual(['6 pcs 119', '12 pcs 209']);
    expect(sizes('Jhol Momos')).toEqual(['6 pcs 219', '12 pcs 379']);
    expect(names('Himalayan Steam Momos')).toEqual(['Add Combo Drink']);
  });

  it('leaves burgers, sandwiches, fries and pasta to go straight in the cart', () => {
    for (const s of ['Mountain Burgers', 'Sandwich / Subs', 'Himalayan Trail Bites', 'Hilltop Pasta']) {
      const dishes = menu.items.filter((i) => i.subcategory_name === s);
      expect(dishes.length, s).toBeGreaterThan(0);
      for (const d of dishes) {
        expect(isDrink(d), d.name).toBe(false);
        expect(sizes(d.name), d.name).toEqual([]);
        expect(names(d.name), d.name).toEqual([]);
      }
    }
  });

  it("keeps the cafe's own choices, with their ids and prices", () => {
    const shown = new Map(menu.option_groups.flatMap((g) => g.options.map((o) => [`${g.menu_item_id}/${o.id}`, o] as const)));
    for (const g of own.option_groups) {
      expect(menu.option_groups.some((x) => x.id === g.id && x.menu_item_id === g.menu_item_id), g.name).toBe(true);
      for (const o of g.options) expect(shown.get(`${g.menu_item_id}/${o.id}`), o.name).toEqual(o);
    }
    expect(groups('Cafe Latte').filter((g) => /flavour/i.test(g.name))).toHaveLength(1);
  });

  it('takes one choice at most from each group, none of them needed', () => {
    for (const g of menu.option_groups) {
      expect([g.min_select, g.max_select], g.name).toEqual([0, 1]);
      expect(g.options.length, g.name).toBeGreaterThan(0);
    }
  });

  it('has an id of its own for every size, group and choice, the same each time', () => {
    for (const ids of [menu.variations.map((v) => v.id), menu.option_groups.map((g) => g.id), menu.option_groups.flatMap((g) => g.options.map((o) => o.id))]) {
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(getMockCafeMenu(KP)).toEqual(menu);
  });

  it('shows one milk out of stock', () => {
    const milk = groups('Cafe Latte').find((g) => g.name === 'Milk option')!;
    expect(milk.options.map((o) => o.is_available !== false)).toEqual([false, true]);
  });

  it('reads a dish it has never seen', () => {
    const fresh = { id: 5, price: 149, description: null, category: 'food' as const, subcategory_name: 'Glacier Coolers' };
    const got = withAddOns([{ ...fresh, name: 'Iced Irish Latte' }], { variations: [], option_groups: [] });
    expect(got.variations.map((v) => v.price)).toEqual([149, 179]);
    expect(got.option_groups.map((g) => g.name)).toContain('Milk option');
    expect(got.option_groups.flatMap((g) => g.options).some((o) => o.name === 'Irish')).toBe(false);
  });

  it('is only ever in the sample menu: with the API set, the cafe has just its own', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test');
    const live = getMockCafeMenu(KP)!;
    expect(live.variations).toEqual(own.variations);
    expect(live.option_groups).toEqual(own.option_groups);
  });

  it('leaves the other outlets as they are', () => {
    for (const slug of ['the-hims-cafe', 'know-your-coffee', 'raydee']) {
      const all = (rawData as unknown as { catalogs: Record<string, typeof own> }).catalogs[slug];
      expect(getMockCafeMenu(slug)!.option_groups, slug).toEqual(all.option_groups);
      expect(getMockCafeMenu(slug)!.variations, slug).toEqual(all.variations);
    }
  });
});
