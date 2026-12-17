/**
 * Curated Korean Ramyun Bar catalog data & editorial metadata for ramyun.letsgrabbit.com
 * (Ramyun House - Rohini).
 *
 * Omega's public cafe endpoint feeds the live item list, prices, and veg flags. It returns
 * null descriptions, null photos and no bestseller flags, so this module supplies:
 *  1) MOCK_OMEGA_RAMYUN, an offline/local fallback that mirrors the live Omega payload, and
 *  2) editorial notes, heat tiers (0-5), illustration (glyph + colour), and pairing guides.
 * Nothing here should claim popularity: Omega has no sales data for this cafe.
 */

export interface OmegaCafePayload {
  name: string;
  address: string | null;
  reviewUrl: string | null;
  groups: {
    name: string;
    items: {
      name: string;
      description: string | null;
      price: number;
      veg: boolean;
      bestseller: boolean;
      imageUrl: string | null;
    }[];
  }[];
}

export type RamyunVisualKind = 'bowl' | 'instant' | 'snack' | 'drink' | 'dessert';

/** What the dish tile draws. Packs and cans take their colour from the real pack on the shelf. */
export type RamyunGlyph =
  | 'bowl' | 'pack' | 'corndog' | 'chicken' | 'dumpling' | 'roll' | 'popcorn' | 'snackbag'
  | 'can' | 'bottle' | 'milk' | 'cup' | 'iced' | 'popsicle';

export interface RamyunArt {
  glyph: RamyunGlyph;
  /** Main colour: the pack or can, or the tile wash for bowls and snacks. */
  tint: string;
  /** Glyph-specific extra: a bowl's topping ('plain' | 'veg' | 'egg' | 'tteok'), a pack's label ('2X'). */
  detail?: string;
}

export interface RamyunItemMeta {
  kind: RamyunVisualKind;
  spice: 0 | 1 | 2 | 3 | 4 | 5;
  note: string;
  badge?: string;
  featured?: boolean;
  pairing?: string;
  art: RamyunArt;
}

type CatalogEntry = Omit<RamyunItemMeta, 'art'> & { art?: RamyunArt };

export const MOCK_OMEGA_RAMYUN: OmegaCafePayload = {
  name: 'Ramyun House - Rohini',
  address: '1st Floor, C9/23, Pocket 9, Sector 7, Rohini, Delhi, 110085',
  reviewUrl: null,
  groups: [
    {
      name: 'Ramen & Rapokki',
      items: [
        { name: 'Plain Ramen Bowl', description: null, price: 249, veg: true, bestseller: false, imageUrl: null },
        { name: 'Veg Ramen Bowl', description: null, price: 309, veg: true, bestseller: false, imageUrl: null },
        { name: 'Non-Veg Ramen Bowl', description: null, price: 329, veg: false, bestseller: false, imageUrl: null },
        { name: 'Rapokki / Tapokki', description: null, price: 429, veg: false, bestseller: false, imageUrl: null },
      ],
    },
    {
      name: 'Snacks',
      items: [
        { name: 'Cigar Rolls (Veg)', description: null, price: 169, veg: true, bestseller: false, imageUrl: null },
        { name: 'Cigar Rolls (Non-Veg)', description: null, price: 199, veg: false, bestseller: false, imageUrl: null },
        { name: 'Korean Fried Chicken', description: null, price: 449, veg: false, bestseller: false, imageUrl: null },
        { name: 'Pan Fried Momo (Veg)', description: null, price: 249, veg: true, bestseller: false, imageUrl: null },
        { name: 'Pan Fried Momo (Non-Veg)', description: null, price: 279, veg: false, bestseller: false, imageUrl: null },
        { name: 'Corn Dog (Veg)', description: null, price: 329, veg: true, bestseller: false, imageUrl: null },
        { name: 'Corn Dog (Non-Veg)', description: null, price: 349, veg: false, bestseller: false, imageUrl: null },
        { name: 'Lotte Kkokkalcorn', description: null, price: 319, veg: true, bestseller: false, imageUrl: null },
        { name: 'Half Popcorn', description: null, price: 228, veg: true, bestseller: false, imageUrl: null },
      ],
    },
    {
      name: 'Drinks',
      items: [
        { name: 'Korean Drinks', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Korean Coffee', description: null, price: 49, veg: true, bestseller: false, imageUrl: null },
        { name: 'Korean Tea', description: null, price: 29, veg: true, bestseller: false, imageUrl: null },
        { name: 'Sparkling Water', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Haitai Pear', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Haitai Grape', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Cocopalm', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Welch\'s', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Demisoda', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Ice Tea', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Binggrae', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Coffee Con (Big)', description: null, price: 249, veg: true, bestseller: false, imageUrl: null },
        { name: 'Coffee Con (Small)', description: null, price: 199, veg: true, bestseller: false, imageUrl: null },
        { name: 'Beauty Slim Fiber', description: null, price: 249, veg: true, bestseller: false, imageUrl: null },
        { name: 'Coke', description: null, price: 150, veg: true, bestseller: false, imageUrl: null },
      ],
    },
    {
      name: 'Desserts',
      items: [
        { name: 'Korean Ice Cream', description: null, price: 189, veg: true, bestseller: false, imageUrl: null },
      ],
    },
    {
      name: 'Instant Ramen',
      items: [
        { name: 'Shin Red', description: null, price: 132, veg: false, bestseller: false, imageUrl: null },
        { name: 'Super Spicy', description: null, price: 132, veg: false, bestseller: false, imageUrl: null },
        { name: 'Soon', description: null, price: 132, veg: true, bestseller: false, imageUrl: null },
        { name: 'Kimchi', description: null, price: 132, veg: false, bestseller: false, imageUrl: null },
        { name: 'Kimchi Stir Fry', description: null, price: 141, veg: false, bestseller: false, imageUrl: null },
        { name: 'Ansung', description: null, price: 123, veg: false, bestseller: false, imageUrl: null },
        { name: 'Toomba', description: null, price: 161, veg: false, bestseller: false, imageUrl: null },
        { name: 'Stir Fry Cheese', description: null, price: 160, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak Habanero', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak Carbonara', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak Cheese', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak Black', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak 2X', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Buldak 3X', description: null, price: 142, veg: false, bestseller: false, imageUrl: null },
        { name: 'Rapokki / Tapokki', description: null, price: 253, veg: false, bestseller: false, imageUrl: null },
      ],
    },
  ],
};

/**
 * Keyed by item name. A name the menu lists twice in different groups (Rapokki / Tapokki is both a
 * kitchen bowl and a pack) gets a "<group>::<name>" key for the second one, which wins over the bare name.
 */
const ITEM_META: Record<string, CatalogEntry> = {
  'Plain Ramen Bowl': {
    kind: 'bowl',
    spice: 2,
    note: 'Steaming house-cooked Korean ramen noodles in savoury umami broth.',
    pairing: 'Corn Dog (Veg)',
    art: { glyph: 'bowl', tint: '#E9B949', detail: 'plain' },
  },
  'Veg Ramen Bowl': {
    kind: 'bowl',
    spice: 2,
    note: 'Loaded with crisp bok choy, sweet corn, spring onions and rich Korean broth.',
    badge: 'Veg Comfort',
    featured: true,
    pairing: 'Haitai Pear',
    art: { glyph: 'bowl', tint: '#3FA34D', detail: 'veg' },
  },
  'Non-Veg Ramen Bowl': {
    kind: 'bowl',
    spice: 3,
    note: 'Slow-simmered bowl topped with tender chicken, soft egg & aromatics.',
    badge: 'Hearty Bowl',
    featured: true,
    pairing: 'Binggrae',
    art: { glyph: 'bowl', tint: '#E0703A', detail: 'egg' },
  },
  'Rapokki / Tapokki': {
    kind: 'bowl',
    spice: 3,
    note: 'Chewy Korean rice cakes and springy ramen tossed in glossy gochujang glaze.',
    badge: 'Street Classic',
    featured: true,
    pairing: 'Cocopalm',
    art: { glyph: 'bowl', tint: '#D83A1E', detail: 'tteok' },
  },
  'Instant Ramen::Rapokki / Tapokki': {
    kind: 'instant',
    spice: 3,
    note: 'The rice-cake-and-ramyun combo as a pack: chewy tteok, noodles and sweet-spicy sauce.',
    pairing: 'Cocopalm',
    art: { glyph: 'pack', tint: '#E4572E' },
  },
  'Cigar Rolls (Veg)': {
    kind: 'snack',
    spice: 1,
    note: 'Crisp golden pastry rolls stuffed with seasoned veg & molten cheese.',
    art: { glyph: 'roll', tint: '#E3A14B' },
  },
  'Cigar Rolls (Non-Veg)': {
    kind: 'snack',
    spice: 1,
    note: 'Crunchy rolled wrappers packed with spiced minced chicken & herbs.',
    art: { glyph: 'roll', tint: '#D2843A' },
  },
  'Korean Fried Chicken': {
    kind: 'snack',
    spice: 3,
    note: 'Double-fried crunchy chicken glazed in sweet-spicy soy garlic & gochujang.',
    badge: 'Crispy Hit',
    featured: true,
    pairing: 'Demisoda',
    art: { glyph: 'chicken', tint: '#C65A1E' },
  },
  'Pan Fried Momo (Veg)': {
    kind: 'snack',
    spice: 2,
    note: 'Crisp-bottomed dumplings finished in tangy chilli garlic sauce.',
    art: { glyph: 'dumpling', tint: '#D9963A' },
  },
  'Pan Fried Momo (Non-Veg)': {
    kind: 'snack',
    spice: 2,
    note: 'Juicy chicken dumplings seared golden and tossed in Korean-style glaze.',
    art: { glyph: 'dumpling', tint: '#C27A2C' },
  },
  'Corn Dog (Veg)': {
    kind: 'snack',
    spice: 1,
    note: 'Seoul street-style crisp golden batter around stretchy mozzarella cheese.',
    badge: 'Cheese Pull',
    featured: true,
    pairing: 'Haitai Grape',
    art: { glyph: 'corndog', tint: '#E7A33E' },
  },
  'Corn Dog (Non-Veg)': {
    kind: 'snack',
    spice: 1,
    note: 'Crisp batter-fried sausage & cheese skewer finished with mustard-ketchup.',
    art: { glyph: 'corndog', tint: '#D58A2C' },
  },
  'Lotte Kkokkalcorn': {
    kind: 'snack',
    spice: 0,
    note: 'Lotte’s crunchy Korean corn-cone snack with a roasted-corn flavour.',
    art: { glyph: 'snackbag', tint: '#E5533D' },
  },
  'Half Popcorn': {
    kind: 'snack',
    spice: 0,
    note: 'Crunchy popcorn to munch on while your ramyun cooks.',
    art: { glyph: 'popcorn', tint: '#E04B3C' },
  },
  'Korean Drinks': {
    kind: 'drink',
    spice: 0,
    note: 'Assorted chilled Korean canned fruit & soda picks from the cooler.',
    art: { glyph: 'can', tint: '#F07B5A' },
  },
  'Korean Coffee': {
    kind: 'drink',
    spice: 0,
    note: 'Smooth Korean-style instant coffee for a quick caffeine lift.',
    art: { glyph: 'cup', tint: '#7B4A2E' },
  },
  'Korean Tea': {
    kind: 'drink',
    spice: 0,
    note: 'A warm cup of Korean tea to settle the heat.',
    art: { glyph: 'cup', tint: '#B9872E' },
  },
  'Sparkling Water': {
    kind: 'drink',
    spice: 0,
    note: 'Chilled carbonated Korean sparkling water to reset your palate.',
    art: { glyph: 'bottle', tint: '#5DB7DE' },
  },
  'Haitai Pear': {
    kind: 'drink',
    spice: 0,
    note: 'Crushed Korean pear juice in an ice-cold can — bright, sweet & cooling.',
    badge: 'Heat Cooler',
    featured: true,
    art: { glyph: 'can', tint: '#C5D64A' },
  },
  'Haitai Grape': {
    kind: 'drink',
    spice: 0,
    note: 'Juicy Korean grape drink with real grape bits.',
    art: { glyph: 'can', tint: '#8E44AD' },
  },
  'Cocopalm': {
    kind: 'drink',
    spice: 0,
    note: 'Chilled fruit drink packed with bouncy nata de coco jelly.',
    art: { glyph: 'can', tint: '#F2A27C' },
  },
  "Welch's": {
    kind: 'drink',
    spice: 0,
    note: 'Fizzy grape soda — sweet, crisp & sparkling.',
    art: { glyph: 'can', tint: '#5B2A86' },
  },
  'Demisoda': {
    kind: 'drink',
    spice: 0,
    note: 'Lightly carbonated Korean fruit soda.',
    art: { glyph: 'can', tint: '#6CC04A' },
  },
  'Ice Tea': {
    kind: 'drink',
    spice: 0,
    note: 'Refreshing chilled iced tea straight from the fridge.',
    art: { glyph: 'can', tint: '#D98C2B' },
  },
  'Binggrae': {
    kind: 'drink',
    spice: 0,
    note: 'Korea’s beloved creamy banana milk — the classic antidote to Buldak spice.',
    badge: 'Must Try',
    featured: true,
    art: { glyph: 'milk', tint: '#F7D24A' },
  },
  'Coffee Con (Big)': {
    kind: 'drink',
    spice: 0,
    note: 'Korean iced coffee pouch served over ice in a large cup.',
    art: { glyph: 'iced', tint: '#8D5A3B' },
  },
  'Coffee Con (Small)': {
    kind: 'drink',
    spice: 0,
    note: 'Sweet chilled Korean cafe latte pouch poured over cup ice.',
    art: { glyph: 'iced', tint: '#A06A45' },
  },
  'Beauty Slim Fiber': {
    kind: 'drink',
    spice: 0,
    note: 'Refreshing Korean fibre drink served chilled.',
    art: { glyph: 'bottle', tint: '#B39DDB' },
  },
  'Coke': {
    kind: 'drink',
    spice: 0,
    note: 'Ice-cold classic Coca-Cola.',
    art: { glyph: 'can', tint: '#D32F2F' },
  },
  'Korean Ice Cream': {
    kind: 'dessert',
    spice: 0,
    note: 'A Korean frozen treat to finish a fiery ramyun bowl.',
    badge: 'Sweet Finish',
    art: { glyph: 'popsicle', tint: '#A7D77A' },
  },
  'Shin Red': {
    kind: 'instant',
    spice: 3,
    note: 'Nongshim’s iconic fiery beef & mushroom broth — bold, peppery & aromatic.',
    pairing: 'Haitai Pear',
    art: { glyph: 'pack', tint: '#D7261E' },
  },
  'Super Spicy': {
    kind: 'instant',
    spice: 4,
    note: 'Extra-chilli broth tuned for serious spicy-soup lovers.',
    badge: 'Hot Broth',
    pairing: 'Binggrae',
    art: { glyph: 'pack', tint: '#7A0E0E' },
  },
  'Soon': {
    kind: 'instant',
    spice: 1,
    note: '100% plant-based savoury veggie broth — gentle warmth & clean umami.',
    badge: 'All-Veg Pack',
    featured: true,
    pairing: 'Corn Dog (Veg)',
    art: { glyph: 'pack', tint: '#3E9A4F' },
  },
  'Kimchi': {
    kind: 'instant',
    spice: 2,
    note: 'Tangy, fermented kimchi-infused soup with rich spicy depth.',
    art: { glyph: 'pack', tint: '#E0532F' },
  },
  'Kimchi Stir Fry': {
    kind: 'instant',
    spice: 3,
    note: 'Dry stir-fried kimchi ramyun packed with punchy tangy heat.',
    art: { glyph: 'pack', tint: '#F07A2E' },
  },
  'Ansung': {
    kind: 'instant',
    spice: 2,
    note: 'Comforting doenjang soybean-paste broth with mild earthy warmth.',
    art: { glyph: 'pack', tint: '#E7A321' },
  },
  'Toomba': {
    kind: 'instant',
    spice: 2,
    note: 'Rich garlic-cream spicy pasta-style Korean ramyun — creamy & velvety.',
    badge: 'Creamy Viral',
    featured: true,
    pairing: 'Demisoda',
    art: { glyph: 'pack', tint: '#F2884B' },
  },
  'Stir Fry Cheese': {
    kind: 'instant',
    spice: 2,
    note: 'Cheese-coated Korean stir-fry noodles with gentle peppery heat.',
    art: { glyph: 'pack', tint: '#F6C22C' },
  },
  'Buldak Habanero': {
    kind: 'instant',
    spice: 4,
    note: 'Samyang Buldak tossed in zesty habanero-lime chilli glaze.',
    badge: 'Zesty Fire',
    pairing: 'Binggrae',
    art: { glyph: 'pack', tint: '#78B33E' },
  },
  'Buldak Carbonara': {
    kind: 'instant',
    spice: 2,
    note: 'Creamy cheese-and-milk sauce taming Samyang’s smoky fire-chicken noodles.',
    badge: 'Creamy Fire',
    featured: true,
    pairing: 'Binggrae',
    art: { glyph: 'pack', tint: '#F29BB2' },
  },
  'Buldak Cheese': {
    kind: 'instant',
    spice: 3,
    note: 'Classic fiery Buldak balanced with rich melted-cheese powder.',
    pairing: 'Cocopalm',
    art: { glyph: 'pack', tint: '#F7B32B' },
  },
  'Buldak Black': {
    kind: 'instant',
    spice: 4,
    note: 'The original Samyang Hot Chicken — deep roasted chilli & soy heat.',
    badge: 'OG Fire',
    pairing: 'Binggrae',
    art: { glyph: 'pack', tint: '#211B1A' },
  },
  'Buldak 2X': {
    kind: 'instant',
    spice: 5,
    note: 'Double the heat of the original Black pack — serious fire.',
    badge: '2X Heat',
    pairing: 'Binggrae',
    art: { glyph: 'pack', tint: '#211B1A', detail: '2X' },
  },
  'Buldak 3X': {
    kind: 'instant',
    spice: 5,
    note: 'Extreme challenge tier — fiery red sauce for true spice daredevils.',
    badge: '3X Inferno',
    pairing: 'Korean Ice Cream',
    art: { glyph: 'pack', tint: '#3A0C0C', detail: '3X' },
  },
};

const GROUP_DEFAULT_KIND: Record<string, RamyunVisualKind> = {
  'Ramen & Rapokki': 'bowl',
  'Instant Ramen': 'instant',
  'Snacks': 'snack',
  'Drinks': 'drink',
  'Desserts': 'dessert',
};

const DEFAULT_ART: Record<RamyunVisualKind, RamyunArt> = {
  bowl: { glyph: 'bowl', tint: '#D83A1E', detail: 'plain' },
  instant: { glyph: 'pack', tint: '#D83A1E' },
  snack: { glyph: 'corndog', tint: '#E7A33E' },
  drink: { glyph: 'can', tint: '#0284C7' },
  dessert: { glyph: 'popsicle', tint: '#EC4899' },
};

/** The tile art for a kind of item, for anything the catalog does not list by name. */
export const defaultArtForKind = (kind: RamyunVisualKind): RamyunArt => DEFAULT_ART[kind];

export function enrichRamyunItem(name: string, groupName: string | null | undefined): RamyunItemMeta {
  const entry = (groupName && ITEM_META[`${groupName}::${name}`]) || ITEM_META[name];
  if (entry) return { ...entry, art: entry.art ?? DEFAULT_ART[entry.kind] };
  const kind = (groupName && GROUP_DEFAULT_KIND[groupName]) || 'bowl';
  const fallbackNote: Record<RamyunVisualKind, string> = {
    bowl: 'Freshly prepared at the Ramyun House counter with Korean broth.',
    instant: 'A Korean ramyun pack from the shelf, cooked fresh at the ramyun station.',
    snack: 'Korean street snack served hot from the kitchen.',
    drink: 'Chilled Korean drink from the cooler.',
    dessert: 'Sweet Korean treat to balance the heat.',
  };
  return {
    kind,
    spice: kind === 'drink' || kind === 'dessert' ? 0 : 2,
    note: fallbackNote[kind],
    art: DEFAULT_ART[kind],
  };
}

export interface RamyunHeatPreset {
  id: 'mild' | 'creamy' | 'hot' | 'fire';
  label: string;
  heatLabel: string;
  minSpice: number;
  maxSpice: number;
  vibe: string;
  combo: { noodle: string; snack: string; drink: string };
  vegCombo: { noodle: string; snack: string; drink: string };
}

export const RAMYUN_HEAT_PRESETS: RamyunHeatPreset[] = [
  {
    id: 'mild',
    label: 'Mild (1–2)',
    heatLabel: '1–2/5 Heat',
    minSpice: 1,
    maxSpice: 2,
    vibe: 'Gentle savoury broths & golden street sides.',
    combo: { noodle: 'Plain Ramen Bowl', snack: 'Corn Dog (Veg)', drink: 'Haitai Pear' },
    vegCombo: { noodle: 'Soon', snack: 'Corn Dog (Veg)', drink: 'Haitai Pear' },
  },
  {
    id: 'creamy',
    label: 'Creamy',
    heatLabel: '2/5 Heat',
    minSpice: 2,
    maxSpice: 2,
    vibe: 'Velvety cheese & garlic noodles balanced with chilled milk or soda.',
    combo: { noodle: 'Buldak Carbonara', snack: 'Pan Fried Momo (Veg)', drink: 'Binggrae' },
    vegCombo: { noodle: 'Veg Ramen Bowl', snack: 'Pan Fried Momo (Veg)', drink: 'Demisoda' },
  },
  {
    id: 'hot',
    label: 'Seoul Hot',
    heatLabel: '3/5 Heat',
    minSpice: 3,
    maxSpice: 3,
    vibe: 'Bold gochujang warmth paired with crunchy fried bites.',
    combo: { noodle: 'Non-Veg Ramen Bowl', snack: 'Korean Fried Chicken', drink: 'Cocopalm' },
    vegCombo: { noodle: 'Veg Ramen Bowl', snack: 'Cigar Rolls (Veg)', drink: 'Cocopalm' },
  },
  {
    id: 'fire',
    label: 'Buldak 2X–3X',
    heatLabel: '4–5/5 Fire',
    minSpice: 4,
    maxSpice: 5,
    vibe: 'Serious Samyang heat — keep creamy Binggrae milk close.',
    combo: { noodle: 'Buldak 2X', snack: 'Lotte Kkokkalcorn', drink: 'Binggrae' },
    vegCombo: { noodle: 'Plain Ramen Bowl', snack: 'Lotte Kkokkalcorn', drink: 'Binggrae' },
  },
];
