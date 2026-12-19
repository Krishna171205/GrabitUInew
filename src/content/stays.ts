/**
 * Guest guides for short stays: the page a guest opens from a QR code in the home, at
 * /stay/<slug>. Kept as data, like ./guides.ts, so a second home is a new entry rather
 * than a new page.
 *
 * Only what the host has given goes in. Everything that describes the home itself (its
 * name, area, address, times, Wi-Fi, phone and the places around it) is optional, and the
 * page leaves that section out until it has the facts, so nothing a guest reads is a guess.
 */

export type StayIconName =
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
  | 'eat'
  | 'explore'
  | 'essentials';

export interface StayRule {
  icon: StayIconName;
  /** One short line a guest can scan. */
  title: string;
  /** The host's terms behind it, kept to their meaning. */
  detail?: string;
}

export interface StayPlace {
  name: string;
  /** What it is: "Cafe", "Street food", "Park". */
  kind: string;
  /** From the home, as researched: "650 m", "8 min walk". */
  distance?: string;
  /** One line on why it's worth the trip. */
  note?: string;
  /** A Google Maps link for the place. */
  maps: string;
}

export interface Stay {
  slug: string;
  /** The listing's name. Until there is one the page says Welcome. */
  name?: string;
  /** Neighbourhood and city, under the title. */
  area?: string;
  /** The full address, with directions and a copy button. */
  address?: string;
  host: {
    name?: string;
    /** Shown as a Call button, e.g. "+91 98765 43210". */
    phone?: string;
    /** The host's welcome, in their own words. */
    note?: string;
  };
  /** "After 1 PM" */
  checkIn?: string;
  /** "Before 11 AM" */
  checkOut?: string;
  wifi?: { network: string; password?: string };
  rules: { heading: string; items: StayRule[] }[];
  /** Researched places around the home, one group per heading. */
  nearby?: { heading: string; icon: StayIconName; places: StayPlace[] }[];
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
];

export const stayBySlug = (slug: string): Stay | undefined => STAYS.find((s) => s.slug === slug);
