/**
 * What the app menu (AppMenu) shows, worked out from the menu alone, so it can be tested without a page: the
 * top picks, a section's cover and its featured dishes, the dishes a search finds, and the greeting.
 * Nothing here is made up: a pick, a cover or a feature is always one of the cafe's own dishes, and a dish
 * without a photo never stands in where a photo is the point.
 */
import type { Dish } from './ramyunKit';

const norm = (s: string) => s.trim().toLowerCase();

export type Kind = 'veg' | 'non' | 'egg';
/** Veg, non-veg or with egg, from the cafe's own flags; null where it hasn't said. */
export const kindOf = (i: Pick<Dish, 'is_veg' | 'dietary' | 'allergens'>): Kind | null =>
  (i.dietary ?? []).includes('contains_egg') || (i.allergens ?? []).includes('eggs')
    ? 'egg'
    : i.is_veg === true
      ? 'veg'
      : i.is_veg === false
        ? 'non'
        : null;

/** Every dish is veg: then that's said once, rather than marked on each of them. */
export const allVeg = (dishes: Dish[]): boolean => dishes.length > 0 && dishes.every((d) => kindOf(d) === 'veg');

/**
 * The cafe's own picks, by name, in its order: those on this menu with a photo. Where fewer than three are,
 * its best sellers with photos; failing those, a photographed dish from each section. At most `max`.
 */
export function resolvePicks(dishes: Dish[], names: string[] | undefined, groups: string[], max = 8): Dish[] {
  const shot = dishes.filter((d) => d.photo);
  const named = (names ?? [])
    .map((n) => shot.find((d) => norm(d.name) === norm(n)))
    .filter((d): d is Dish => !!d);
  if (named.length >= 3) return [...new Set(named)].slice(0, max);
  const best = shot.filter((d) => d.is_bestseller);
  if (best.length >= 3) return best.slice(0, max);
  return groups.map((g) => shot.find((d) => d.group === g)).filter((d): d is Dish => !!d).slice(0, max);
}

/** A section's tile: its first dish with a photo, else its first dish. */
export function sectionCover(dishes: Dish[], group: string): Dish | undefined {
  const inGroup = dishes.filter((d) => d.group === group);
  return inGroup.find((d) => d.photo) ?? inGroup[0];
}

/** Two of a section's photographed dishes for its banner, those the menu describes first. */
export function featureDishes(dishes: Dish[], group: string, n = 2): Dish[] {
  const shot = dishes.filter((d) => d.group === group && d.photo);
  const described = shot.filter((d) => d.description?.trim());
  return [...described, ...shot.filter((d) => !described.includes(d))].slice(0, n);
}

/** A word as typed and without its plural ending ("frappes" also finds "frappe", "sandwiches" "sandwich"). */
const forms = (w: string) => {
  const out = [w];
  if (w.length > 4 && w.endsWith('es')) out.push(w.slice(0, -2));
  if (w.length > 3 && w.endsWith('s')) out.push(w.slice(0, -1));
  return out;
};

/**
 * The dishes a search finds: every word of it (or the word without its plural ending) somewhere in the dish's
 * name, section or description. Names that start with it come first, then names with it in them, then the rest,
 * each in the menu's order.
 */
export function searchDishes(dishes: Dish[], query: string): Dish[] {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/).map(forms);
  const has = (text: string) => (w: string[]) => w.some((f) => text.includes(f));
  const hay = (d: Dish) => `${d.name} ${d.group} ${d.description ?? ''}`.toLowerCase();
  const rank = (d: Dish) => {
    const name = d.name.toLowerCase();
    return name.startsWith(q) ? 0 : name.includes(q) ? 1 : words.every(has(name)) ? 2 : 3;
  };
  return dishes
    .filter((d) => words.every(has(hay(d))))
    .map((d, i) => ({ d, i, r: rank(d) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.d);
}

/** Dishes from these sections, in the sections' order then the menu's. */
export function dishesOf(dishes: Dish[], groups: string[]): Dish[] {
  return groups.flatMap((g) => dishes.filter((d) => d.group === g));
}

/** "Good morning" to "Up late", by the hour in India (0-23). */
export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Up late';
}

/** The hour now in India (0-23), whatever the device's own time zone. */
export function indiaHour(now = new Date()): number {
  const h = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(now);
  return Number(h) % 24;
}
