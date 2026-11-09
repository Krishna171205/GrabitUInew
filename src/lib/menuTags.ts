/** Allergen + dietary tags on a menu item, and the customer-facing filters built on them. */

export type MenuTagFilter = 'vegan' | 'jain' | 'no_nuts' | 'no_dairy' | 'no_gluten';

export const MENU_TAG_FILTERS: { id: MenuTagFilter; label: string }[] = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'jain', label: 'Jain' },
  { id: 'no_nuts', label: 'No nuts' },
  { id: 'no_dairy', label: 'No dairy' },
  { id: 'no_gluten', label: 'No gluten' },
];

const ALLERGEN_LABEL: Record<string, string> = {
  gluten: 'Gluten', crustaceans: 'Crustaceans', eggs: 'Eggs', fish: 'Fish', peanuts: 'Peanuts',
  soy: 'Soy', milk: 'Milk', tree_nuts: 'Tree nuts', celery: 'Celery', mustard: 'Mustard',
  sesame: 'Sesame', sulphites: 'Sulphites', lupin: 'Lupin', molluscs: 'Molluscs',
};

const DIETARY_LABEL: Record<string, string> = {
  vegan: 'Vegan', jain: 'Jain', gluten_free: 'Gluten free', contains_egg: 'Contains egg',
};

interface Tagged { allergens?: string[] | null; dietary?: string[] | null }

/**
 * One filter, one item. The "No x" filters pass an item that declares no x, which also means
 * an item with no tags at all: the cafe has not said it contains the allergen, not that it is
 * free of it, and the filter sheet says so.
 */
export function matchesTagFilter(item: Tagged, f: MenuTagFilter): boolean {
  const allergens = item.allergens ?? [];
  const dietary = item.dietary ?? [];
  switch (f) {
    case 'vegan': return dietary.includes('vegan');
    case 'jain': return dietary.includes('jain');
    case 'no_nuts': return !allergens.includes('tree_nuts') && !allergens.includes('peanuts');
    case 'no_dairy': return !allergens.includes('milk');
    case 'no_gluten': return !allergens.includes('gluten');
  }
}

/** Every selected filter must hold (AND): "Vegan" + "No nuts" means both. */
export function matchesTagFilters(item: Tagged, active: Iterable<MenuTagFilter>): boolean {
  for (const f of active) if (!matchesTagFilter(item, f)) return false;
  return true;
}

export function dietaryBadges(item: Tagged): string[] {
  return (item.dietary ?? []).map(c => DIETARY_LABEL[c]).filter(Boolean);
}

/** "Milk, Gluten" or null when nothing is declared. Unknown codes from a newer cafe build are dropped. */
export function containsLine(item: Tagged): string | null {
  const names = (item.allergens ?? []).map(c => ALLERGEN_LABEL[c]).filter(Boolean);
  return names.length ? names.join(', ') : null;
}
