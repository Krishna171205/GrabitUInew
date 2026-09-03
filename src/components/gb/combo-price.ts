import type { GrabbitMenuItem, GrabbitMenuOptionGroup, GrabbitMenuVariation } from '@gradient365/gradient-commons';

/** The cafe-authored "(MRP 220)" at the end of a description - a real number, just
    not one that updates as a combo's components change price on their own. */
export function parseMrp(description: string | null): number | null {
  const m = description?.match(/\(mrp\s*[:.]?\s*(\d+)\)/i);
  return m ? Number(m[1]) : null;
}

/** Name -> standalone price, for looking up what a bundled combo option costs on its own. */
export function priceByName(items: GrabbitMenuItem[]): Map<string, number> {
  return new Map(items.map(i => [i.name.toLowerCase().trim(), i.price]));
}

/**
 * A combo's "was" price for a strike-through, from the standalone price of each thing
 * it bundles - the same computation CustomizeSheet does interactively, but for every
 * bundle option at once rather than only the ones currently selected (a static grid
 * card has no selection to react to). Falls back to a static "(MRP n)" in the
 * description when there are no bundle groups, or a component's price can't be found.
 * Null when there's nothing to show.
 */
export function itemMrp(
  item: GrabbitMenuItem,
  variations: GrabbitMenuVariation[],
  groups: GrabbitMenuOptionGroup[],
  prices: Map<string, number>,
): number | null {
  const bundleGroups = variations.length === 0
    ? groups.filter(g => g.min_select > 0 && g.options.every(o => o.price_delta === 0))
    : [];
  if (bundleGroups.length > 0) {
    const componentPrices = bundleGroups.flatMap(g => g.options.map(o => prices.get(o.name.toLowerCase().trim())));
    if (componentPrices.every((p): p is number => p !== undefined)) {
      return componentPrices.reduce((sum, p) => sum + p, 0);
    }
  }
  return parseMrp(item.description);
}
