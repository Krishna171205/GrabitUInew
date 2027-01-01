/** What a dish gives to choose, read off its cafe's menu as the API (or a sample menu) sends it. */
import type { GrabbitMenuAddon, GrabbitMenuItem, GrabbitMenuOptionGroup, GrabbitMenuVariation } from '@gradient365/gradient-commons';

/** A menu's sizes, add-on groups and sections' extras. */
export type MenuChoices = { variations?: GrabbitMenuVariation[]; option_groups?: GrabbitMenuOptionGroup[]; addons?: GrabbitMenuAddon[] };
/** One dish's. */
export type DishChoices = { variations: GrabbitMenuVariation[]; groups: GrabbitMenuOptionGroup[]; addons: GrabbitMenuAddon[] };

/** The dish's sizes, its add-on groups and its section's extras; null when it has none, and so nothing to choose. */
export function choicesOf(menu: MenuChoices, dish: Pick<GrabbitMenuItem, 'id' | 'subcategory_id'>): DishChoices | null {
  const variations = (menu.variations ?? []).filter((v) => v.menu_item_id === dish.id);
  const groups = (menu.option_groups ?? []).filter((g) => g.menu_item_id === dish.id);
  const addons = dish.subcategory_id ? (menu.addons ?? []).filter((a) => a.is_available && a.subcategory_id === dish.subcategory_id) : [];
  return variations.length || groups.length || addons.length ? { variations, groups, addons } : null;
}
