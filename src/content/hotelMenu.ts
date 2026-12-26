/**
 * In-room dining menus, ordered from the hotel guide at /hotel/<slug>/dining. A menu is
 * grouped into sections, each served at its own hours in the hotel's time zone, so the
 * guide knows what the kitchen can send now and what has to wait for later.
 */
import type { HotelHours } from '@/lib/hotel/hours';
import type { HotelPhoto } from './hotels';

/** As India's food labels mark it: a green dot for vegetarian, a brown triangle for not (eggs count as non-veg). */
export type HotelDiet = 'veg' | 'nonveg';

export interface HotelDish {
  /** Unique across the menu: it keys the cart. */
  id: string;
  name: string;
  /** What's in it, in a line. */
  detail?: string;
  /** Rupees, before tax. */
  price: number;
  diet: HotelDiet;
  /** One thing the guest must pick: how the eggs are done, sweet or salted. */
  choice?: { label: string; options: string[] };
  /** Openly licensed, of the dish in general rather than from this kitchen. */
  photo?: HotelPhoto;
  /** A word on the dish: "Winter special". */
  tag?: string;
}

export interface HotelMenuSection {
  /** Also the section's anchor: /dining#breakfast. */
  id: string;
  name: string;
  hours: HotelHours;
  dishes: HotelDish[];
}

export interface HotelMenu {
  /** Minutes from order to door, as a range. */
  eta: readonly [number, number];
  /** Added to the dishes' prices on the bill. */
  tax: { label: string; rate: number };
  /** Dish ids for the row of favourites at the top. */
  picks: string[];
  /** Notes for the kitchen, one tap each. */
  notes: string[];
  sections: HotelMenuSection[];
}

const THUMB = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

/** A Wikimedia Commons photo by its path ("4/41/File.jpg"), at the 500px size Commons makes. */
const dish = (path: string, w: number, h: number, author: string, license: string): HotelPhoto => {
  const file = path.split('/')[2];
  return { src: `${THUMB}${path}/500px-${file}`, w, h, credit: { author, license, url: `${COMMONS}${file}` } };
};

const ALL_DAY: HotelHours = [{ from: '12:00', to: '23:30' }];

/**
 * Mor Kothi's in-room menu: a sample, like the hotel. The dishes are ones Delhi's hotel
 * kitchens commonly send up; the prices, hours and timings are examples.
 */
export const MOR_KOTHI_MENU: HotelMenu = {
  eta: [30, 40],
  // Hotel restaurants charge 5% GST, or 18% where any room went above ₹7,500 a night in the
  // last financial year (Notification 05/2025-CT(Rate), from April 2025). An example rate.
  tax: { label: 'GST', rate: 0.05 },
  picks: ['butter-chicken', 'dal-makhani', 'chole-bhature', 'chai', 'gajar-halwa'],
  notes: ['Less spicy', 'No onion or garlic', 'Jain', 'Extra cutlery'],
  sections: [
    {
      id: 'breakfast',
      name: 'Breakfast',
      hours: [{ from: '06:30', to: '11:00' }],
      dishes: [
        {
          id: 'chole-bhature',
          name: 'Chole bhature',
          detail: 'Spiced chickpeas with two puffed fried breads, onion and pickle',
          price: 375,
          diet: 'veg',
          photo: dish('9/9e/Chole_Bhature_from_Nagpur.JPG', 4288, 2419, 'Dheerajk88', 'CC BY-SA 4.0'),
        },
        {
          id: 'aloo-paratha',
          name: 'Aloo paratha',
          detail: 'Two potato-stuffed flatbreads with curd, pickle and white butter',
          price: 345,
          diet: 'veg',
        },
        {
          id: 'masala-dosa',
          name: 'Masala dosa',
          detail: 'Rice and lentil crêpe filled with spiced potato, with sambar and chutneys',
          price: 325,
          diet: 'veg',
          photo: dish('b/ba/Masala_Dosa_2023.jpg', 4080, 3060, 'Yakshitha', 'CC BY-SA 4.0'),
        },
        {
          id: 'idli',
          name: 'Idli sambar',
          detail: 'Four steamed rice cakes with sambar and coconut chutney',
          price: 295,
          diet: 'veg',
          photo: dish('1/11/Idli_Sambar.JPG', 800, 600, 'Soumya dey at English Wikipedia', 'CC BY-SA 3.0'),
        },
        {
          id: 'eggs',
          name: 'Eggs to order',
          detail: 'Two eggs with toast, grilled tomato and hash brown',
          price: 325,
          diet: 'nonveg',
          choice: { label: 'How would you like them?', options: ['Fried', 'Scrambled', 'Boiled', 'Masala omelette'] },
        },
        { id: 'fruit', name: 'Fruit plate', detail: 'Cut fruit of the season', price: 295, diet: 'veg' },
      ],
    },
    {
      id: 'any-hour',
      name: 'Any hour',
      hours: 'always',
      dishes: [
        {
          id: 'khichdi',
          name: 'Dal khichdi',
          detail: 'Rice and yellow lentils with ghee, curd and papad. Gentle on the stomach',
          price: 345,
          diet: 'veg',
          photo: dish('6/63/Dall_Khichdi.jpg', 960, 1280, 'Rpande', 'CC BY-SA 4.0'),
        },
        {
          id: 'chicken-curry',
          name: 'Chicken curry and rice',
          detail: 'Home-style curry with steamed rice',
          price: 495,
          diet: 'nonveg',
        },
        {
          id: 'grilled-cheese',
          name: 'Grilled cheese sandwich',
          detail: 'With fries',
          price: 345,
          diet: 'veg',
          choice: { label: 'Which bread?', options: ['White', 'Brown'] },
        },
        { id: 'noodles', name: 'Masala noodles', detail: 'Instant noodles cooked with vegetables', price: 225, diet: 'veg' },
      ],
    },
    {
      id: 'starters',
      name: 'Starters',
      hours: ALL_DAY,
      dishes: [
        {
          id: 'paneer-tikka',
          name: 'Paneer tikka',
          detail: 'Cottage cheese, peppers and onion from the tandoor, with mint chutney',
          price: 495,
          diet: 'veg',
          photo: dish('f/f2/Paneer_tikka.jpg', 4000, 3000, 'Meghana Mohanty', 'CC BY-SA 4.0'),
        },
        {
          id: 'hara-bhara',
          name: 'Hara bhara kebab',
          detail: 'Spinach, pea and potato patties',
          price: 425,
          diet: 'veg',
        },
        {
          id: 'chicken-tikka',
          name: 'Chicken tikka',
          detail: 'Boneless chicken from the tandoor, with mint chutney',
          price: 545,
          diet: 'nonveg',
          photo: dish('b/bd/Tandoorimumbai.jpg', 700, 525, 'kspoddar', 'CC BY-SA 2.0'),
        },
        {
          id: 'amritsari-fish',
          name: 'Amritsari fish',
          detail: 'Fish fried in spiced gram-flour batter',
          price: 595,
          diet: 'nonveg',
        },
        { id: 'masala-fries', name: 'Masala fries', price: 245, diet: 'veg' },
      ],
    },
    {
      id: 'mains',
      name: 'Mains',
      hours: ALL_DAY,
      dishes: [
        {
          id: 'butter-chicken',
          name: 'Butter chicken',
          detail: 'Tandoori chicken in a buttery tomato gravy',
          price: 595,
          diet: 'nonveg',
          photo: dish(
            '4/41/Butter_Chicken_%26_Butter_Naan_-_Home_-_Chandigarh_-_India_-_0006.jpg',
            3472,
            4624,
            'Yuvraj Singh 97',
            'CC BY-SA 4.0',
          ),
        },
        {
          id: 'dal-makhani',
          name: 'Dal makhani',
          detail: 'Black lentils slow-cooked overnight with butter and cream',
          price: 445,
          diet: 'veg',
          photo: dish('6/69/Punjabi_style_Dal_Makhani.jpg', 1024, 681, 'Radhikamprabhu82', 'CC BY-SA 4.0'),
        },
        {
          id: 'paneer-butter-masala',
          name: 'Paneer butter masala',
          detail: 'Cottage cheese in a mild tomato and butter gravy',
          price: 495,
          diet: 'veg',
          photo: dish('5/5c/Paneer_Makhani_Veggie.jpeg', 721, 588, 'Charvi Kakwani', 'CC BY-SA 4.0'),
        },
        {
          id: 'rajma',
          name: 'Rajma masala',
          detail: 'Red kidney beans in an onion and tomato gravy',
          price: 395,
          diet: 'veg',
          choice: { label: 'Served with', options: ['Jeera rice', 'Two rotis'] },
          photo: dish('3/37/Rajma_Masala_%2832081557778%29.jpg', 1395, 933, 'Gaurav Nemade', 'CC BY-SA 2.0'),
        },
        {
          id: 'rogan-josh',
          name: 'Rogan josh',
          detail: 'Kashmiri lamb curry',
          price: 645,
          diet: 'nonveg',
          photo: dish('6/67/Rogan_Josh_Kashmiri.jpg', 1466, 1013, 'Spice Eats', 'CC BY 3.0'),
        },
        {
          id: 'chicken-biryani',
          name: 'Chicken biryani',
          detail: 'Slow-cooked rice and chicken, with raita',
          price: 595,
          diet: 'nonveg',
          photo: dish('5/5a/%22Hyderabadi_Dum_Biryani%22.jpg', 4032, 2592, 'Mahi Tatavarty', 'CC BY-SA 4.0'),
        },
        {
          id: 'veg-biryani',
          name: 'Vegetable biryani',
          detail: 'Slow-cooked rice and vegetables, with raita',
          price: 495,
          diet: 'veg',
        },
      ],
    },
    {
      id: 'breads',
      name: 'Breads and rice',
      hours: ALL_DAY,
      dishes: [
        {
          id: 'butter-naan',
          name: 'Butter naan',
          price: 95,
          diet: 'veg',
          photo: dish('4/4e/Annapurna_Naan.jpg', 2256, 1496, 'snowpea&bokchoi', 'CC BY 2.0'),
        },
        { id: 'tandoori-roti', name: 'Tandoori roti', price: 65, diet: 'veg' },
        { id: 'laccha-paratha', name: 'Laccha paratha', detail: 'Flaky layered flatbread', price: 95, diet: 'veg' },
        { id: 'steamed-rice', name: 'Steamed rice', price: 195, diet: 'veg' },
        { id: 'jeera-rice', name: 'Jeera rice', detail: 'Rice with cumin', price: 225, diet: 'veg' },
      ],
    },
    {
      id: 'light',
      name: 'Sandwiches and salads',
      hours: [{ from: '11:00', to: '23:30' }],
      dishes: [
        {
          id: 'club-sandwich',
          name: 'Club sandwich',
          detail: 'Chicken, egg, tomato and lettuce on toast, with fries',
          price: 495,
          diet: 'nonveg',
        },
        {
          id: 'veg-sandwich',
          name: 'Grilled vegetable sandwich',
          detail: 'With mint chutney and fries',
          price: 395,
          diet: 'veg',
        },
        {
          id: 'garden-salad',
          name: 'Garden salad',
          detail: 'Greens, cucumber and cherry tomato with a lemon dressing',
          price: 345,
          diet: 'veg',
        },
        { id: 'penne', name: 'Penne arrabbiata', detail: 'Tomato, garlic and chilli', price: 475, diet: 'veg' },
      ],
    },
    {
      id: 'desserts',
      name: 'Desserts',
      hours: ALL_DAY,
      dishes: [
        {
          id: 'gajar-halwa',
          name: 'Gajar ka halwa',
          detail: 'Carrots slow-cooked in milk, with nuts',
          price: 275,
          diet: 'veg',
          tag: 'Winter special',
          photo: dish('c/cb/Cuisine_%28268%29_44.jpg', 720, 1064, 'AmanAgrahari01', 'CC BY-SA 4.0'),
        },
        { id: 'gulab-jamun', name: 'Gulab jamun', detail: 'Two warm milk dumplings in syrup', price: 225, diet: 'veg' },
        {
          id: 'kulfi',
          name: 'Matka kulfi',
          detail: 'Frozen thickened milk with pistachio, set in a clay pot',
          price: 245,
          diet: 'veg',
          photo: dish('8/8a/Matka_kulfi.jpg', 960, 1280, 'Commoner247', 'CC BY-SA 4.0'),
        },
      ],
    },
    {
      id: 'drinks',
      name: 'Drinks',
      hours: 'always',
      dishes: [
        {
          id: 'chai',
          name: 'Masala chai',
          detail: 'A pot for one, with ginger and cardamom',
          price: 145,
          diet: 'veg',
          photo: dish('8/89/Chai_In_Sakora.jpg', 550, 709, 'Dadhichbittu007', 'CC BY-SA 4.0'),
        },
        {
          id: 'filter-coffee',
          name: 'Filter coffee',
          detail: 'South Indian coffee with hot milk',
          price: 165,
          diet: 'veg',
          photo: dish('5/51/Filter_kaapi.JPG', 5184, 3456, 'Vallari.a', 'CC BY-SA 4.0'),
        },
        {
          id: 'lassi',
          name: 'Lassi',
          detail: 'Churned yoghurt',
          price: 195,
          diet: 'veg',
          choice: { label: 'Sweet or salted?', options: ['Sweet', 'Salted'] },
          photo: dish('f/f1/Salt_lassi.jpg', 3271, 4415, 'Raksanand', 'CC BY-SA 4.0'),
        },
        {
          id: 'lime-soda',
          name: 'Fresh lime soda',
          price: 175,
          diet: 'veg',
          choice: { label: 'How do you like it?', options: ['Sweet', 'Salted', 'Mixed'] },
        },
        {
          id: 'juice',
          name: 'Fresh juice',
          price: 225,
          diet: 'veg',
          choice: { label: 'Which fruit?', options: ['Orange', 'Watermelon', 'Pineapple'] },
        },
      ],
    },
  ],
};
