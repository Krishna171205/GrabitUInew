/**
 * In-room guides for hotels: the page a guest opens from the QR code on a key-card sleeve or
 * the desk, at /hotel/<slug>. Kept as data, like ./stays.ts, so a second hotel is a new entry
 * rather than a new page.
 *
 * Two kinds of fact go in, and they are kept apart. The hotel's own (its times, Wi-Fi,
 * extensions, restaurants, services and rules) come from the hotel. The city's (getting in
 * from the airport, what the law asks at check-in, emergency numbers, places around, local
 * tips) are researched, and `sources` says where each came from, for the page's footer.
 */
import { formatHours, type HotelHours, type HotelWindow } from '@/lib/hotel/hours';
import type { LatLng, StayCredit, StayIconName, StayPhoto, StayPlace } from './stays';
import { MOR_KOTHI_MENU, type HotelMenu } from './hotelMenu';

/** Icons the hotel guide draws itself, on top of the stay guide's set. */
export type HotelOwnIcon =
  | 'wrench'
  | 'plus'
  | 'minus'
  | 'cloche'
  | 'sun'
  | 'send'
  | 'walk'
  | 'edit'
  | 'key'
  | 'clock'
  | 'luggage'
  | 'bell'
  | 'plane'
  | 'receipt'
  | 'idcard'
  | 'passport'
  | 'card'
  | 'briefcase'
  | 'safe'
  | 'spa'
  | 'air'
  | 'pool'
  | 'dnd'
  | 'towel'
  | 'rupee'
  | 'temple'
  | 'bag'
  | 'wheelchair'
  | 'fog'
  | 'plug'
  | 'alert'
  | 'mail'
  | 'moon'
  | 'doctor'
  | 'chat'
  | 'language';

/** Any icon a hotel's data can name: the stay guide's, the hotel's own, and the stay guide's phone. */
export type HotelIconName = StayIconName | HotelOwnIcon | 'phone';

/** One thing a guest can scan: an icon, a short title and a line of detail. */
export interface HotelItem {
  icon: HotelIconName;
  title: string;
  detail?: string;
  /** Opening hours or a time, shown as a chip: "6 AM–10 PM". */
  when?: string;
  /** The in-room extension that reaches it: "3". */
  dial?: string;
  /** Its hours, for "Open till 10 PM". */
  open?: HotelHours;
  /** The request (an id in the hotel's `requests`) that asks for it from the guide. */
  request?: string;
  /** A photo for its tile: an example of the kind of thing, captioned as one, unless it's the hotel's own. */
  photo?: HotelPhoto;
}

/** One of the first things to sort once in the room, ticked off on the guest's phone. */
export interface HotelSettle {
  /** Keys the tick. */
  id: string;
  icon: HotelIconName;
  title: string;
  detail: string;
  /** One thing to do about it: copy a name, ask the team, see the extensions or go to a page of the guide. */
  action?:
    | { copy: string; label: string }
    | { request: string; label: string }
    | { dial: true; label: string }
    | { href: string; label: string };
  /** A photo for settling in, in the slides at the top: an example, captioned as one. */
  photo?: HotelPhoto;
}

/** How a request asks what the guest needs. */
export type HotelAsk =
  /** How many: towels, bottles of water. `noun` is the one and the many. */
  | { kind: 'count'; max: number; noun: readonly [string, string] }
  /** One option, or with `multi` any number of them. */
  | { kind: 'pick'; prompt: string; options: string[]; multi?: boolean }
  /** A time of day, as for a wake-up call. */
  | { kind: 'time'; prompt: string }
  /** In the guest's own words. */
  | { kind: 'note'; prompt: string }
  /** Nothing more to say: an iron and board. */
  | { kind: 'none' };

/** Something a guest can ask the hotel's team for from the guide. */
export interface HotelRequestType {
  id: string;
  label: string;
  icon: HotelIconName;
  /** Who it goes to: "Housekeeping". */
  team: string;
  ask: HotelAsk;
  /** An optional note asked for alongside: "Tell us a little more". */
  note?: string;
  /** A line about it in the request sheet. */
  hint?: string;
  /** What happens to it, in order. The default is sent, seen, on the way, done. */
  steps?: string[];
  /** On the home screen's grid of quick requests. */
  quick?: boolean;
  /** A photo for it in the slides at the top: an example, captioned as one. */
  photo?: HotelPhoto;
}

export interface HotelDial {
  label: string;
  /** What to press on the room phone: "0", or "7 + room". */
  ext: string;
  icon: HotelIconName;
}

/** A restaurant, bar or in-room menu. */
export interface HotelOutlet {
  name: string;
  /** What it serves: "All-day dining · North Indian and continental". */
  kind: string;
  icon: HotelIconName;
  /** Where in the hotel: "Ground floor". */
  where: string;
  /** By meal, or one line with no label. */
  hours: { label?: string; open: HotelHours }[];
  note?: string;
  dial?: string;
  /** In-room dining, ordered from the guide's menu. */
  menu?: boolean;
  /** A dish from the in-room menu, by id, whose photo stands for it in the slides at the top. */
  dish?: string;
  /** Or, with no dish of its own on the menu (a bar), a photo for it there. */
  photo?: HotelPhoto;
}

/** A photo, credited as its licence asks. `caption` says what it shows when that isn't the place. */
export type HotelPhoto = StayPhoto & { credit: StayCredit; caption?: string };

export type HotelPlace = Omit<StayPlace, 'icon' | 'photo'> & { icon?: HotelIconName; photo?: HotelPhoto };

/**
 * What a group of places is for: eating, things to do and shopping are rows of cards near
 * the hotel, essentials a plain list, and trips the places worth a cab ride.
 */
export type HotelTopic = 'eat' | 'do' | 'shop' | 'essentials' | 'trips';

export interface HotelHelpline {
  /** Dialled as it is: "112". */
  number: string;
  label: string;
  note?: string;
}

/** A word or two of the local language, written as it is read there and as it sounds. */
export interface HotelPhrase {
  /** In its own script. */
  local: string;
  say: string;
  means: string;
}

export interface HotelSource {
  name: string;
  url: string;
  /** What on the page it backs up: "Helplines". */
  for: string;
}

export interface Hotel {
  slug: string;
  /**
   * Made up to show the design, not a real hotel. The page says so at the top, on the key
   * card and in the footer, and keeps its researched city facts apart from the examples.
   */
  mock?: boolean;
  name: string;
  /** Neighbourhood and city, under the name: "Connaught Place, New Delhi". */
  area: string;
  /** The city the tips are about: "Delhi". */
  city: string;
  /** For cabs and deliveries, shown with a copy button. */
  address?: string;
  /** The address in the local script, large on the card a guest shows a driver. */
  addressLocal?: string;
  /** The hotel's clock, an IANA zone: what's open now, and when food can come. */
  timeZone: string;
  checkIn: { time: string; note?: string };
  /** `at`, 24-hour, lets the guide remind guests on the morning. */
  checkOut: { time: string; at?: string; note?: string };
  wifi?: { network: string; password?: string; how?: string };
  frontDesk: { dial: string; hours: string };
  /** `dish`, an id on the in-room menu, gives the slides at the top a photo for it. */
  breakfast?: { hours: HotelHours; where: string; dish?: string };
  /** The first things to sort once in the room, in the order to do them. */
  settle: HotelSettle[];
  /** What guests can ask the team for from the guide. */
  requests: HotelRequestType[];
  /** In-room dining, to order from the guide. */
  menu?: HotelMenu;
  /** The room phone's extensions. */
  dial: HotelDial[];
  /** One line under them: "For an outside line, dial 9 first." */
  dialNote?: string;
  arrive: { gettingHere: HotelItem[]; atCheckIn: HotelItem[] };
  /** In the room, most asked-about first: the page shows a few and folds the rest. */
  room: HotelItem[];
  dining: HotelOutlet[];
  services: HotelItem[];
  rules: HotelItem[];
  location: {
    at: LatLng;
    /** false when the point is only the area, as for a sample hotel with no address. */
    exact: boolean;
    label: string;
    /** `side` puts a label east or west of its pin; by default it points away from the middle. */
    pins?: { name: string; icon: HotelIconName; at: LatLng; side?: 'east' | 'west' }[];
  };
  nearby: { heading: string; topic: HotelTopic; icon: HotelIconName; places: HotelPlace[] }[];
  tips: HotelItem[];
  phrases?: HotelPhrase[];
  checkout: HotelItem[];
  help: { lines: HotelHelpline[]; places: HotelPlace[] };
  sources: HotelSource[];
}

/** A Google Maps search for a place by name and area. */
const maps = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/** An openly licensed photo, credited as its licence asks. */
const photo = (
  src: string,
  w: number,
  h: number,
  author: string,
  license: string,
  url: string,
  caption?: string,
): HotelPhoto => ({ src, w, h, credit: { author, license, url }, ...(caption ? { caption } : {}) });

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const THUMB = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';

/**
 * A sample hotel in Connaught Place, to try the design with. The name was checked against
 * Delhi's hotels so it isn't one of them. Everything under "the hotel's own" is an example;
 * the Delhi facts, places and numbers are real, from the sources listed at the end.
 */
const MOR_KOTHI_WIFI = 'MorKothi-Guest';
const MOR_KOTHI_BREAKFAST: HotelWindow = { from: '07:00', to: '10:30' };

const MOR_KOTHI: Hotel = {
  slug: 'mor-kothi',
  mock: true,
  name: 'Mor Kothi',
  area: 'Connaught Place, New Delhi',
  city: 'Delhi',
  address: 'Mor Kothi, Connaught Place, New Delhi 110001',
  addressLocal: 'मोर कोठी, कनॉट प्लेस, नई दिल्ली 110001',
  timeZone: 'Asia/Kolkata',

  // The hotel's own: examples.
  checkIn: { time: '2:00 PM', note: 'Earlier if your room is ready' },
  checkOut: { time: '12 noon', at: '12:00', note: 'Later on request' },
  wifi: { network: MOR_KOTHI_WIFI, how: 'Sign in with your room number and last name.' },
  frontDesk: { dial: '0', hours: 'Open 24 hours' },
  breakfast: { hours: [MOR_KOTHI_BREAKFAST], where: 'The restaurant, ground floor', dish: 'chole-bhature' },
  settle: [
    {
      id: 'wifi',
      icon: 'wifi',
      title: 'Get online',
      detail: `Join ${MOR_KOTHI_WIFI} and sign in with your room number and last name.`,
      action: { copy: MOR_KOTHI_WIFI, label: 'Copy name' },
      photo: photo(
        `${THUMB}b/b8/Rumsd%C3%B6rr%2C_Rica_Talk_Hotel.jpg/960px-Rumsd%C3%B6rr%2C_Rica_Talk_Hotel.jpg`,
        1629,
        2019,
        'Wolfgangus Mozart',
        'Public domain',
        `${COMMONS}Rumsd%C3%B6rr,_Rica_Talk_Hotel.jpg`,
        'Another hotel’s door',
      ),
    },
    {
      id: 'power',
      icon: 'key',
      title: 'Switch the power on',
      detail: 'Slot your key card into the holder by the door for the lights and AC.',
    },
    {
      id: 'phone',
      icon: 'phone',
      title: 'Know your room phone',
      detail: 'Dial 0 for the front desk, 2 for food and 3 for housekeeping.',
      action: { dial: true, label: 'All numbers' },
    },
    { id: 'safe', icon: 'safe', title: 'Lock away valuables', detail: 'The safe is in the wardrobe. Set your own four-digit code.' },
    { id: 'water', icon: 'bottle', title: 'Drink bottled water', detail: 'Two bottles a day are on us. Don’t drink from the tap.' },
    { id: 'exit', icon: 'door', title: 'Find your way out', detail: 'The fire exit plan is on the back of your door.' },
    {
      id: 'breakfast',
      icon: 'cup',
      title: `Breakfast is ${formatHours([MOR_KOTHI_BREAKFAST])}`,
      detail: 'In the restaurant on the ground floor, or have it brought to your room.',
      action: { href: 'dining#breakfast', label: 'Breakfast menu' },
    },
    {
      id: 'checkout',
      icon: 'clock',
      title: 'Checkout is at 12 noon',
      detail: 'Need the room for longer? Ask by the night before.',
      action: { request: 'late', label: 'Ask for late checkout' },
    },
  ],
  requests: [
    {
      id: 'towels',
      label: 'Towels',
      icon: 'towel',
      team: 'Housekeeping',
      ask: { kind: 'count', max: 4, noun: ['towel', 'towels'] },
      quick: true,
      photo: photo(
        `${THUMB}5/57/Zusammengelegte_Handt%C3%BCcher.jpg/960px-Zusammengelegte_Handt%C3%BCcher.jpg`,
        2271,
        1944,
        'Mattes',
        'Public domain',
        `${COMMONS}Zusammengelegte_Handt%C3%BCcher.jpg`,
        'Folded towels',
      ),
    },
    {
      id: 'toiletries',
      label: 'Toiletries',
      icon: 'essentials',
      team: 'Housekeeping',
      ask: {
        kind: 'pick',
        prompt: 'What do you need?',
        multi: true,
        options: ['Toothbrush and paste', 'Shaving kit', 'Comb', 'Shower cap', 'Sanitary pads', 'Sewing kit'],
      },
      quick: true,
    },
    {
      id: 'pillows',
      label: 'Pillows',
      icon: 'pillow',
      team: 'Housekeeping',
      ask: { kind: 'pick', prompt: 'Which kind?', options: ['A firmer pillow', 'A softer pillow', 'One more pillow'] },
      quick: true,
    },
    {
      id: 'water',
      label: 'Water',
      icon: 'bottle',
      team: 'Housekeeping',
      ask: { kind: 'count', max: 4, noun: ['bottle of water', 'bottles of water'] },
      quick: true,
    },
    {
      id: 'cleaning',
      label: 'Clean my room',
      icon: 'clean',
      team: 'Housekeeping',
      ask: { kind: 'pick', prompt: 'When should we come?', options: ['Now', 'In an hour', 'This afternoon'] },
      hint: 'Rooms are made up between 9 AM and 5 PM.',
      quick: true,
    },
    {
      id: 'fix',
      label: 'Fix something',
      icon: 'wrench',
      team: 'Maintenance',
      ask: {
        kind: 'pick',
        prompt: 'What isn’t working?',
        options: ['AC', 'TV', 'Wi-Fi', 'Lights', 'Hot water', 'Toilet or drain', 'Something else'],
      },
      note: 'Tell us a little more (optional)',
      quick: true,
    },
    {
      id: 'wakeup',
      label: 'Wake-up call',
      icon: 'alarm',
      team: 'Front desk',
      ask: { kind: 'time', prompt: 'Wake me at' },
      steps: ['Sent', 'Set'],
      quick: true,
    },
    {
      id: 'late',
      label: 'Late checkout',
      icon: 'clock',
      team: 'Front desk',
      ask: {
        kind: 'pick',
        prompt: 'Till when?',
        options: ['Till 2 PM · free if we can', 'Till 6 PM · half a night’s rate', 'After 6 PM · a full night'],
      },
      steps: ['Sent', 'Seen', 'Confirmed'],
      quick: true,
      photo: photo(
        `${THUMB}d/d4/Turndown_service_%289285555655%29.jpg/960px-Turndown_service_%289285555655%29.jpg`,
        4608,
        3456,
        'Kirt Edblom',
        'CC BY-SA 2.0',
        `${COMMONS}Turndown_service_(9285555655).jpg`,
        'Another hotel’s room',
      ),
    },
    { id: 'blanket', label: 'Extra blanket', icon: 'bed', team: 'Housekeeping', ask: { kind: 'count', max: 2, noun: ['blanket', 'blankets'] } },
    { id: 'iron', label: 'Iron and board', icon: 'iron', team: 'Housekeeping', ask: { kind: 'none' } },
    {
      id: 'purifier',
      label: 'Air purifier',
      icon: 'air',
      team: 'Housekeeping',
      ask: { kind: 'none' },
      hint: 'Free. Worth having in winter, when Delhi’s air is at its worst.',
    },
    {
      id: 'laundry',
      label: 'Laundry pickup',
      icon: 'washer',
      team: 'Housekeeping',
      ask: { kind: 'pick', prompt: 'What needs doing?', multi: true, options: ['Wash and iron', 'Iron only', 'Dry clean'] },
      hint: 'Back the same evening if we have it by 10 AM.',
    },
    {
      id: 'bags',
      label: 'Help with bags',
      icon: 'luggage',
      team: 'Bell desk',
      ask: { kind: 'pick', prompt: 'What would help?', options: ['Collect them from my room', 'Keep them after checkout'] },
    },
    {
      id: 'cab',
      label: 'Book a car',
      icon: 'car',
      team: 'Concierge',
      ask: { kind: 'note', prompt: 'Where to, and when?' },
      steps: ['Sent', 'Seen', 'Booked'],
    },
    {
      id: 'airport',
      label: 'Airport drop',
      icon: 'plane',
      team: 'Concierge',
      ask: { kind: 'note', prompt: 'Your flight, and when it leaves' },
      hint: 'Book at least six hours ahead.',
      steps: ['Sent', 'Seen', 'Booked'],
    },
    {
      id: 'spa',
      label: 'Book the spa',
      icon: 'spa',
      team: 'Spa',
      ask: { kind: 'note', prompt: 'What you’d like, and when' },
      steps: ['Sent', 'Seen', 'Booked'],
    },
    {
      id: 'concierge',
      label: 'Ask the concierge',
      icon: 'key',
      team: 'Concierge',
      ask: { kind: 'note', prompt: 'A tour, train tickets, a table for dinner…' },
    },
    { id: 'other', label: 'Something else', icon: 'chat', team: 'Front desk', ask: { kind: 'note', prompt: 'Tell us what you need' } },
  ],
  menu: MOR_KOTHI_MENU,
  dial: [
    { label: 'Front desk', ext: '0', icon: 'bell' },
    { label: 'In-room dining', ext: '2', icon: 'eat' },
    { label: 'Housekeeping', ext: '3', icon: 'clean' },
    { label: 'Concierge', ext: '4', icon: 'key' },
    { label: 'Spa and gym', ext: '5', icon: 'spa' },
    { label: 'Another room', ext: '7 + room', icon: 'phone' },
  ],
  dialNote: 'For an outside line, dial 9 first.',

  arrive: {
    // Researched: Delhi Airport and Delhi Metro.
    gettingHere: [
      {
        icon: 'plane',
        title: 'From the airport by metro',
        detail:
          'The Airport Express runs from Terminal 3 to Shivaji Stadium in about 20 minutes; from there it’s a short auto ride. From Terminal 1, take the shuttle to Aerocity station on the same line.',
        when: 'Every 10–15 min',
      },
      {
        icon: 'car',
        title: 'From the airport by taxi',
        detail:
          'Delhi Traffic Police run prepaid taxi booths in the arrivals hall, and app cabs pick up from marked zones outside. It’s about 16 km.',
        when: '45–60 min',
      },
      {
        icon: 'train',
        title: 'From New Delhi railway station',
        detail: 'Rajiv Chowk is one stop south on the Yellow line, or take an auto: it’s under 2 km.',
      },
      {
        icon: 'train',
        title: 'Around Delhi by metro',
        detail: 'Rajiv Chowk, on the Blue and Yellow lines, is under Connaught Place’s central park.',
      },
      {
        icon: 'alert',
        title: 'If anyone says we’re closed',
        detail:
          'Touts at stations sometimes tell visitors their hotel is full, closed or has moved. Don’t go with them: come to the address on your booking.',
      },
    ],
    atCheckIn: [
      { icon: 'idcard', title: 'Photo ID for each adult', detail: 'Aadhaar, passport, driving licence or voter ID.' },
      {
        icon: 'passport',
        title: 'Visiting from abroad?',
        detail:
          'Bring your passport and visa. Indian law asks hotels to report a foreign guest’s stay to the Bureau of Immigration within 24 hours, on Form C.',
      },
      {
        icon: 'card',
        title: 'A deposit for extras',
        detail: 'We hold a card or cash deposit for dining, the minibar and laundry, and release it at checkout.',
      },
      {
        icon: 'briefcase',
        title: 'Need a GST invoice?',
        detail: 'Give your company’s name and GSTIN at the desk now, so they’re on the bill.',
      },
      {
        icon: 'clock',
        title: 'Here before 2 PM?',
        detail: 'If your room isn’t ready, we’ll keep your bags and you can wait in the lounge.',
      },
    ],
  },

  room: [
    { icon: 'snow', title: 'Air conditioning', detail: 'The controls are by the door.' },
    {
      icon: 'air',
      title: 'Air purifier',
      detail: 'Free on request. Worth having in winter, when Delhi’s air is at its worst.',
      dial: '3',
    },
    { icon: 'bottle', title: 'Drinking water', detail: 'Two bottles a day are on us. Don’t drink from the tap.' },
    { icon: 'safe', title: 'Safe', detail: 'In the wardrobe. Set your own four-digit code.' },
    { icon: 'plug', title: 'Sockets', detail: 'Types C, D and M, at 230 V. Adapters at the front desk.' },
    { icon: 'dnd', title: 'Do not disturb', detail: 'Use the switch by the door; “Make up room” calls housekeeping in.' },
    { icon: 'alarm', title: 'Wake-up call', detail: 'Tell the front desk the time.', dial: '0' },
    { icon: 'pillow', title: 'Pillows and blankets', detail: 'A firmer pillow, a softer one or an extra quilt.', dial: '3' },
    { icon: 'fridge', title: 'Minibar', detail: 'Charged as you use it.' },
    { icon: 'kettle', title: 'Tea and coffee', detail: 'A kettle, Assam tea and instant coffee on the desk.' },
    { icon: 'iron', title: 'Iron and board', detail: 'Brought to your room on request.', dial: '3' },
    { icon: 'towel', title: 'Towels', detail: 'Hang them up to use again; leave them on the floor for fresh ones.' },
    { icon: 'tv', title: 'TV', detail: 'Hindi and English news, films and sport.' },
  ],

  dining: [
    {
      name: 'The restaurant',
      kind: 'All-day dining · North Indian and continental',
      icon: 'eat',
      where: 'Ground floor',
      dish: 'dal-makhani',
      hours: [
        { label: 'Breakfast', open: [MOR_KOTHI_BREAKFAST] },
        { label: 'Lunch', open: [{ from: '12:30', to: '15:00' }] },
        { label: 'Dinner', open: [{ from: '19:00', to: '23:00' }] },
      ],
    },
    {
      name: 'Chai lounge',
      kind: 'Chai, coffee and snacks',
      icon: 'cup',
      where: 'Lobby',
      hours: [{ open: [{ from: '07:00', to: '23:00' }] }],
      dish: 'chai',
    },
    {
      name: 'Rooftop bar',
      kind: 'Cocktails and small plates',
      icon: 'glass',
      where: 'Rooftop',
      hours: [{ open: [{ from: '17:00', to: '00:30' }] }],
      note: 'Closed on Delhi’s dry days, a few holidays a year.',
      photo: photo(
        `${THUMB}d/d4/Gin_and_Tonic_with_ingredients.jpg/960px-Gin_and_Tonic_with_ingredients.jpg`,
        2215,
        1896,
        'NotFromUtrecht',
        'CC BY-SA 3.0',
        `${COMMONS}Gin_and_Tonic_with_ingredients.jpg`,
        'A gin and tonic',
      ),
    },
    {
      name: 'In-room dining',
      kind: 'Order from this guide, or dial 2',
      icon: 'cloche',
      where: 'Your room',
      hours: [{ open: 'always' }],
      dial: '2',
      menu: true,
      dish: 'butter-chicken',
    },
  ],

  services: [
    {
      icon: 'key',
      title: 'Concierge and travel desk',
      detail: 'Cars by the hour, city tours, train tickets and table bookings.',
      dial: '4',
      request: 'concierge',
      photo: photo(
        `${THUMB}6/61/A_hotel_concierge_handing_room_keys%2C_Rome_-_3566.jpg/330px-A_hotel_concierge_handing_room_keys%2C_Rome_-_3566.jpg`,
        4368,
        2912,
        'Jorge Royan',
        'CC BY-SA 3.0',
        `${COMMONS}A_hotel_concierge_handing_room_keys,_Rome_-_3566.jpg`,
        'A concierge in Rome',
      ),
    },
    {
      icon: 'plane',
      title: 'Airport transfers',
      detail: 'Book a car at least six hours ahead.',
      dial: '4',
      request: 'airport',
      photo: photo(
        `${THUMB}6/6f/CallTaxi-TamilNadu1.jpg/330px-CallTaxi-TamilNadu1.jpg`,
        1600,
        900,
        'PageImp',
        'CC BY-SA 4.0',
        `${COMMONS}CallTaxi-TamilNadu1.jpg`,
        'A taxi in Tamil Nadu',
      ),
    },
    {
      icon: 'luggage',
      title: 'Luggage room',
      detail: 'Free, before check-in and after checkout.',
      request: 'bags',
      photo: photo(
        `${THUMB}c/c0/Suitcase1.jpg/330px-Suitcase1.jpg`,
        1267,
        1535,
        'JEXP',
        'CC BY-SA 3.0',
        `${COMMONS}Suitcase1.jpg`,
        'A suitcase',
      ),
    },
    {
      icon: 'washer',
      title: 'Laundry and pressing',
      detail: 'Back the same evening if it’s in by 10 AM.',
      dial: '3',
      request: 'laundry',
      photo: photo(
        `${THUMB}a/af/Ironing_a_shirt.jpg/330px-Ironing_a_shirt.jpg`,
        3056,
        4592,
        'Colin',
        'CC BY-SA 3.0',
        `${COMMONS}Ironing_a_shirt.jpg`,
        'Ironing a shirt',
      ),
    },
    {
      icon: 'clean',
      title: 'Housekeeping',
      detail: 'Rooms made up from 9 AM to 5 PM; turndown from 7 to 9 PM.',
      dial: '3',
      request: 'cleaning',
      photo: photo(
        `${THUMB}a/ad/Pillows_on_a_hotel_bed.jpg/330px-Pillows_on_a_hotel_bed.jpg`,
        3531,
        3120,
        'Amin',
        'CC BY-SA 4.0',
        `${COMMONS}Pillows_on_a_hotel_bed.jpg`,
        'Another hotel’s bed',
      ),
    },
    {
      icon: 'doctor',
      title: 'Doctor on call',
      detail: 'Day or night, through the front desk.',
      dial: '0',
      photo: photo(
        `${THUMB}d/d2/Stethoscope-2.png/330px-Stethoscope-2.png`,
        600,
        519,
        'Sonarpulse, after Huji',
        'Public domain',
        `${COMMONS}Stethoscope-2.png`,
        'A stethoscope',
      ),
    },
    {
      icon: 'rupee',
      title: 'Currency exchange',
      detail: 'At the front desk. Bring your passport.',
      photo: photo(
        `${THUMB}e/ee/Kiloware.JPG/330px-Kiloware.JPG`,
        2552,
        2514,
        'Michael Sander',
        'CC BY-SA 4.0',
        `${COMMONS}Kiloware.JPG`,
        'Coins from around the world',
      ),
    },
    {
      icon: 'dumbbell',
      title: 'Gym',
      detail: 'Third floor.',
      open: [{ from: '06:00', to: '22:00' }],
      photo: photo(
        `${THUMB}1/14/Competition_kettlebell_16_kilo.jpg/330px-Competition_kettlebell_16_kilo.jpg`,
        3648,
        5472,
        'Knuckles',
        'CC BY-SA 3.0',
        `${COMMONS}Competition_kettlebell_16_kilo.jpg`,
        'A kettlebell',
      ),
    },
    {
      icon: 'pool',
      title: 'Pool',
      detail: 'On the roof. Towels are by the pool.',
      open: [{ from: '07:00', to: '19:00' }],
      photo: photo(
        `${THUMB}9/92/Backyardpool.jpg/330px-Backyardpool.jpg`,
        2288,
        1712,
        'Vic Brincat',
        'CC BY 2.0',
        `${COMMONS}Backyardpool.jpg`,
        'A pool in Ontario',
      ),
    },
    {
      icon: 'spa',
      title: 'Spa',
      detail: 'Massages and treatments; book ahead.',
      open: [{ from: '10:00', to: '22:00' }],
      dial: '5',
      request: 'spa',
      photo: photo(
        `${THUMB}c/ca/Spa_Picture_2.jpg/330px-Spa_Picture_2.jpg`,
        2100,
        1421,
        'IQP',
        'CC BY-SA 3.0',
        `${COMMONS}Spa_Picture_2.jpg`,
        'A massage, not at this hotel',
      ),
    },
    {
      icon: 'car',
      title: 'Parking',
      detail: 'Valet at the main entrance.',
      photo: photo(
        `${THUMB}2/25/Japanese_chauffeur.jpg/330px-Japanese_chauffeur.jpg`,
        500,
        375,
        'James Rosie',
        'CC BY 2.0',
        `${COMMONS}Japanese_chauffeur.jpg`,
        'A chauffeur in Japan',
      ),
    },
    {
      icon: 'wheelchair',
      title: 'Step-free access',
      detail: 'A ramp at the side entrance, and an accessible room.',
      photo: photo(
        `${THUMB}9/9c/Mairie_de_Boinville-le-Gaillard_4.jpg/330px-Mairie_de_Boinville-le-Gaillard_4.jpg`,
        5184,
        3456,
        'Lionel Allorge',
        'CC BY-SA 3.0',
        `${COMMONS}Mairie_de_Boinville-le-Gaillard_4.jpg`,
        'A ramp at a town hall in France',
      ),
    },
  ],

  rules: [
    { icon: 'smoke', title: 'No smoking in rooms', detail: 'There’s a smoking area on the roof.' },
    {
      icon: 'guests',
      title: 'Visitors',
      detail: 'Meet them in the lobby. Visitors going up to a room sign in at the desk with photo ID.',
    },
    {
      icon: 'bed',
      title: 'Children and extra beds',
      detail: 'Under-6s stay free in the beds there are; an extra bed is charged by the night.',
    },
    { icon: 'pets', title: 'Pets', detail: 'Not allowed, except assistance dogs.' },
    { icon: 'quiet', title: 'Quiet hours', detail: 'From 10 PM to 7 AM.' },
    { icon: 'bag', title: 'Lost and found', detail: 'We keep things for 90 days. Ask at the desk.' },
  ],

  // Researched from here on.
  location: {
    at: [28.6315, 77.2194],
    exact: false,
    label: 'Connaught Place',
    pins: [
      { name: 'Rajiv Chowk', icon: 'train', at: [28.63271, 77.21931] },
      // East, into the circle: a western label runs off a phone's edge.
      { name: 'Shivaji Stadium', icon: 'plane', at: [28.6289, 77.21132], side: 'east' },
      { name: 'Janpath', icon: 'train', at: [28.62405, 77.21926] },
      { name: 'New Delhi station', icon: 'train', at: [28.64193, 77.22175] },
    ],
  },

  nearby: [
    {
      heading: 'Places to eat',
      topic: 'eat',
      icon: 'eat',
      places: [
        {
          name: 'Saravana Bhavan',
          kind: 'South Indian, vegetarian',
          note: '50 Janpath',
          at: [28.62695, 77.21974],
          maps: maps('Saravana Bhavan, 50 Janpath, New Delhi'),
          photo: photo(
            'https://live.staticflickr.com/122/301399831_d77cc308b4_b.jpg',
            1024,
            683,
            'avinashbhat',
            'CC BY-SA 2.0',
            'https://www.flickr.com/photos/68177867@N00/301399831',
          ),
        },
        {
          name: 'Indian Coffee House',
          kind: 'Coffee house',
          note: 'Top floor, Mohan Singh Place',
          icon: 'cup',
          at: [28.63069, 77.21605],
          maps: maps('Indian Coffee House, Mohan Singh Place, Connaught Place, New Delhi'),
          photo: photo(
            `${THUMB}e/e9/Indian_Coffee_House_at_Connaught_Place.jpg/960px-Indian_Coffee_House_at_Connaught_Place.jpg`,
            4080,
            3072,
            'Kishy-edits',
            'CC BY-SA 4.0',
            `${COMMONS}Indian_Coffee_House_at_Connaught_Place.jpg`,
          ),
        },
        {
          name: 'United Coffee House',
          kind: 'Restaurant',
          note: 'Since 1942, E Block',
          at: [28.63238, 77.22137],
          maps: maps('United Coffee House, E-15 Connaught Place, New Delhi'),
        },
        {
          name: 'Wenger’s',
          kind: 'Bakery',
          note: 'Since 1926, A Block',
          icon: 'cake',
          at: [28.63347, 77.21804],
          maps: maps('Wengers, A Block, Connaught Place, New Delhi'),
        },
        {
          name: 'Kake Da Hotel',
          kind: 'Punjabi',
          note: 'Outer Circle',
          at: [28.63497, 77.22203],
          maps: maps('Kake Da Hotel, Outer Circle, Connaught Place, New Delhi'),
        },
        {
          name: 'Nizam’s Kathi Kabab',
          kind: 'Kathi rolls',
          note: 'H Block',
          at: [28.63502, 77.21942],
          maps: maps('Nizams Kathi Kabab, H Block, Connaught Place, New Delhi'),
          photo: photo(
            `${THUMB}7/77/Nizams_Kathi_Kebab.jpg/500px-Nizams_Kathi_Kebab.jpg`,
            3949,
            2962,
            'Danish971',
            'CC BY-SA 4.0',
            `${COMMONS}Nizams_Kathi_Kebab.jpg`,
          ),
        },
      ],
    },
    {
      heading: 'Things to do',
      topic: 'do',
      icon: 'explore',
      places: [
        {
          name: 'Jantar Mantar',
          kind: '18th-century observatory',
          icon: 'museum',
          at: [28.6271, 77.2166],
          maps: maps('Jantar Mantar, Sansad Marg, New Delhi'),
          photo: photo(
            `${THUMB}b/b8/Jantar_Mantar%2C_New_Delhi_%28Misra_Yantra%29.jpg/960px-Jantar_Mantar%2C_New_Delhi_%28Misra_Yantra%29.jpg`,
            4802,
            2602,
            'AKS.9955',
            'CC BY-SA 4.0',
            `${COMMONS}Jantar_Mantar,_New_Delhi_(Misra_Yantra).jpg`,
          ),
        },
        {
          name: 'Agrasen ki Baoli',
          kind: 'Stepwell',
          note: 'Hailey Lane',
          icon: 'water',
          at: [28.62609, 77.22501],
          maps: maps('Agrasen ki Baoli, Hailey Lane, New Delhi'),
          photo: photo(
            `${THUMB}2/28/Agrasen_ki_Baoli%2C_New_Delhi.jpg/960px-Agrasen_ki_Baoli%2C_New_Delhi.jpg`,
            3934,
            5906,
            'Slyronit',
            'CC BY-SA 4.0',
            `${COMMONS}Agrasen_ki_Baoli,_New_Delhi.jpg`,
          ),
        },
        {
          name: 'Gurudwara Bangla Sahib',
          kind: 'Sikh gurdwara',
          note: 'Free langar, open to all',
          icon: 'temple',
          at: [28.62646, 77.20883],
          maps: maps('Gurudwara Bangla Sahib, New Delhi'),
          photo: photo(
            `${THUMB}4/49/Front_view_of_Gurudwara_Bangla_Sahib%2C_Delhi.jpg/960px-Front_view_of_Gurudwara_Bangla_Sahib%2C_Delhi.jpg`,
            4000,
            3000,
            'Ken Wieland',
            'CC BY-SA 2.0',
            `${COMMONS}Front_view_of_Gurudwara_Bangla_Sahib,_Delhi.jpg`,
          ),
        },
        {
          name: 'Hanuman Mandir',
          kind: 'Hindu temple',
          note: 'Baba Kharak Singh Marg',
          icon: 'temple',
          at: [28.63035, 77.21502],
          maps: maps('Hanuman Mandir, Baba Kharak Singh Marg, Connaught Place, New Delhi'),
          photo: photo(
            'https://upload.wikimedia.org/wikipedia/commons/b/b6/Hanuman_Mandir%2C_Connaught_Place.JPG',
            390,
            350,
            'Nvvchar',
            'CC BY-SA 3.0',
            `${COMMONS}Hanuman_Mandir,_Connaught_Place.JPG`,
          ),
        },
        {
          name: 'Central Park',
          kind: 'Park',
          note: 'Over Rajiv Chowk metro',
          icon: 'tree',
          at: [28.63281, 77.21971],
          maps: maps('Central Park, Connaught Place, New Delhi'),
          photo: photo(
            `${THUMB}4/49/Skyline_at_Rajiv_Chowk.JPG/960px-Skyline_at_Rajiv_Chowk.JPG`,
            2454,
            994,
            'Kabi1990',
            'CC BY-SA 3.0',
            `${COMMONS}Skyline_at_Rajiv_Chowk.JPG`,
          ),
        },
        {
          name: 'India Gate',
          kind: 'War memorial',
          icon: 'flag',
          at: [28.61286, 77.22931],
          maps: maps('India Gate, New Delhi'),
          photo: photo(
            `${THUMB}7/75/India_Gate_%28All_India_War_Memorial%29.jpg/960px-India_Gate_%28All_India_War_Memorial%29.jpg`,
            3738,
            4673,
            'Quintin Soloviev',
            'CC BY 4.0',
            `${COMMONS}India_Gate_(All_India_War_Memorial).jpg`,
          ),
        },
        {
          name: 'National Museum',
          kind: 'Museum',
          note: 'Closed on Mondays',
          icon: 'museum',
          at: [28.61162, 77.21931],
          maps: maps('National Museum, Janpath, New Delhi'),
          photo: photo(
            `${THUMB}a/ad/India_national_museum_01.jpg/960px-India_national_museum_01.jpg`,
            3153,
            1984,
            'Miya.m',
            'CC BY-SA 3.0',
            `${COMMONS}India_national_museum_01.jpg`,
          ),
        },
      ],
    },
    {
      heading: 'Shopping',
      topic: 'shop',
      icon: 'bag',
      places: [
        {
          name: 'Janpath markets',
          kind: 'Street market',
          note: 'Haggling is normal',
          at: [28.62905, 77.2189],
          maps: maps('Janpath Market, New Delhi'),
        },
        {
          name: 'Palika Bazaar',
          kind: 'Underground market',
          at: [28.63076, 77.21892],
          maps: maps('Palika Bazaar, Connaught Place, New Delhi'),
          photo: photo(
            `${THUMB}4/43/Palika_Bazar%2C_Connaught_Place%2C_Delhi.jpg/960px-Palika_Bazar%2C_Connaught_Place%2C_Delhi.jpg`,
            1600,
            1200,
            'Johannes Bader',
            'CC BY 2.0',
            `${COMMONS}Palika_Bazar,_Connaught_Place,_Delhi.jpg`,
          ),
        },
        {
          name: 'Central Cottage Industries Emporium',
          kind: 'Crafts, fixed prices',
          note: 'Janpath',
          at: [28.62563, 77.22018],
          maps: maps('Central Cottage Industries Emporium, Janpath, New Delhi'),
          photo: photo(
            `${THUMB}a/ab/Central_Cottage_Industries_Emporium_exterior.jpg/960px-Central_Cottage_Industries_Emporium_exterior.jpg`,
            2395,
            2271,
            'Whispyhistory',
            'CC0',
            `${COMMONS}Central_Cottage_Industries_Emporium_exterior.jpg`,
          ),
        },
        {
          name: 'Khadi India',
          kind: 'Handspun cloth, fixed prices',
          note: 'Regal Building',
          at: [28.6311, 77.21675],
          maps: maps('Khadi India, Regal Building, Connaught Place, New Delhi'),
          photo: photo(
            `${THUMB}c/c5/Blue_khadi_kurta.jpg/500px-Blue_khadi_kurta.jpg`,
            600,
            800,
            'Purva4u',
            'CC BY-SA 3.0',
            `${COMMONS}Blue_khadi_kurta.jpg`,
            'A khadi kurta',
          ),
        },
      ],
    },
    {
      heading: 'Essentials',
      topic: 'essentials',
      icon: 'essentials',
      places: [
        {
          name: 'Dr. Ram Manohar Lohia Hospital',
          kind: 'Hospital',
          note: 'Emergency open 24 hours',
          icon: 'hospital',
          at: [28.62606, 77.20075],
          maps: maps('Dr. Ram Manohar Lohia Hospital, New Delhi'),
        },
        {
          name: 'Apollo Pharmacy',
          kind: 'Pharmacy',
          note: 'Marina Arcade',
          icon: 'pill',
          at: [28.63379, 77.21704],
          maps: maps('Apollo Pharmacy, Marina Arcade, Connaught Place, New Delhi'),
        },
        {
          name: 'Rajiv Chowk',
          kind: 'Metro',
          note: 'Blue and Yellow lines',
          icon: 'train',
          at: [28.63271, 77.21931],
          maps: maps('Rajiv Chowk metro station, New Delhi'),
          photo: photo(
            `${THUMB}7/70/Rajiv_Chowk_metro_station.jpg/500px-Rajiv_Chowk_metro_station.jpg`,
            3264,
            2448,
            'Superfast1111',
            'CC BY-SA 4.0',
            `${COMMONS}Rajiv_Chowk_metro_station.jpg`,
          ),
        },
        {
          name: 'Shivaji Stadium',
          kind: 'Metro',
          note: 'Airport Express',
          icon: 'plane',
          at: [28.6289, 77.21132],
          maps: maps('Shivaji Stadium metro station, New Delhi'),
          photo: photo(
            `${THUMB}a/a8/Shivaji_stadium_Metro_station_Airport_express.jpg/500px-Shivaji_stadium_Metro_station_Airport_express.jpg`,
            4632,
            2608,
            'आशीष भटनागर',
            'CC BY-SA 3.0',
            `${COMMONS}Shivaji_stadium_Metro_station_Airport_express.jpg`,
          ),
        },
        {
          name: 'New Delhi railway station',
          kind: 'Trains',
          icon: 'train',
          at: [28.64193, 77.22175],
          maps: maps('New Delhi railway station'),
          photo: photo(
            `${THUMB}b/b1/Entrances_of_New_Delhi_railway_station.jpg/500px-Entrances_of_New_Delhi_railway_station.jpg`,
            2400,
            2500,
            'Anjalipapreja and FacetsOfNonStickPans',
            'CC BY-SA 4.0',
            `${COMMONS}Entrances_of_New_Delhi_railway_station.jpg`,
          ),
        },
        {
          name: 'State Bank of India ATM',
          kind: 'ATM',
          icon: 'atm',
          at: [28.63234, 77.21926],
          maps: maps('SBI ATM, Connaught Place, New Delhi'),
        },
        {
          name: 'Gol Dak Khana',
          kind: 'General Post Office',
          icon: 'mail',
          at: [28.62696, 77.20665],
          maps: maps('Gol Dak Khana, New Delhi'),
        },
      ],
    },
    {
      heading: 'Further afield',
      topic: 'trips',
      icon: 'explore',
      places: [
        {
          name: 'Red Fort',
          kind: 'Mughal fort',
          note: 'Open every day',
          icon: 'flag',
          at: [28.65583, 77.24083],
          maps: maps('Red Fort, Delhi'),
          photo: photo(
            `${THUMB}2/2a/Delhi_fort.jpg/960px-Delhi_fort.jpg`,
            4242,
            1949,
            'PerSona77',
            'CC BY-SA 3.0',
            `${COMMONS}Delhi_fort.jpg`,
          ),
        },
        {
          name: 'Chandni Chowk',
          kind: 'Old Delhi’s main street',
          icon: 'store',
          at: [28.656, 77.231],
          maps: maps('Chandni Chowk, Delhi'),
          photo: photo(
            `${THUMB}a/a9/Gurudwara_Sisganj_Sahib_Chandni_Chowk_19.jpg/960px-Gurudwara_Sisganj_Sahib_Chandni_Chowk_19.jpg`,
            4000,
            3000,
            'Goutam1962',
            'CC BY-SA 4.0',
            `${COMMONS}Gurudwara_Sisganj_Sahib_Chandni_Chowk_19.jpg`,
            'Sis Ganj Sahib, on Chandni Chowk',
          ),
        },
        {
          name: 'Jama Masjid',
          kind: 'Mughal mosque',
          icon: 'temple',
          at: [28.6507, 77.2334],
          maps: maps('Jama Masjid, Old Delhi'),
          photo: photo(
            `${THUMB}a/a4/Jama_Masjid_-_In_the_Noon.jpg/960px-Jama_Masjid_-_In_the_Noon.jpg`,
            3872,
            2592,
            'Bikashrd',
            'CC BY-SA 4.0',
            `${COMMONS}Jama_Masjid_-_In_the_Noon.jpg`,
          ),
        },
        {
          name: 'Humayun’s Tomb',
          kind: 'Mughal garden tomb',
          icon: 'museum',
          at: [28.59328, 77.25069],
          maps: maps('Humayun’s Tomb, New Delhi'),
          photo: photo(
            `${THUMB}b/bd/Humayun_Tomb_UNESCO_world_heritage_site.jpg/960px-Humayun_Tomb_UNESCO_world_heritage_site.jpg`,
            1280,
            960,
            'Anshrastogi1',
            'CC0',
            `${COMMONS}Humayun_Tomb_UNESCO_world_heritage_site.jpg`,
          ),
        },
        {
          name: 'Lodhi Garden',
          kind: 'Park with old tombs',
          icon: 'tree',
          at: [28.593, 77.22],
          maps: maps('Lodhi Garden, New Delhi'),
          photo: photo(
            `${THUMB}4/45/Lodhi_Gardens_on_a_sunny_day.jpg/960px-Lodhi_Gardens_on_a_sunny_day.jpg`,
            4920,
            3249,
            'Amaninder',
            'CC BY-SA 3.0',
            `${COMMONS}Lodhi_Gardens_on_a_sunny_day.jpg`,
          ),
        },
        {
          name: 'Qutub Minar',
          kind: 'Minaret and ruins',
          icon: 'flag',
          at: [28.52436, 77.18525],
          maps: maps('Qutub Minar, New Delhi'),
          photo: photo(
            `${THUMB}3/3c/Qutb_Minar_2022.jpg/960px-Qutb_Minar_2022.jpg`,
            3947,
            5966,
            'Wasir kasab',
            'CC BY 4.0',
            `${COMMONS}Qutb_Minar_2022.jpg`,
          ),
        },
        {
          name: 'Lotus Temple',
          kind: 'Bahá’í House of Worship',
          icon: 'temple',
          at: [28.55333, 77.25861],
          maps: maps('Lotus Temple, New Delhi'),
          photo: photo(
            `${THUMB}f/fc/LotusDelhi.jpg/960px-LotusDelhi.jpg`,
            1014,
            626,
            'Vandelizer',
            'CC BY 2.0',
            `${COMMONS}LotusDelhi.jpg`,
          ),
        },
      ],
    },
  ],

  tips: [
    { icon: 'bottle', title: 'Drink bottled or filtered water', detail: 'Not tap water, here or anywhere in the city.' },
    {
      icon: 'air',
      title: 'Watch the air in winter',
      detail: 'From about November to January the air can be very poor. Check the AQI, keep windows shut and ask for a purifier.',
    },
    {
      icon: 'fog',
      title: 'Fog can delay travel',
      detail: 'December and January mornings are often foggy. Check your flight or train before you leave.',
    },
    {
      icon: 'train',
      title: 'On the metro',
      detail: 'The first coach of every train is for women. Keep your ticket or card to the end: you need it to get out.',
    },
    {
      icon: 'car',
      title: 'Autos and cabs',
      detail: 'App cabs show the fare before you book. On the street, agree an auto’s fare before you get in.',
    },
    {
      icon: 'alert',
      title: 'Ignore touts',
      detail: 'Nobody needs to walk you to a “tourist office”. The Government of India’s is at 88 Janpath.',
    },
    {
      icon: 'bag',
      title: 'Bargain at the markets',
      detail: 'Haggling is normal at Janpath and Palika Bazaar. Government emporiums, like Cottage Emporium and Khadi, have fixed prices.',
    },
    {
      icon: 'temple',
      title: 'At gurdwaras and temples',
      detail: 'Take off your shoes, and cover your head at a gurdwara: Bangla Sahib lends scarves at the door.',
    },
    {
      icon: 'receipt',
      title: 'Service charge is up to you',
      detail: 'Restaurants and hotels can’t add it to your bill by default. Tipping is your choice too.',
    },
    {
      icon: 'glass',
      title: 'Dry days',
      detail: 'On a few national and religious holidays a year, shops sell no alcohol and many bars close.',
    },
    {
      icon: 'clock',
      title: 'Mondays',
      detail: 'The National Museum is closed on Mondays. The Red Fort now opens every day.',
    },
    { icon: 'plug', title: 'Plugs and power', detail: 'Types C, D and M; 230 V, 50 Hz.' },
  ],

  phrases: [
    { local: 'नमस्ते', say: 'Namaste', means: 'Hello' },
    { local: 'धन्यवाद', say: 'Dhanyavaad', means: 'Thank you' },
    { local: 'कितने का है?', say: 'Kitne ka hai?', means: 'How much is it?' },
    { local: 'कम तीखा', say: 'Kam teekha', means: 'Less spicy' },
    { local: 'यहाँ रोकिए', say: 'Yahaan rokiye', means: 'Stop here, please' },
    { local: 'भैया', say: 'Bhaiya', means: '“Brother”: what to call a driver or shopkeeper' },
  ],

  // The hotel's own again, with the airport times from Delhi Airport.
  checkout: [
    { icon: 'moon', title: 'The night before', detail: 'Ask for express checkout and we’ll email you the bill.' },
    {
      icon: 'receipt',
      title: 'Check your bill',
      detail: 'Look over dining, the minibar and laundry, and that your GSTIN is right.',
    },
    {
      icon: 'key',
      title: 'By 12 noon',
      detail: 'Leave your key cards at the desk. Check the safe, the wardrobe and your chargers.',
    },
    {
      icon: 'clock',
      title: 'Need longer?',
      detail: 'Till 2 PM is free if we can; till 6 PM is half a night’s rate; after 6 PM, a full night.',
    },
    { icon: 'luggage', title: 'Flying later?', detail: 'Leave your bags in the luggage room for the day.' },
    {
      icon: 'plane',
      title: 'Off to the airport',
      detail:
        'Airlines ask you to be there about 3 hours before an international flight and 2 before a domestic one. Allow an hour for the drive, more at rush hour or in fog.',
    },
  ],

  help: {
    lines: [
      { number: '112', label: 'Emergency', note: 'Police, fire or ambulance' },
      { number: '102', label: 'Ambulance' },
      { number: '101', label: 'Fire' },
      { number: '1091', label: 'Women’s helpline' },
      { number: '1363', label: 'Tourist helpline', note: '24 hours, in 12 languages' },
    ],
    places: [
      {
        name: 'Dr. Ram Manohar Lohia Hospital',
        kind: 'Hospital',
        note: 'Emergency open 24 hours',
        icon: 'hospital',
        at: [28.62606, 77.20075],
        maps: maps('Dr. Ram Manohar Lohia Hospital, New Delhi'),
      },
      {
        name: 'Apollo Pharmacy',
        kind: 'Pharmacy',
        note: 'Marina Arcade; ask the hours',
        icon: 'pill',
        at: [28.63379, 77.21704],
        maps: maps('Apollo Pharmacy, Marina Arcade, Connaught Place, New Delhi'),
      },
    ],
  },

  sources: [
    {
      name: 'Bureau of Immigration: Form C',
      url: 'https://www.india.gov.in/online-form-c-bureau-immigration',
      for: 'Foreign guests at check-in',
    },
    {
      name: 'Delhi Airport: metro to and from the airport',
      url: 'https://www.newdelhiairport.in/to-and-from-airport/metro',
      for: 'Getting here, and to the airport',
    },
    {
      name: 'Delhi Tourism: important numbers',
      url: 'https://delhitourism.gov.in/delhitourism/aboutus/numbers.jsp',
      for: 'Helplines',
    },
    { name: 'Delhi Police', url: 'https://delhipolice.gov.in/', for: '112' },
    { name: 'Ministry of Tourism', url: 'https://tourism.gov.in/', for: 'Tourist helpline 1363' },
    {
      name: 'Ministry of Tourism: India tourism offices',
      url: 'https://tourism.gov.in/about-us/indian-tourism-offices',
      for: 'The tourist office at 88 Janpath',
    },
    {
      name: 'Deccan Herald: DMRC on women’s coaches',
      url: 'https://www.deccanherald.com/amp/story/india%2Fdelhi%2Fdmrc-books-over-1900-male-passengers-for-entering-womens-coaches-3101613',
      for: 'The metro’s women’s coach',
    },
    {
      name: 'Business Standard: Delhi High Court on service charges',
      url: 'https://www.business-standard.com/india-news/delhi-hc-bans-mandatory-service-charges-calls-it-unfair-trade-practice-125032800820_1.html',
      for: 'Service charge',
    },
    { name: 'Delhi Excise Department', url: 'https://excise.delhi.gov.in/', for: 'Dry days' },
    {
      name: 'Business Standard: Red Fort open all week',
      url: 'https://www.business-standard.com/india-news/red-fort-to-remain-open-on-all-days-of-week-asi-126022100547_1.html',
      for: 'Red Fort on Mondays',
    },
    {
      name: 'Incredible India: National Museum',
      url: 'https://www.incredibleindia.gov.in/en/delhi/delhi/national-museum',
      for: 'National Museum on Mondays',
    },
    {
      name: 'World Standards: plugs and voltage by country',
      url: 'https://www.worldstandards.eu/electricity/plug-voltage-by-country/',
      for: 'Plugs',
    },
    {
      name: 'Wikipedia: Dr. Ram Manohar Lohia Hospital',
      url: 'https://en.wikipedia.org/wiki/Dr._Ram_Manohar_Lohia_Hospital',
      for: 'The hospital’s 24-hour emergency',
    },
    { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', for: 'Places, distances and the map' },
  ],
};

export const HOTELS: Hotel[] = [MOR_KOTHI];

export const hotelBySlug = (slug: string): Hotel | undefined => HOTELS.find((h) => h.slug === slug);
