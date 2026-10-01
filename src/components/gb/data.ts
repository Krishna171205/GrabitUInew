/**
 * Grabbit consumer app, sample data mirroring the design mockups.
 * Marketplace-level fields (rating, distance, ETA, trending) aren't in the
 * backend yet, so these screens render faithfully off this until the discovery
 * API lands. Café `slug`s route to the real /[slug] storefront.
 */

/** Unsplash image URL from a photo id, or pass through an already-absolute URL (real menu CDN photos). */
export const ph = (id: string, w = 700, h = 700) =>
  id.startsWith('http') ? id : `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format&q=70`;

export interface GbItem {
  id: number;
  slug: string;       // café slug this item can actually be ordered from
  name: string;
  cafe: string;
  price: number;
  photo: string;
  desc?: string;
  bestseller?: boolean;
}

export interface GbCafe {
  slug: string;
  name: string;
  tagline: string;
  rating: number;
  ready: string;      // "8 min"
  distance: string;   // "0.4 km"
  forOne: number;     // ₹ for one
  cover: string;      // photo id
  offer?: string;     // "20% off on pickup orders"
}

// Real items from the one live café (raydee), ids verified against grabit_prod
// (grabit_menu_items) 2026-08-07 so add-to-cart actually works end to end —
// previous list had a disabled dupe id (Classic Cold Coffee) and 4 items
// (Croissant/Avocado Toast/Cold Brew/Blueberry Muffin) that don't exist on the menu.
// photo = real raydee menu/POS image from gradient-cafe-assets-676591241313, same
// CDN bucket as CATEGORIES below (verified against the live bucket listing 2026-08-08).
// These are the resized copies (<= 1000 px JPEG, immutable cache) of the original raydee/menu/*.png
// bulk-load files, which were about 2 MB each; the originals are still in the bucket.
// Caramel Cold Coffee dropped for Tiramisu Cold Coffee - no dedicated photo exists for it.
export const POPULAR: GbItem[] = [
  { id: 100, slug: 'raydee', name: 'Classic Cold Coffee', cafe: 'The Raydee Cafe', price: 90, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/c0ae3329-00ca-426c-bb5e-18b0f6a75b5a.jpg' },
  { id: 109, slug: 'raydee', name: 'Hazelnut Cold Coffee', cafe: 'The Raydee Cafe', price: 110, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/f6917ba1-5c62-4c4a-b31a-7dba26bafc3f.jpg' },
  { id: 145, slug: 'raydee', name: 'Tiramisu Cold Coffee', cafe: 'The Raydee Cafe', price: 110, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/11c673f4-ad31-407c-acae-469ab2e03505.jpg' },
  { id: 141, slug: 'raydee', name: 'Vanilla Cold Coffee', cafe: 'The Raydee Cafe', price: 110, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/921741c7-3f44-4276-91df-bb4076b2ebb3.jpg' },
  { id: 132, slug: 'raydee', name: 'Cappucino (Hot)', cafe: 'The Raydee Cafe', price: 80, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/3b0b2e3f-3bc7-4971-91e0-3f4024cfa39f.jpg' },
  { id: 110, slug: 'raydee', name: 'Hot Chocolate', cafe: 'The Raydee Cafe', price: 80, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/3b333641-7a83-4852-9a7d-62e07a149ce2.jpg' },
  { id: 142, slug: 'raydee', name: 'Chocolate Cookie Cold Coffee', cafe: 'The Raydee Cafe', price: 110, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/f6fe1bd6-e3af-4ed8-a5a8-5417688fe235.jpg' },
  { id: 103, slug: 'raydee', name: 'Oreo Shake', cafe: 'The Raydee Cafe', price: 90, photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/f26f04f2-1d63-4584-b6f7-99a7f196e787.jpg' },
];

// photo = real raydee menu image (one representative variant per craving),
// full CDN URL — not an unsplash id, so CategoryCircle renders it directly.
// query = keyword matched against menu item names (MenuClient's search filter)
// to land on this craving's items when the circle is tapped.
export interface GbCategory { label: string; photo: string; query: string; }
export const CATEGORIES: GbCategory[] = [
  { label: 'Coffee', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/c0ae3329-00ca-426c-bb5e-18b0f6a75b5a.jpg', query: 'coffee' },
  { label: 'Shakes', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/f26f04f2-1d63-4584-b6f7-99a7f196e787.jpg', query: 'shake' },
  { label: 'Sandwiches', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/e218b400-a6d0-491d-8d63-6d2b116e40b1.jpg', query: 'sandwich' },
  { label: 'Burgers', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/457bac36-9db8-4657-8b62-997df4fd7337.jpg', query: 'burger' },
  { label: 'Mojitos', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/80a2f03e-ba4b-41f9-a695-5732a07361e8.jpg', query: 'mojito' },
  { label: 'Wraps', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/30a0052c-b854-442d-9755-c5a6329ddfe6.jpg', query: 'wrap' },
  { label: 'Fries', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/75cbecc7-bef7-4ea9-b2f1-730259bac644.jpg', query: 'fries' },
  { label: 'Maggi', photo: 'https://d1k5bio7n5wlqi.cloudfront.net/cafe/8/menu/0f881237-adc4-4271-a30a-b2596a56f019.jpg', query: 'maggi' },
];

export const USER = {
  name: 'Aditi Rao',
  first: 'Aditi',
  phone: '+91 98765 43210',
  avatar: 'photo-1494790108377-be9c29b29330',
  location: 'Rohini, Delhi',
};
