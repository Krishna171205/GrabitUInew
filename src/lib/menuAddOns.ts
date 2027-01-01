/**
 * What there is to choose on a dish, put on by what the dish is: sizes, an extra shot, flavours, milk, protein and a
 * sweetener, as on the add-on sheets of the coffee chain the user sent ("analyze yourself and put these wherever relevant
 * automatically", 2027-01-01). A dish is read by its name, else by its section, so a new one gets its own too.
 *
 * These are SAMPLES for the sample menu (mockCafes), not the cafe's own: the chain's choices without its brands, priced in
 * nines as this menu is. What the cafe's record has already (a flavour at ₹29 on its hot drinks, a drink at ₹49 with its
 * momos and wraps) stays as it is. Before any of it goes live the cafe has to say what it really has and charges, and put
 * that in its real menu: an order is priced from there.
 */
import type { GrabbitMenuItem, GrabbitMenuOptionGroup, GrabbitMenuVariation } from '@gradient365/gradient-commons';

type Dish = Pick<GrabbitMenuItem, 'id' | 'name' | 'price' | 'description' | 'category' | 'subcategory_name'>;
type Option = GrabbitMenuOptionGroup['options'][number];
type Key = 'strength' | 'flavours' | 'milk' | 'protein' | 'sweetener';

/** Each takes one choice at most, or none. */
const GROUPS: Record<Key, { name: string; /** The cafe's own group for it, whose choices are kept. */ own?: RegExp; choices: { name: string; adds: number; soldOut?: true }[] }> = {
  // The cafe's espresso shot on its own is ₹59.
  strength: { name: 'Strength', choices: [{ name: 'Extra Espresso Shot', adds: 49 }] },
  // At the ₹29 the cafe charges for its own three (vanilla, hazelnut and caramel).
  flavours: {
    name: 'Flavours',
    own: /flavour/i,
    choices: ['Hazelnut', 'Irish', 'Chocolate', 'Strawberry Crush', 'Caramel', 'Vanilla', 'Cinnamon'].map((name) => ({ name, adds: 29 })),
  },
  // One is sold out, as on the chain's sheet, so that how it looks can be seen.
  milk: { name: 'Milk option', choices: [{ name: 'Almond Milk', adds: 49, soldOut: true }, { name: 'Oat Milk', adds: 49 }] },
  protein: { name: 'Protein addon', choices: [{ name: 'Vegan Protein (Chocolate)', adds: 69 }, { name: 'Whey Protein (Chocolate)', adds: 99 }] },
  sweetener: { name: 'Sweetener choice', choices: [{ name: 'Less Sugar', adds: 0 }, { name: 'No Sugar', adds: 0 }, { name: 'Sugar-free Sweetener', adds: 9 }] },
};
const KEYS = Object.keys(GROUPS) as Key[];

/** What a drink gets: by the first of these its name matches, else its section. They come Regular or Large unless `oneSize`. */
const DRINKS: { is: RegExp; gets: Key[]; oneSize?: true }[] = [
  // An extra shot makes it a double.
  { is: /\bespresso\b/i, gets: ['strength', 'flavours', 'sweetener'], oneSize: true },
  // Black: no milk to swap, or to stir protein into.
  { is: /\b(americano|black coffee|cold brew)\b/i, gets: ['strength', 'flavours', 'sweetener'] },
  // Made on condensed milk, which is its sugar too: neither can be swapped.
  { is: /\b(spanish|vietnamese)\b/i, gets: ['strength', 'flavours'] },
  { is: /\bmatcha\b/i, gets: ['milk', 'sweetener'] },
  { is: /\b(latte|cappuccino|mocha|cold coffee)\b/i, gets: ['strength', 'flavours', 'milk', 'protein', 'sweetener'] },
  // No coffee in it to make stronger.
  { is: /\bhot chocolate\b/i, gets: ['flavours', 'milk', 'protein', 'sweetener'] },
  // Blended with its syrup, so its sugar is in it already.
  { is: /\bfrappes?\b/i, gets: ['strength', 'flavours', 'milk', 'protein'] },
  // The brand's DTU outlet has a protein shake of its own.
  { is: /\bshakes?\b/i, gets: ['protein'] },
  // Sweetened as it's made.
  { is: /\b(lime soda|lemonade)\b/i, gets: ['sweetener'] },
  // Any other drink.
  { is: /\b(drinks?|coolers?|mocktails?|mojitos?|boba|tea)\b/i, gets: [] },
];

const drinkOf = (d: Pick<Dish, 'name' | 'subcategory_name'>) =>
  DRINKS.find((r) => r.is.test(d.name)) ?? DRINKS.find((r) => r.is.test(d.subcategory_name ?? ''));

/** Something to drink, by its category, its name or its section: several of this menu's are down as food. */
export const isDrink = (d: Pick<Dish, 'name' | 'category' | 'subcategory_name'>): boolean => d.category === 'drinks' || !!drinkOf(d);

/** The price nearest to `n` that ends in a 9. */
const inNines = (n: number) => Math.round((n - 9) / 10) * 10 + 9;

/**
 * A drink is Regular, at its own price, or Large, for ₹30 more. A dish the menu counts out ("6 pcs") comes in twice as many
 * too, at 1¾ times the price, as the brand's DTU outlet sells its steamed momos (6 for ₹120, 12 for ₹210).
 */
function sizesOf(d: Dish): { name: string; price: number }[] {
  const pieces = Number(/\b(\d+)\s*pcs\b/i.exec(d.description ?? '')?.[1] ?? 0);
  if (pieces) return [{ name: `${pieces} pcs`, price: d.price }, { name: `${pieces * 2} pcs`, price: inNines(d.price * 1.75) }];
  const drink = drinkOf(d);
  return drink && !drink.oneSize ? [{ name: 'Regular', price: d.price }, { name: 'Large', price: d.price + 30 }] : [];
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Already what the dish is: no caramel to add to a Caramel Frappe, or chocolate to a Choco one. */
const isIn = (d: Dish, choice: string) => d.name.toLowerCase().includes(choice.slice(0, 5).toLowerCase());

/** A menu's sizes and add-on groups, with what its dishes should have besides. The cafe's own come through untouched. */
export function withAddOns(
  dishes: Dish[],
  own: { variations: GrabbitMenuVariation[]; option_groups: GrabbitMenuOptionGroup[] },
): { variations: GrabbitMenuVariation[]; option_groups: GrabbitMenuOptionGroup[] } {
  const variations = [...own.variations];
  const option_groups: GrabbitMenuOptionGroup[] = [];
  for (const d of dishes) {
    // Far above the API's ids, and the same on every load: a cart kept on a phone tells its lines apart by them.
    const id = (n: number) => 900_000_000 + d.id * 100 + n;
    if (!own.variations.some((v) => v.menu_item_id === d.id)) {
      variations.push(...sizesOf(d).map((s, i) => ({ id: id(i + 1), menu_item_id: d.id, ...s, sort_order: i })));
    }
    const left = own.option_groups.filter((g) => g.menu_item_id === d.id);
    const groups: GrabbitMenuOptionGroup[] = [];
    for (const key of drinkOf(d)?.gets ?? []) {
      const { name, own: its, choices } = GROUPS[key];
      const at = (KEYS.indexOf(key) + 1) * 10;
      const had = its && left.find((g) => its.test(g.name));
      if (had) left.splice(left.indexOf(had), 1);
      const options = choices.map(
        (c, i): Option =>
          had?.options.find((o) => same(o.name, c.name)) ??
          { id: id(at + i + 1), name: c.name, price_delta: c.adds, is_veg: true, ...(c.soldOut && { is_available: false }) },
      );
      const more = had?.options.filter((o) => !choices.some((c) => same(c.name, o.name))) ?? [];
      const all = [...options, ...more].filter((o) => !isIn(d, o.name));
      if (all.length) groups.push({ id: had?.id ?? id(at), menu_item_id: d.id, name, min_select: 0, max_select: 1, sort_order: 0, options: all });
    }
    option_groups.push(...[...groups, ...left].map((g, i) => ({ ...g, sort_order: i })));
  }
  return { variations, option_groups };
}
