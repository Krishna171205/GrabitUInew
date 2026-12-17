/**
 * Food photos for Ramyun House's menu (ramyun.letsgrabbit.com).
 *
 * Omega has no photos for this cafe, and the cafe has none of its own dishes online, so each item
 * shows a representative photo from Unsplash (free licence, commercial use allowed, no attribution
 * required; credited here anyway). The menu says so in its footer. When the cafe uploads its own
 * photo to Omega, that one wins: see ramyunPhotoFor.
 *
 * Files live in public/cafes/ramyun/menu/<key>-<size>.webp, cut from the originals at three sizes:
 *   sm 256x256 (list thumbnails), md 480x360 and lg 960x720 (4:3 cards and the dish sheet).
 */

export type RamyunPhotoSize = 'sm' | 'md' | 'lg';

export interface RamyunPhotoCredit {
  /** Photographer, as Unsplash lists them. */
  by: string;
  /** The photo's Unsplash page. */
  page: string;
  /** Placeholder colour while the photo loads, sampled from the crop. */
  tone: string;
}

export const RAMYUN_PHOTOS: Record<string, RamyunPhotoCredit> = {
  'bowl-plain': { by: 'charlesdeluvio', page: 'https://unsplash.com/photos/cooked-noodles-in-bowl-2QdcfgYW-Mo', tone: '#071414' },
  'bowl-veg': { by: 'Daniel', page: 'https://unsplash.com/photos/a-bowl-of-ramen-being-lifted-with-chopsticks-gNAa2jhyshM', tone: '#070707' },
  'bowl-nonveg': { by: 'ikhsan baihaqi', page: 'https://unsplash.com/photos/ramen-bowl-with-egg-and-chili-RwAXb8Hv_sU', tone: '#303030' },
  'bowl-rapokki': { by: 'Markus Winkler', page: 'https://unsplash.com/photos/cooked-food-with-green-vegetable-on-white-ceramic-bowl-n-E0XNnGc-Q', tone: '#9c9c8f' },
  'shin-red': { by: 'Sanju Pandita', page: 'https://unsplash.com/photos/a-bowl-of-noodles-with-sprinkles-on-it-Y7EpGaz-fhU', tone: '#9c8f81' },
  'super-spicy': { by: 'Zyanya Citlalli', page: 'https://unsplash.com/photos/a-person-holding-chopsticks-over-a-bowl-of-soup-xFxtTov1YI4', tone: '#070707' },
  soon: { by: 'sq lim', page: 'https://unsplash.com/photos/white-ceramic-bowl-with-noodles-klAwNfxM9-g', tone: '#9c9caa' },
  kimchi: { by: 'Steven Cordes', page: 'https://unsplash.com/photos/a-bowl-of-noodles-with-hard-boiled-eggs-CAoliVoqhnk', tone: '#222214' },
  'kimchi-stir-fry': { by: 'Yoonji kim', page: 'https://unsplash.com/photos/cooked-pasta-on-black-cooking-pan-uRvROvMECUA', tone: '#141422' },
  ansung: { by: 'Joshua Ryder', page: 'https://unsplash.com/photos/egg-with-rice-on-black-pan-I51a7Yy7mQA', tone: '#141414' },
  toomba: { by: 'Zoshua Colah', page: 'https://unsplash.com/photos/spicy-ramen-bowl-with-minced-meat-k4R0rolsy2M', tone: '#d3aa58' },
  'stir-fry-cheese': { by: 'Kevin McCutcheon', page: 'https://unsplash.com/photos/noodles-with-lime-1WeMwcnSXoI', tone: '#070707' },
  'buldak-habanero': { by: 'Mustafa Fatemi', page: 'https://unsplash.com/photos/a-black-bowl-filled-with-noodles-and-vegetables-pT_xSJPAW-4', tone: '#d3d3d3' },
  'buldak-carbonara': { by: 'Nusiba Ahmed', page: 'https://unsplash.com/photos/pasta-on-bowl-wqKpZ935o5E', tone: '#070707' },
  'buldak-cheese': { by: 'Saranjeet Singh', page: 'https://unsplash.com/photos/a-person-holding-a-wooden-spoon-full-of-noodles-YAHJhhjD3lo', tone: '#8f8181' },
  'buldak-black': { by: 'Ruth Georgiev', page: 'https://unsplash.com/photos/person-in-black-shirt-holding-chopsticks-sgvwdSJBHyk', tone: '#070707' },
  'buldak-2x': { by: 'ikhsan baihaqi', page: 'https://unsplash.com/photos/pasta-dish-on-black-plate-pbc2wXbQYpI', tone: '#141414' },
  'buldak-3x': { by: 'Zoshua Colah', page: 'https://unsplash.com/photos/spicy-stir-fried-noodles-in-bowl-WG3Xb5wlTSg', tone: '#222222' },
  'rapokki-pack': { by: 'Marcin Skalij', page: 'https://unsplash.com/photos/a-bowl-of-food-with-a-spoon-in-it-w_2vlvTgk7E', tone: '#070707' },
  'cigar-rolls': { by: 'tommao wang', page: 'https://unsplash.com/photos/fried-spring-rolls-on-plate-5L-7s-OSjlo', tone: '#662207' },
  'korean-fried-chicken': { by: 'Jim Sosengphet', page: 'https://unsplash.com/photos/a-plate-of-food-that-is-sitting-on-a-table-CgXEzyC2fNA', tone: '#070707' },
  momo: { by: 'Huyen Bui', page: 'https://unsplash.com/photos/a-black-plate-topped-with-three-dumplings-of-food-9SH7zCIANXw', tone: '#070707' },
  'corn-dog': { by: 'Alimentos Fotogénicos', page: 'https://unsplash.com/photos/three-pieces-of-food-sitting-on-top-of-a-white-paper-Ptw0WYwAffI', tone: '#b86607' },
  kkokkalcorn: { by: 'dion armadi', page: 'https://unsplash.com/photos/bowl-of-crunchy-orange-snacks-with-corn-and-dip-o3pQFG1q8lA', tone: '#aaaaaa' },
  popcorn: { by: 'Yasaman Abedini', page: 'https://unsplash.com/photos/a-bowl-filled-with-popcorn-sitting-on-top-of-a-table-r8JrnhACEdg', tone: '#b89c66' },
  'korean-drinks': { by: 'Samia Liamani', page: 'https://unsplash.com/photos/person-holding-milkis-can-besides-jang-teu-logo-rZyGfLC4vy4', tone: '#8f8f8f' },
  'korean-coffee': { by: 'Matheus Bardemaker', page: 'https://unsplash.com/photos/white-ceramic-cup-on-white-ceramic-saucer-wn6CTPy5E6Q', tone: '#303030' },
  'korean-tea': { by: 'Skyler Ewing', page: 'https://unsplash.com/photos/a-tea-cup-on-a-saucer-0fo2Suy01Sw', tone: '#070707' },
  'sparkling-water': { by: 'KOBU Agency', page: 'https://unsplash.com/photos/clear-drinking-glass-on-gray-surface-TWIRIAizZFU', tone: '#142230' },
  'haitai-pear': { by: 'Boglárka Salamon', page: 'https://unsplash.com/photos/two-pears-and-a-glass-of-water-on-a-table-uD87m-v5l0A', tone: '#c5b88f' },
  'haitai-grape': { by: 'Abdul Raheem Kannath', page: 'https://unsplash.com/photos/a-glass-of-red-wine-next-to-a-bowl-of-grapes-and-lemons-5FI13O3MXJk', tone: '#070707' },
  cocopalm: { by: 'Ferdiansyah', page: 'https://unsplash.com/photos/a-glass-bowl-filled-with-water-and-cherries-7j1LZ9iqdZw', tone: '#74819c' },
  welchs: { by: 'Laura Chouette', page: 'https://unsplash.com/photos/a-glass-filled-with-liquid-sitting-on-top-of-a-bed-H4-_1Z86XoA', tone: '#747474' },
  demisoda: { by: 'Ben Moreland', page: 'https://unsplash.com/photos/clear-drinking-glass-with-ice-cubes-and-flowing-liquid-during-daytime-rALeKuOlfK8', tone: '#8f9caa' },
  'ice-tea': { by: 'Mae Mu', page: 'https://unsplash.com/photos/clear-drinking-glass-with-tea-kbch-i63YTg', tone: '#070707' },
  binggrae: { by: 'Elena Leya', page: 'https://unsplash.com/photos/a-glass-of-milk-with-a-spoon-next-to-it-64yyZGScq7U', tone: '#222230' },
  'coffee-con-big': { by: 'Winston Chen', page: 'https://unsplash.com/photos/iced-coffee-with-milk-and-ice-in-a-glass-nIZl9PuwMXk', tone: '#d3d3d3' },
  'coffee-con-small': { by: 'Rachel McDermott', page: 'https://unsplash.com/photos/iced-coffee-in-plastic-cup-HRfnyL6AO-A', tone: '#4b3d30' },
  'beauty-slim-fiber': { by: 'Pixzolo Photography', page: 'https://unsplash.com/photos/lemon-juice-in-glass-with-mint-herb-cLmCH3aygHk', tone: '#d3d3d3' },
  coke: { by: 'Jayanth Muppaneni', page: 'https://unsplash.com/photos/a-can-of-coca-cola-on-a-black-background-ScK3g3ID1Dg', tone: '#070707' },
  'korean-ice-cream': { by: 'Monika Grabkowska', page: 'https://unsplash.com/photos/a-scoop-of-ice-cream-with-nuts-on-it-7SQ67fUCeuk', tone: '#140707' },
};

/** Menu item -> photo. "Group::Name" wins over "Name", for the two items called Rapokki / Tapokki. */
const PHOTO_BY_ITEM: Record<string, string> = {
  'Plain Ramen Bowl': 'bowl-plain',
  'Veg Ramen Bowl': 'bowl-veg',
  'Non-Veg Ramen Bowl': 'bowl-nonveg',
  'Ramen & Rapokki::Rapokki / Tapokki': 'bowl-rapokki',
  'Instant Ramen::Rapokki / Tapokki': 'rapokki-pack',
  'Shin Red': 'shin-red',
  'Super Spicy': 'super-spicy',
  Soon: 'soon',
  Kimchi: 'kimchi',
  'Kimchi Stir Fry': 'kimchi-stir-fry',
  Ansung: 'ansung',
  Toomba: 'toomba',
  'Stir Fry Cheese': 'stir-fry-cheese',
  'Buldak Habanero': 'buldak-habanero',
  'Buldak Carbonara': 'buldak-carbonara',
  'Buldak Cheese': 'buldak-cheese',
  'Buldak Black': 'buldak-black',
  'Buldak 2X': 'buldak-2x',
  'Buldak 3X': 'buldak-3x',
  'Cigar Rolls (Veg)': 'cigar-rolls',
  'Cigar Rolls (Non-Veg)': 'cigar-rolls',
  'Korean Fried Chicken': 'korean-fried-chicken',
  'Pan Fried Momo (Veg)': 'momo',
  'Pan Fried Momo (Non-Veg)': 'momo',
  'Corn Dog (Veg)': 'corn-dog',
  'Corn Dog (Non-Veg)': 'corn-dog',
  'Lotte Kkokkalcorn': 'kkokkalcorn',
  'Half Popcorn': 'popcorn',
  'Korean Drinks': 'korean-drinks',
  'Korean Coffee': 'korean-coffee',
  'Korean Tea': 'korean-tea',
  'Sparkling Water': 'sparkling-water',
  'Haitai Pear': 'haitai-pear',
  'Haitai Grape': 'haitai-grape',
  Cocopalm: 'cocopalm',
  "Welch's": 'welchs',
  Demisoda: 'demisoda',
  'Ice Tea': 'ice-tea',
  Binggrae: 'binggrae',
  'Coffee Con (Big)': 'coffee-con-big',
  'Coffee Con (Small)': 'coffee-con-small',
  'Beauty Slim Fiber': 'beauty-slim-fiber',
  Coke: 'coke',
  'Korean Ice Cream': 'korean-ice-cream',
};

export const ramyunPhotoPath = (key: string, size: RamyunPhotoSize) => `/cafes/ramyun/menu/${key}-${size}.webp`;

export function ramyunPhotoKey(name: string, group: string | null | undefined): string | null {
  const key = (group && PHOTO_BY_ITEM[`${group}::${name}`]) || PHOTO_BY_ITEM[name];
  return key && key in RAMYUN_PHOTOS ? key : null;
}

/** What a dish shows: the cafe's own photo from Omega when there is one, else the stock photo, else nothing. */
export type RamyunPhoto =
  | { kind: 'own'; src: string }
  | { kind: 'stock'; key: string; tone: string };

export function ramyunPhotoFor(name: string, group: string | null | undefined, ownUrl?: string | null): RamyunPhoto | null {
  if (ownUrl) return { kind: 'own', src: ownUrl };
  const key = ramyunPhotoKey(name, group);
  return key ? { kind: 'stock', key, tone: RAMYUN_PHOTOS[key].tone } : null;
}
