/**
 * Guest guides for short stays: the page a guest opens from a QR code in the home, at
 * /stay/<slug>. Kept as data, like ./guides.ts, so a second home is a new entry rather
 * than a new page.
 *
 * Only what the host has given goes in. Everything that describes the home itself (its
 * name, area, address, times, Wi-Fi, phone, photos and the places around it) is optional,
 * and the page leaves that section out until it has the facts, so nothing a guest reads
 * is a guess.
 */

export type StayIconName =
  // House rules and safety
  | 'quiet'
  | 'speaker'
  | 'guests'
  | 'motor'
  | 'walls'
  | 'garbage'
  | 'power'
  | 'deposit'
  | 'damage'
  | 'clean'
  | 'pets'
  | 'smoke'
  | 'camera'
  | 'door'
  | 'heart'
  | 'home'
  | 'pin'
  | 'alarm'
  // Amenities
  | 'pot'
  | 'wifi'
  | 'desk'
  | 'car'
  | 'tv'
  | 'washer'
  | 'snow'
  | 'fridge'
  | 'spray'
  | 'bottle'
  | 'drop'
  | 'hanger'
  | 'bed'
  | 'pillow'
  | 'blinds'
  | 'iron'
  | 'wardrobe'
  | 'game'
  | 'dumbbell'
  | 'book'
  | 'fan'
  | 'thermo'
  | 'firstaid'
  | 'microwave'
  | 'stove'
  | 'kettle'
  | 'blender'
  | 'table'
  | 'essentials'
  | 'globe'
  // Places
  | 'eat'
  | 'cup'
  | 'glass'
  | 'cake'
  | 'pizza'
  | 'store'
  | 'film'
  | 'tree'
  | 'flag'
  | 'mic'
  | 'target'
  | 'museum'
  | 'water'
  | 'explore'
  | 'hospital'
  | 'pill'
  | 'cart'
  | 'atm'
  | 'train'
  | 'shield';

export interface StayRule {
  icon: StayIconName;
  /** One short line a guest can scan. */
  title: string;
  /** The host's terms behind it, kept to their meaning. */
  detail?: string;
}

/** A photo, with the original's size in pixels for its shape. */
export interface StayPhoto {
  src: string;
  w: number;
  h: number;
  alt?: string;
}

/** Who took a photo and under which licence. Shown wherever the photo is. */
export interface StayCredit {
  author: string;
  license: string;
  /** The photo's own page, which sets out its licence. */
  url: string;
}

/** [latitude, longitude] */
export type LatLng = readonly [number, number];

export interface StayPlace {
  name: string;
  /** What it is: "Cafe", "Street food", "Park". */
  kind: string;
  /** Where the place has no point on the map, where it is instead: "Sector 65". */
  distance?: string;
  /** One line on why it's worth the trip, or where it is. */
  note?: string;
  /** A Google Maps link for the place. */
  maps: string;
  /** Its point on the map. The page measures the distance from it. */
  at?: LatLng;
  /** Overrides the group's icon. */
  icon?: StayIconName;
  /**
   * A photo for the place's card. When it isn't a view of the place itself, `caption` says
   * what it shows instead ("Representative image", or the same name's outlet elsewhere), and
   * the card prints that on the photo, so no guest takes it for the place.
   */
  photo?: StayPhoto & { credit: StayCredit; caption?: string };
}

/** One stop of the photo tour. */
export interface StayRoom {
  name: string;
  /** What the room has: "King bed", "Air conditioning". */
  features?: string[];
  photos: StayPhoto[];
}

/**
 * What a group of places is for, which sets where it sits on the page: places to eat and
 * things to do lead it, essentials follow the house rules, and trips follow the map.
 */
export type StayTopic = 'eat' | 'do' | 'essentials' | 'trips';

export interface StayAmenity {
  icon: StayIconName;
  name: string;
  detail?: string;
  /** Listed as not there; shown struck through. */
  missing?: boolean;
}

/** Another home hosted by the same host, shown for future trips. */
export interface StayOtherProperty {
  name: string;
  /** Neighbourhood and city: "C-Scheme, Jaipur". */
  area: string;
  /** Short capacity line: "8 guests · 3 bedrooms". */
  facts?: string;
  /** Optional short badge on the photo: "Villa", "Loft", "Studio". */
  tag?: string;
  /** External listing URL (https://) or another guest guide (/stay/<slug>). */
  url: string;
  photo?: StayPhoto;
}

export interface Stay {
  slug: string;
  /**
   * Built from a public listing to try the design out, not written by the host. The page
   * says so in its footer.
   */
  mock?: boolean;
  /** The listing's name. Until there is one the page says Welcome. */
  name?: string;
  /** Neighbourhood and city, under the title. */
  area?: string;
  /** What the place is: "Entire rental unit in Gurugram, India". */
  kind?: string;
  /** Counts under it: "12 guests", "4 bedrooms". */
  facts?: string[];
  /** The full address, with directions and a copy button. */
  address?: string;
  host: {
    name?: string;
    /** Shown as a Call button, e.g. "+91 98765 43210". */
    phone?: string;
    /** The host's welcome, in their own words. */
    note?: string;
    /** "2 years hosting" */
    since?: string;
    /** Short lines about the host: "Lives in India". */
    about?: string[];
    responseRate?: string;
    responseTime?: string;
    /** Optional link to the host's listing or profile to see all their homes. */
    profileUrl?: string;
    /** Other homes by the same host, shown under "Meet your host" for future trips. */
    otherStays?: StayOtherProperty[];
  };
  /** "After 1 PM" */
  checkIn?: string;
  /** "Before 11 AM" */
  checkOut?: string;
  wifi?: { network: string; password?: string };
  /** The photo tour, room by room. `cover` leads the page: five, or one. */
  photos?: { cover: StayPhoto[]; rooms: StayRoom[] };
  highlights?: StayRule[];
  /** The listing's description: paragraphs, then parts with their own headings. */
  about?: { text: string[]; parts?: { heading: string; text: string[] }[] };
  beds?: { room: string; beds: string; photo?: StayPhoto }[];
  /** Every amenity by group, and the names of the few shown before "Show all". */
  amenities?: { preview: string[]; groups: { heading: string; items: StayAmenity[] }[] };
  rules: { heading: string; items: StayRule[] }[];
  safety?: StayRule[];
  location?: {
    at: LatLng;
    /** false when the point is only near the home, as public listings give it. */
    exact: boolean;
    label: string;
    summary?: string;
    /** Landmarks drawn on the map. */
    pins?: { name: string; icon: StayIconName; at: LatLng }[];
  };
  /** Researched places around the home, one group per heading and topic. */
  nearby?: { heading: string; topic: StayTopic; icon: StayIconName; places: StayPlace[] }[];
  /** Google Reviews summary and sample guest quotes for the property. */
  reviews?: {
    rating: number;
    count: number;
    url: string;
    writeUrl?: string;
    highlights?: { author: string; date: string; rating: number; text: string }[];
  };
  /** The property's Instagram profile and optional preview photos. */
  instagram?: {
    handle: string;
    url: string;
    bio?: string;
    photos?: StayPhoto[];
  };
  /** Where the details come from: linked from the card and the footer. */
  source?: { name: string; url: string };
}

/** A Google Maps search for a place by name and area, pinned to Google's own place when known. */
const maps = (query: string, placeId?: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}${placeId ? `&query_place_id=${placeId}` : ''}`;

/** Google Maps at a point, for a place whose name alone would find the wrong branch. */
const mapsAt = ([lat, lng]: LatLng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/** A photo from Wikimedia Commons, credited as its licence asks, with what it shows if it isn't the place. */
const commons = (src: string, w: number, h: number, author: string, license: string, url: string, caption?: string) => ({
  src,
  w,
  h,
  credit: { author, license, url },
  ...(caption ? { caption } : {}),
});

// The Gurugram listing's photos, from the listing site's image host, which takes a width
// (?im_w=). Mock data for a local preview: linked to, not copied into the app.
const QUAINT = 'https://a0.muscache.com/im/pictures/hosting/Hosting-1320782357177994775/original/';
const q = (id: string, w: number, h: number): StayPhoto => ({ src: `${QUAINT}${id}.jpeg`, w, h });

const quaintRooms: StayRoom[] = [
  {
    name: 'Living room',
    photos: [
      q('15eb8a1a-f329-45f9-a6b8-751f64e896f0', 2268, 4032),
      q('f8cba0be-5d76-44c4-91a8-f47f76ab1721', 1179, 1556),
      q('14f97b50-f80d-4b91-951c-58a20ec2ba8c', 1179, 1546),
      q('258233c0-99d9-4317-9c9f-81472c6ba0ea', 1179, 1567),
      q('1aae628d-4ac9-4c30-b349-e104e83cba53', 2268, 4032),
      q('f962a9b2-c8dc-4660-8b4a-664de541d0a9', 2268, 4032),
      q('87b52cf2-f87d-48b5-8fda-ff81b321d418', 1179, 1549),
      q('79c25b6c-ce5f-42f2-b12c-062792289f35', 1179, 1543),
      q('40005d2a-74c1-4fb7-8109-b9a3f7d95712', 1179, 1571),
      q('ecf778ad-a102-4ce9-9c6f-23012db14fc8', 1179, 1552),
      q('b1e558f5-5ad0-48d2-9b6d-03745cac3d18', 1179, 1573),
      q('3f6903ca-f774-4b66-9f21-5d0dbaee2be0', 1179, 1559),
      q('cfc2d519-5763-4c03-b633-b6bca3dae922', 1179, 1554),
      q('339acd6b-9a5d-48b7-87ce-d283b160d126', 2268, 4032),
      q('aa0a6834-7600-4d9c-a118-d0f6520cfadd', 2268, 4032),
      q('fa002b02-83d9-4ee2-87ef-67d25962081b', 2268, 4032),
      q('ecfe85a5-4711-4214-86e4-d5cfa547144f', 2268, 4032),
    ],
  },
  {
    name: 'Full kitchen',
    photos: [q('a90ec2ce-7af3-4f7f-96e6-c05865e17cb4', 1179, 1563), q('22067769-3fd4-4251-a99f-9b54532bf7bf', 1179, 1571)],
  },
  {
    name: 'Dining area',
    photos: [q('8f6e34c5-6087-4235-ae4c-f6ddc1452754', 2268, 4032), q('253b614b-90ed-4d96-a157-06592150d5b1', 1179, 1402)],
  },
  {
    name: 'Bedroom 1',
    features: [
      'Double bed',
      'Air conditioning',
      'Bed linen',
      'Clothes storage',
      'Essentials',
      'Extra pillows and blankets',
      'Hangers',
      'Heating',
      'Room-darkening blinds',
    ],
    photos: [
      q('049be299-7633-4be4-9909-3b3fbf027c75', 1179, 1552),
      q('91640ce2-b11f-4595-a9dc-cad51bcb2854', 1179, 1571),
      q('0fe43d87-862b-4a9c-963c-211fe319869a', 1179, 1557),
      q('425210b1-8950-4ba2-99a2-1040653e0c4e', 1179, 1574),
      q('86d2d4d7-a0e9-49e8-9627-44deb4e04493', 1179, 1574),
      q('88ebefa1-718b-460d-91f0-000285b167a6', 1179, 1541),
      q('b63b16d5-cf6f-45ac-a046-f78ba1c85b17', 1179, 883),
      q('991d55af-7d45-4c20-910c-f9a9e0f71b17', 1179, 1549),
      q('33c013a3-c2e7-41e7-bbdc-b0302499c1fd', 4284, 5712),
      q('b7c4ced6-8cf6-4128-bf9d-6aabcde60a06', 2268, 4032),
      q('8966fb16-45f2-47e4-8667-49a84e7c1379', 4284, 5712),
      q('83d0e347-439e-472c-a18d-346734a2af7f', 4284, 5712),
      q('e0fc7380-2323-49ea-b6a0-2be7146c692b', 4284, 5712),
      q('64efe1bb-25a9-491c-9f04-37fea52a6233', 4284, 5712),
    ],
  },
  {
    name: 'Bedroom 2',
    features: ['King bed', 'Sofa bed', 'Bed linen', 'Essentials', 'TV', 'Heating'],
    photos: [
      q('994ffa39-5733-422b-8c3b-e3c0824df267', 1179, 1565),
      q('6a17dccb-0c74-4d74-aec4-499ab34cfe51', 1179, 1562),
      q('9f99d111-0dc9-4eb7-b3e0-8c4cac94611d', 1179, 1555),
      q('e1736579-fbb7-45ac-97ea-83567ce4040b', 2268, 4032),
      q('a56031fa-7fce-47b4-b4a0-6de7b9d8348f', 1179, 1563),
      q('9a29f96e-3d8c-4de1-b0b2-8c5b4565a873', 2268, 4032),
    ],
  },
  {
    name: 'Bedroom 3',
    features: [
      'King bed',
      'Bed linen',
      'Clothes storage',
      'Essentials',
      'Extra pillows and blankets',
      'Hangers',
      'Heating',
      'TV',
      'Air conditioning',
    ],
    photos: [
      q('c423a31c-d36f-4df3-b9d0-e28cb6117cc7', 2268, 4032),
      q('30b9a8a7-8090-4ffb-8d88-a4ab10266721', 2268, 4032),
      q('52fabd94-b0e6-404b-89b8-dbeeb69b6d79', 1179, 1556),
      q('b99777b7-fa24-4ef0-9946-a51fc9476773', 1179, 1555),
      q('d31f2887-122f-44b9-b229-876ca7236a80', 1179, 873),
      q('e0f099ed-7fe7-4dbd-96f2-b8139b5226a8', 1179, 1554),
      q('bf09ad01-25d4-4394-b965-d7eca2da6128', 1179, 1554),
      q('8fc399c1-e5af-4b64-afff-ab95d07c2ed3', 1179, 1556),
    ],
  },
  { name: 'Full bathroom 1', photos: [q('f85c2564-faaf-4169-ac78-bb0a3d43ffa3', 1179, 1548)] },
  { name: 'Full bathroom 2', photos: [q('bb9af8d8-6164-44e0-8ef7-ca73645515bb', 1179, 1548)] },
  {
    name: 'Balcony',
    photos: [
      q('0ceb885e-68f5-4af0-9f59-ee34be606956', 1179, 1555),
      q('c4574710-a458-4303-b8dd-5dac8817c284', 1179, 1551),
      q('db73db81-a6d4-48ed-96ee-bccfbb38ee68', 1179, 1549),
    ],
  },
  {
    name: 'Exterior',
    photos: [q('6d19650f-d978-46a6-aff3-b0006d55b4d4', 1179, 1546), q('d3152879-0f57-4319-b47b-2dfa70815fd0', 1179, 1556)],
  },
  {
    name: 'Additional photos',
    photos: [
      q('5d164aa5-99f9-44a0-807e-700a014b5408', 1179, 1554),
      q('8b2a517d-c731-471c-9227-729daa894ec5', 1179, 1563),
      q('68d067b3-007a-4a0f-975d-9227b16ef4e7', 1179, 1552),
      q('d2a4a5b2-1c25-427d-b8e0-07f35afd6eb8', 1179, 1556),
      q('1c8c0d83-e666-43fc-a9af-786e2867ddf8', 1179, 1554),
      q('9ed63903-784d-4e4e-80b3-03d906960f6c', 975, 1554),
      q('34ff63ba-820e-4f4c-b873-7babcc2700ce', 1179, 1571),
      q('a293fa53-58dc-4c6d-b2a9-6774ae8d231c', 1179, 1539),
      q('adfce1ed-6dc8-4db8-b39d-19f788f45432', 1179, 1565),
      q('207fd4a1-254a-4265-a3a0-43e712518834', 1179, 1577),
      q('e6f16e89-3521-4c8e-8d58-c79d46a6da65', 1179, 1546),
    ],
  },
];

/** One of the listing's photos, by the start of its id. */
function quaintPhoto(id: string): StayPhoto {
  const photo = quaintRooms.flatMap((room) => room.photos).find((p) => p.src.startsWith(`${QUAINT}${id}`));
  if (!photo) throw new Error(`No listing photo ${id}`);
  return photo;
}

export const STAYS: Stay[] = [
  {
    // A stand-in slug: the stay takes its own name here once the host sends it.
    slug: 'guide',
    host: {
      note:
        'My sole purpose is to provide pocket-friendly and peaceful stays for which we only ask for cleanliness in return. Your small act of kindness would be highly appreciated if you treat this as your own home. I hope you’ll have a pleasant stay.',
    },
    rules: [
      {
        heading: 'During your stay',
        items: [
          { icon: 'quiet', title: 'No parties or events', detail: 'It’s a residential area, so please don’t make loud noises.' },
          { icon: 'speaker', title: 'No speakers or woofers', detail: 'A compact portable Bluetooth speaker is fine.' },
          { icon: 'guests', title: 'Tell the host about extra guests', detail: 'Extra guests aren’t allowed without informing the host.' },
          { icon: 'motor', title: 'Don’t turn on the motor yourself' },
          { icon: 'walls', title: 'Don’t stick anything on the walls' },
          {
            icon: 'garbage',
            title: 'Garbage goes out in the morning',
            detail: 'Collect it in the black polythene bag the host provides and keep it outside.',
          },
          { icon: 'power', title: 'Switch off the mains', detail: 'Before leaving the house.' },
        ],
      },
      {
        heading: 'Deposit and charges',
        items: [
          {
            icon: 'deposit',
            title: 'Refundable security deposit',
            detail: 'Refunded at checkout, subject to any damage to the property.',
          },
          { icon: 'clean', title: 'Cleaning fee: ₹1,000', detail: 'Applies if the place gets really dirty, as in hard to clean.' },
          { icon: 'damage', title: 'Damage is charged', detail: 'A penalty is charged for damage to any property.' },
        ],
      },
    ],
  },
  {
    // Mock data to try the design out: a public listing's details and photos, and places
    // around it researched from OpenStreetMap, the listing's own landmarks and Wikimedia
    // Commons. Distances run from the listing's map point, which is only near the home.
    slug: 'quaint-4bhk-gurugram',
    mock: true,
    name: 'Entire 4BHK-Quaint | Warm | Cozy',
    area: 'Gurugram, Haryana, India',
    kind: 'Entire rental unit in Gurugram, India',
    facts: ['12 guests', '4 bedrooms', '4 beds', '3 bathrooms'],
    // Mock check-in, Wi-Fi, address and host contact details for preview instead of "Ask your host".
    address: 'Flat 704, Tower B, Parkview Residency, Golf Course Ext. Rd, Sector 65, Gurugram 122018',
    checkIn: 'After 2:00 PM',
    checkOut: 'Before 11:00 AM',
    wifi: { network: 'QuaintHome-5G', password: 'cozystay2025' },
    host: {
      name: 'Falguni',
      phone: '+91 98765 43210',
      note:
        'Self check-in code and society gate pass are shared on WhatsApp on the morning of arrival. Reach out anytime during your stay — happy to help with local spots too.',
      since: '2 years hosting',
      about: ['Lives in India'],
      responseRate: '99%',
      responseTime: 'Within an hour',
      profileUrl: 'https://www.airbnb.co.in/rooms/1320782357177994775',
      otherStays: [
        {
          name: 'Sunlit Boho 2BHK Loft',
          area: 'DLF Phase 4, Gurugram',
          facts: '4 guests · 2 bedrooms',
          tag: 'Loft',
          url: 'https://www.airbnb.co.in/s/Gurugram--India/homes',
          photo: {
            src: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=960&q=80',
            w: 960,
            h: 640,
            alt: 'Sunlit living room of the loft apartment',
          },
        },
        {
          name: 'Terrace Courtyard Villa',
          area: 'C-Scheme, Jaipur',
          facts: '8 guests · 3 bedrooms',
          tag: 'Villa',
          url: 'https://www.airbnb.co.in/s/Jaipur--India/homes',
          photo: {
            src: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=960&q=80',
            w: 960,
            h: 640,
            alt: 'Modern villa exterior with terrace and pool',
          },
        },
        {
          name: 'Garden Studio Retreat',
          area: 'Panchsheel Park, New Delhi',
          facts: '2 guests · 1 bedroom',
          tag: 'Studio',
          url: 'https://www.airbnb.co.in/s/New-Delhi--India/homes',
          photo: {
            src: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=960&q=80',
            w: 960,
            h: 640,
            alt: 'Warm studio interior with natural light',
          },
        },
      ],
    },
    photos: {
      cover: ['15eb8a1a', '0ceb885e', '86d2d4d7', 'f8cba0be', '87b52cf2'].map(quaintPhoto),
      rooms: quaintRooms,
    },
    highlights: [
      {
        icon: 'pin',
        title: 'In a peaceful corner of Gurugram',
        detail: 'In a quiet, gated community surrounded by greenery, yet close to Gurugram’s dining and business hubs',
      },
      {
        icon: 'pot',
        title: 'Full kitchen with gas stove',
        detail: 'A fully equipped kitchen with a gas stove, blender, and all the cookware for meals at home',
      },
      {
        icon: 'clean',
        title: 'Spotless, homely, and well designed',
        detail: 'Guests highlight the thoughtful design, spotless cleanliness, and a space that feels like home',
      },
    ],
    about: {
      text: [
        'Welcome to your dream French boho escape—spacious, sunlit, and park-facing, it’s the kind of place where time slows down. Surrounded by greenery, this thoughtfully designed home has everything you need: cozy nooks for lounging, a perfect WFH setup, and every modern comfort wrapped in warmth and style. Just 5 minutes from Gurgaon’s energy, yet so peaceful you’ll forget the city exists. Whether you’re sipping coffee by the window or enjoying the quiet view, this is where you’ll want to be.',
      ],
      parts: [
        {
          heading: 'The space',
          // The listing has this in capitals; the words are the host's.
          text: [
            'Note: strictly no commercial photography or videography allowed without prior permission. Any violation of this rule will result in immediate checkout and reporting to the local authorities.',
          ],
        },
      ],
    },
    beds: [
      { room: 'Bedroom 1', beds: '1 double bed', photo: quaintPhoto('049be299') },
      { room: 'Bedroom 2', beds: '1 king bed, 1 sofa bed', photo: quaintPhoto('994ffa39') },
      { room: 'Bedroom 3', beds: '1 king bed', photo: quaintPhoto('c423a31c') },
    ],
    amenities: {
      preview: [
        'Kitchen',
        'Wifi',
        'Dedicated workspace',
        'Free parking on premises',
        'TV',
        'Washing machine',
        'Air conditioning',
        'Fridge',
        'Carbon monoxide alarm',
        'Smoke alarm',
      ],
      groups: [
        {
          heading: 'Bathroom',
          items: [
            { icon: 'spray', name: 'Cleaning products' },
            { icon: 'bottle', name: 'Shampoo' },
            { icon: 'drop', name: 'Hot water' },
            { icon: 'bottle', name: 'Shower gel' },
          ],
        },
        {
          heading: 'Bedroom and laundry',
          items: [
            { icon: 'washer', name: 'Washing machine' },
            { icon: 'essentials', name: 'Essentials', detail: 'Towels, bed sheets, soap and toilet paper' },
            { icon: 'hanger', name: 'Hangers' },
            { icon: 'bed', name: 'Bed linen' },
            { icon: 'pillow', name: 'Extra pillows and blankets' },
            { icon: 'blinds', name: 'Room-darkening blinds' },
            { icon: 'iron', name: 'Iron' },
            { icon: 'hanger', name: 'Clothes drying rack' },
            { icon: 'wardrobe', name: 'Clothes storage' },
          ],
        },
        {
          heading: 'Entertainment',
          items: [
            { icon: 'tv', name: 'TV' },
            { icon: 'game', name: 'Games console: PS4' },
            { icon: 'dumbbell', name: 'Exercise equipment' },
            { icon: 'book', name: 'Books and reading material' },
          ],
        },
        {
          heading: 'Heating and cooling',
          items: [
            { icon: 'snow', name: 'Air conditioning' },
            { icon: 'fan', name: 'Ceiling fan' },
            { icon: 'thermo', name: 'Heating' },
          ],
        },
        { heading: 'Home safety', items: [{ icon: 'firstaid', name: 'First aid kit' }] },
        {
          heading: 'Internet and office',
          items: [
            { icon: 'wifi', name: 'Wifi' },
            { icon: 'desk', name: 'Dedicated workspace' },
          ],
        },
        {
          heading: 'Kitchen and dining',
          items: [
            { icon: 'pot', name: 'Kitchen', detail: 'Space where guests can cook their own meals' },
            { icon: 'fridge', name: 'Fridge' },
            { icon: 'microwave', name: 'Microwave' },
            { icon: 'pot', name: 'Cooking basics', detail: 'Pots and pans, oil, salt and pepper' },
            { icon: 'eat', name: 'Crockery and cutlery', detail: 'Plates, bowls, cups, cutlery and other utensils' },
            { icon: 'fridge', name: 'Freezer' },
            { icon: 'stove', name: 'Gas cooker' },
            { icon: 'kettle', name: 'Kettle' },
            { icon: 'blender', name: 'Blender' },
            { icon: 'pot', name: 'Rice cooker' },
            { icon: 'table', name: 'Dining table' },
          ],
        },
        { heading: 'Parking and facilities', items: [{ icon: 'car', name: 'Free parking on premises' }] },
        {
          heading: 'Not included',
          items: [
            { icon: 'camera', name: 'Exterior security cameras on property', missing: true },
            { icon: 'washer', name: 'Tumble dryer', missing: true },
            {
              icon: 'alarm',
              name: 'Smoke alarm',
              detail: 'This place may not have a smoke detector. Check the house manual or call the host for details.',
              missing: true,
            },
            {
              icon: 'alarm',
              name: 'Carbon monoxide alarm',
              detail: 'This place may not have a carbon monoxide detector. Check the house manual or call the host for details.',
              missing: true,
            },
          ],
        },
      ],
    },
    rules: [
      {
        heading: 'During your stay',
        items: [
          { icon: 'guests', title: 'Up to 12 overnight guests' },
          { icon: 'pets', title: 'No pets' },
          { icon: 'smoke', title: 'No smoking', detail: 'Including vaping and e-cigarettes' },
          { icon: 'camera', title: 'No commercial photography', detail: 'Including commercial filming' },
        ],
      },
      {
        heading: 'Additional rules from the host',
        items: [
          {
            icon: 'clean',
            title: 'Leave the common areas clean',
            detail: 'And enjoyable for everyone: this is a residential property.',
          },
          { icon: 'door', title: 'Keep the balcony and main doors shut', detail: 'So no pests or rats get in.' },
          { icon: 'quiet', title: 'Keep noise to a minimum after 10 pm', detail: 'Out of respect for the neighbours.' },
          { icon: 'smoke', title: 'No smoking inside the house', detail: 'You can smoke on the balcony.' },
          {
            icon: 'heart',
            title: 'Treat everything here with love',
            detail: 'As much love as the hosts who curated this beautiful spot for you :)',
          },
        ],
      },
    ],
    safety: [
      {
        icon: 'alarm',
        title: 'Carbon monoxide alarm not reported',
        detail: 'The host hasn’t reported a carbon monoxide alarm on the property.',
      },
      { icon: 'alarm', title: 'Smoke alarm not reported', detail: 'The host hasn’t reported a smoke alarm on the property.' },
    ],
    location: {
      at: [28.40108, 77.07182],
      exact: false,
      label: 'Gurugram, Haryana, India',
      summary:
        'A high-rise skyline and rooftop bars define the urban core, while the Aravalli foothills add rocky slopes and open views.',
      pins: [
        { name: 'AIPL Joy Street', icon: 'store', at: [28.39209, 77.05938] },
        { name: 'Nirvana Courtyard', icon: 'store', at: [28.41416, 77.06582] },
        { name: 'M3M Cosmopolitan', icon: 'eat', at: [28.40194, 77.05987] },
      ],
    },
    nearby: [
      {
        heading: 'Places to eat nearby',
        topic: 'eat',
        icon: 'eat',
        places: [
          {
            name: 'Underdoggs Arena',
            kind: 'Sports bar',
            note: 'On Golf Course Extension Road',
            icon: 'glass',
            at: [28.40579, 77.06568],
            maps: maps('Underdoggs Arena, Golf Course Extension Road, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Veg_Bean_Burger_with_Fries.jpg/960px-Veg_Bean_Burger_with_Fries.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              3072,
              1728,
              'Kabirsabri',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Veg_Bean_Burger_with_Fries.jpg',
              'Photo: a burger at an Underdoggs',
            ),
          },
          {
            name: 'Dimm Yumm Summ',
            kind: 'Thai',
            note: 'At M3M Cosmopolitan',
            at: [28.40182, 77.05943],
            maps: maps('Dimm Yumm Summ, M3M Cosmopolitan, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Phat_Thai_kung_Chang_Khien_street_stall.jpg/960px-Phat_Thai_kung_Chang_Khien_street_stall.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              2500,
              2500,
              'Takeaway',
              'CC BY-SA 3.0',
              'https://commons.wikimedia.org/wiki/File:Phat_Thai_kung_Chang_Khien_street_stall.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Utsav FYB Health Cafe',
            kind: 'Cafe',
            note: 'At M3M Cosmopolitan',
            icon: 'cup',
            at: [28.40213, 77.05974],
            maps: maps('Utsav FYB Health Cafe, M3M Cosmopolitan, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Healthy_salad_bowl_%2842231145040%29.jpg/960px-Healthy_salad_bowl_%2842231145040%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              6000,
              4000,
              'Ella Olsson',
              'CC BY 2.0',
              'https://commons.wikimedia.org/wiki/File:Healthy_salad_bowl_(42231145040).jpg',
              'Representative image',
            ),
          },
          {
            name: 'Cafe Delhi Heights',
            kind: 'Restaurant',
            note: 'At AIPL Joy Street',
            at: [28.39203, 77.05938],
            maps: maps('Cafe Delhi Heights, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/North_Indian_Thali.JPG/960px-North_Indian_Thali.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              5184,
              3456,
              'Piyush Nimbalkar',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:North_Indian_Thali.JPG',
              'Representative image',
            ),
          },
          {
            name: 'Blue Tokai Coffee Roasters',
            kind: 'Coffee',
            note: 'At AIPL Joy Street, and at Nirvana Courtyard',
            icon: 'cup',
            at: [28.39205, 77.05931],
            maps: maps('Blue Tokai Coffee Roasters, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://upload.wikimedia.org/wikipedia/commons/b/b1/Blue_Tokai_Goa_Cafe_Entrance.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
              559,
              745,
              'Sasthana5',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Blue_Tokai_Goa_Cafe_Entrance.jpg',
              'Photo: Blue Tokai in Goa',
            ),
          },
          {
            name: 'Chaayos',
            kind: 'Tea',
            note: 'At AIPL Joy Street',
            icon: 'cup',
            at: [28.3919, 77.05917],
            maps: maps('Chaayos, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Chaayos_Tea_at_ITU_WTSA.jpg/960px-Chaayos_Tea_at_ITU_WTSA.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              2448,
              3264,
              'Dev Jadiya',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Chaayos_Tea_at_ITU_WTSA.jpg',
              'Photo: Chaayos chai at an event',
            ),
          },
          {
            name: 'Tossin Pizza',
            kind: 'Pizza',
            note: 'At AIPL Joy Street',
            icon: 'pizza',
            at: [28.39205, 77.05896],
            maps: maps('Tossin Pizza, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/Tossin_Pizza_Cheesy_Pizza.jpg/960px-Tossin_Pizza_Cheesy_Pizza.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              3578,
              4771,
              'TossinPizza',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Tossin_Pizza_Cheesy_Pizza.jpg',
              'Photo from Tossin Pizza',
            ),
          },
          {
            name: 'Sandburgs',
            kind: 'Burgers and sandwiches',
            note: 'At AIPL Joy Street',
            at: [28.39217, 77.05895],
            maps: maps('Sandburgs, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Eldostburgare_June_2020_01.jpg/960px-Eldostburgare_June_2020_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              2040,
              1362,
              'ArildV',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Eldostburgare_June_2020_01.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Haldiram’s',
            kind: 'Indian',
            note: 'At AIPL Joy Street',
            at: [28.39185, 77.05894],
            maps: maps('Haldiram’s, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Haldiram_SouthIndian.JPG/960px-Haldiram_SouthIndian.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              3008,
              2000,
              'Jpatokal at Wikivoyage',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Haldiram_SouthIndian.JPG',
              'Photo: a Haldiram’s in Gurgaon',
            ),
          },
          {
            name: 'Floks',
            kind: 'Pub',
            note: 'At AIPL Joy Street',
            icon: 'glass',
            at: [28.39253, 77.05916],
            maps: maps('Floks, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/A_pub_pint.jpg/960px-A_pub_pint.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              1536,
              2048,
              '55belgianbeerfan',
              'CC0',
              'https://commons.wikimedia.org/wiki/File:A_pub_pint.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Madison and Pike',
            kind: 'Cafe',
            note: 'At Nirvana Courtyard',
            icon: 'cup',
            at: [28.41442, 77.06548],
            maps: maps('Madison and Pike, Nirvana Courtyard, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Coffee_and_croissant_at_Espresso_House_in_Turku.jpg/960px-Coffee_and_croissant_at_Espresso_House_in_Turku.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              4608,
              3456,
              'JIP',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Coffee_and_croissant_at_Espresso_House_in_Turku.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Fes Cafe & Desserts',
            kind: 'Cafe and desserts',
            note: 'At Nirvana Courtyard',
            icon: 'cake',
            at: [28.41404, 77.06544],
            maps: maps('Fes Cafe & Desserts, Nirvana Courtyard, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Chocolate_ice_cream_and_warm_waffle.jpg/960px-Chocolate_ice_cream_and_warm_waffle.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              1536,
              2048,
              'Tsaenmai',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Chocolate_ice_cream_and_warm_waffle.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Bikanerwala',
            kind: 'Restaurant',
            at: [28.41617, 77.08476],
            maps: mapsAt([28.41617, 77.08476]),
            photo: commons(
              'https://upload.wikimedia.org/wikipedia/commons/d/dc/Chhole_Bathure-_Bikanerwala%2C_Faridabad.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
              960,
              720,
              'Shivkumar Birnale',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Chhole_Bathure-_Bikanerwala,_Faridabad.jpg',
              'Photo: Bikanerwala in Faridabad',
            ),
          },
          {
            name: 'M3M 65th Avenue',
            kind: 'Food street',
            distance: 'Sector 65',
            note: 'Lazeez Affaire, Singh Sahib, Rubato Bistro and more',
            icon: 'store',
            maps: maps('M3M 65th Avenue, Sector 65, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Non_veg_tandoori.jpg/960px-Non_veg_tandoori.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              1139,
              1256,
              'Itsmik12',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Non_veg_tandoori.jpg',
              'Representative image',
            ),
          },
          {
            name: 'Worldmark 65',
            kind: 'Restaurants and bars',
            distance: 'Sector 65',
            note: 'Houz Cafe & Bar, Spillhouse, YouMee and more',
            icon: 'store',
            maps: maps('Worldmark 65, Sector 65, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/Colorful_cocktails_with_fresh_ingredients_displayed_on_a_bar_counter.jpg/960px-Colorful_cocktails_with_fresh_ingredients_displayed_on_a_bar_counter.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              4928,
              3264,
              'Shixart1985',
              'CC BY 2.0',
              'https://commons.wikimedia.org/wiki/File:Colorful_cocktails_with_fresh_ingredients_displayed_on_a_bar_counter.jpg',
              'Representative image',
            ),
          },
        ],
      },
      {
        heading: 'Things to do nearby',
        topic: 'do',
        icon: 'explore',
        places: [
          {
            name: 'AIPL Joy Street',
            kind: 'Shops, food and a cinema',
            icon: 'store',
            at: [28.39209, 77.05938],
            maps: maps('AIPL Joy Street, Gurugram'),
          },
          {
            name: 'PVR Cinemas',
            kind: 'Cinema',
            note: 'At AIPL Joy Street',
            icon: 'film',
            at: [28.39254, 77.05901],
            maps: maps('PVR Cinemas, AIPL Joy Street, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/PVR_Cinemas.jpg/960px-PVR_Cinemas.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              2592,
              1944,
              'Tarun Mitra at English Wikipedia',
              'CC BY 3.0',
              'https://commons.wikimedia.org/wiki/File:PVR_Cinemas.jpg',
              'Photo: PVR Vikas Puri, Delhi',
            ),
          },
          {
            name: 'Nirvana Courtyard',
            kind: 'Cafes and shops',
            icon: 'store',
            at: [28.41416, 77.06582],
            maps: maps('Nirvana Courtyard, Nirvana Country, Gurugram'),
          },
          {
            name: 'Bestech Central Square',
            kind: 'Mall',
            icon: 'store',
            at: [28.42141, 77.09062],
            maps: maps('Bestech Central Square Mall, Gurugram', 'ChIJe_21EucjDTkRQGwFpj6OtiM'),
          },
          {
            name: 'Tau Devi Lal Bio-Diversity Park',
            kind: 'Park',
            icon: 'tree',
            at: [28.4326, 77.09114],
            maps: maps('Tau Devi Lal Bio-Diversity Park, Gurugram', 'ChIJ34_JcBcZDTkRywxShBmkWe8'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Indian_Robin_Gurgaon_Botanical_Garden.jpg/960px-Indian_Robin_Gurgaon_Botanical_Garden.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              3867,
              3102,
              'Subhapal3187',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Indian_Robin_Gurgaon_Botanical_Garden.jpg',
              'An Indian robin in the park',
            ),
          },
          {
            name: 'The Paintball Rocks',
            kind: 'Paintball',
            icon: 'target',
            at: [28.41343, 77.11963],
            maps: maps('The Paintball Rocks, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/20080831_paintball_IMG_3805.jpg/960px-20080831_paintball_IMG_3805.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              4272,
              2848,
              'Piotr VaGla Waglowski',
              'Public domain',
              'https://commons.wikimedia.org/wiki/File:20080831_paintball_IMG_3805.jpg',
              'Representative image',
            ),
          },
          {
            name: 'The Comedy Theatre',
            kind: 'Comedy club',
            note: 'At Central Plaza Mall',
            icon: 'mic',
            at: [28.44321, 77.10061],
            maps: maps('The Comedy Theatre, Central Plaza Mall, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Stand-up_comedy_-_Stage_-_crop.jpg/960px-Stand-up_comedy_-_Stage_-_crop.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              1237,
              1589,
              'Carlos Delgado',
              'CC BY-SA 3.0',
              'https://commons.wikimedia.org/wiki/File:Stand-up_comedy_-_Stage_-_crop.jpg',
              'Representative image',
            ),
          },
          {
            name: 'DLF Golf and Country Club',
            kind: 'Golf',
            icon: 'flag',
            at: [28.45553, 77.107],
            maps: maps('DLF Golf and Country Club, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/DZ6_2470_Perfect_day_on_the_green_-_calm_skies_crisp_fairways_and_a_flag_waiting_for_the_next_putt.jpg/960px-DZ6_2470_Perfect_day_on_the_green_-_calm_skies_crisp_fairways_and_a_flag_waiting_for_the_next_putt.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              6048,
              4024,
              'PattayaPatrol',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:DZ6_2470_Perfect_day_on_the_green_-_calm_skies_crisp_fairways_and_a_flag_waiting_for_the_next_putt.jpg',
              'Representative image',
            ),
          },
          {
            name: 'DLF Galleria Market',
            kind: 'Market',
            at: [28.46729, 77.08176],
            maps: maps('DLF Galleria Market, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/DLF_Galleria%2C_Gurgaon_at_Night.jpg/960px-DLF_Galleria%2C_Gurgaon_at_Night.jpg',
              800,
              600,
              'Slyronit',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:DLF_Galleria,_Gurgaon_at_Night.jpg',
            ),
          },
          {
            name: 'Leisure Valley Park',
            kind: 'Park',
            icon: 'tree',
            at: [28.46893, 77.06644],
            maps: maps('Leisure Valley Park, Sector 29, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Red-wattled_Lapwing%2C_Leisure_Valley_Park%2C_Gurgaon.jpg/960px-Red-wattled_Lapwing%2C_Leisure_Valley_Park%2C_Gurgaon.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
              4857,
              3238,
              'Ronit Bhattacharjee',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Red-wattled_Lapwing,_Leisure_Valley_Park,_Gurgaon.jpg',
              'A lapwing in the park',
            ),
          },
        ],
      },
      {
        heading: 'Worth the drive',
        topic: 'trips',
        icon: 'explore',
        places: [
          {
            name: 'DLF Cyber Hub',
            kind: 'Restaurants and bars',
            at: [28.4963, 77.0892],
            maps: maps('DLF Cyber Hub, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/DLF_Cyber_Hub%2C_Gurgaon.jpg/960px-DLF_Cyber_Hub%2C_Gurgaon.jpg',
              800,
              555,
              'Slyronit',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:DLF_Cyber_Hub,_Gurgaon.jpg',
            ),
          },
          {
            name: 'Ambience Mall',
            kind: 'Mall',
            at: [28.50426, 77.0972],
            maps: maps('Ambience Mall, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Ambience_Mall%2C_Gurgaon%2C_Entrance_1.jpg/960px-Ambience_Mall%2C_Gurgaon%2C_Entrance_1.jpg',
              800,
              533,
              'Slyronit',
              'CC BY-SA 4.0',
              'https://commons.wikimedia.org/wiki/File:Ambience_Mall,_Gurgaon,_Entrance_1.jpg',
            ),
          },
          {
            name: 'Damdama Lake',
            kind: 'Lake',
            note: 'Near Sohna',
            at: [28.30728, 77.1306],
            maps: maps('Damdama Lake, Sohna'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Haryana_Tourism_restaurant_on_Damdama_Lake.JPG/960px-Haryana_Tourism_restaurant_on_Damdama_Lake.JPG',
              800,
              600,
              'Ekabhishek',
              'CC BY-SA 3.0',
              'https://commons.wikimedia.org/wiki/File:Haryana_Tourism_restaurant_on_Damdama_Lake.JPG',
            ),
          },
          {
            name: 'Sultanpur National Park',
            kind: 'Bird sanctuary',
            at: [28.46001, 76.88897],
            maps: maps('Sultanpur National Park, Gurugram'),
            photo: commons(
              'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Sultanpur_bird_sanctuary_lake.jpg/960px-Sultanpur_bird_sanctuary_lake.jpg',
              800,
              465,
              'MTNX15',
              'CC BY 4.0',
              'https://commons.wikimedia.org/wiki/File:Sultanpur_bird_sanctuary_lake.jpg',
            ),
          },
          {
            name: 'Heritage Transport Museum',
            kind: 'Museum',
            note: 'Near Taoru',
            icon: 'museum',
            at: [28.25298, 76.92437],
            maps: maps('Heritage Transport Museum, Taoru'),
          },
        ],
      },
      {
        heading: 'Essentials nearby',
        topic: 'essentials',
        icon: 'essentials',
        places: [
          {
            name: 'CK Birla Hospital',
            kind: 'Hospital',
            icon: 'hospital',
            at: [28.42367, 77.06156],
            maps: maps('CK Birla Hospital, Gurugram'),
          },
          {
            name: 'Park Hospital',
            kind: 'Hospital',
            icon: 'hospital',
            at: [28.42014, 77.04873],
            maps: maps('Park Hospital Gurgaon'),
          },
          {
            name: 'Artemis Hospital',
            kind: 'Hospital',
            icon: 'hospital',
            at: [28.43113, 77.07182],
            maps: maps('Artemis Hospital, Sector 51, Gurugram'),
          },
          {
            name: 'Apollo Pharmacy',
            kind: 'Pharmacy',
            icon: 'pill',
            at: [28.425, 77.06815],
            maps: mapsAt([28.425, 77.06815]),
          },
          {
            name: 'SODHI’S',
            kind: 'Supermarket',
            note: 'At AIPL Joy Street',
            icon: 'cart',
            at: [28.39197, 77.05895],
            maps: maps('Sodhi’s supermarket, AIPL Joy Street, Gurugram'),
          },
          {
            name: 'J mart',
            kind: 'Supermarket',
            icon: 'cart',
            at: [28.41618, 77.06112],
            maps: mapsAt([28.41618, 77.06112]),
          },
          {
            name: 'SBI ATM',
            kind: 'ATM',
            icon: 'atm',
            at: [28.41271, 77.05536],
            maps: mapsAt([28.41271, 77.05536]),
          },
          {
            name: 'Sector 55-56',
            kind: 'Rapid Metro station',
            icon: 'train',
            at: [28.42336, 77.10513],
            maps: maps('Sector 55-56 Rapid Metro station, Gurugram'),
          },
          {
            name: 'Sector 51 Police Station',
            kind: 'Police',
            icon: 'shield',
            at: [28.42817, 77.05989],
            maps: maps('Police Station Sector 51, Gurugram'),
          },
        ],
      },
    ],
    reviews: {
      rating: 4.9,
      count: 128,
      url: maps('Entire 4BHK Quaint Warm Cozy, Sector 65, Gurugram'),
      writeUrl: maps('Entire 4BHK Quaint Warm Cozy, Sector 65, Gurugram'),
      highlights: [
        {
          author: 'Aarav M.',
          date: '2 weeks ago',
          rating: 5,
          text: 'Warm boho interiors and spotless rooms. Quiet gated lane yet 5 minutes from Golf Course Ext. Road cafes.',
        },
        {
          author: 'Neha S.',
          date: 'Last month',
          rating: 5,
          text: 'Hosted a family weekend for 8 — kitchen was fully stocked, fast Wi-Fi for work calls, and smooth check-in.',
        },
      ],
    },
    instagram: {
      handle: 'quainthome.gurugram',
      url: 'https://www.instagram.com/quainthome.gurugram/',
      bio: 'Sunlit corners, stay reels & local Gurugram picks from the house.',
      photos: ['15eb8a1a', '0ceb885e', '86d2d4d7', 'f8cba0be'].map(quaintPhoto),
    },
    source: { name: 'Airbnb', url: 'https://www.airbnb.co.in/rooms/1320782357177994775' },
  },
];

export const stayBySlug = (slug: string): Stay | undefined => STAYS.find((s) => s.slug === slug);
