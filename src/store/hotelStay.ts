import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { HotelDiet } from '@/content/hotelMenu';
import { addToCart, setQty, type CartLine } from '@/lib/hotel/order';

/**
 * A guest's stay, kept on their phone: the room they're in, the cart, what they've ordered
 * and asked for, and what they've ticked off. One entry per hotel, by slug.
 *
 * Nothing here reaches a hotel yet. The guide's sample hotel moves orders and requests
 * through their steps by itself (see DEMO_ORDER_AT); a real hotel would send them to its
 * kitchen and team and read their progress back.
 */

export interface HotelOrderLine {
  dishId: string;
  name: string;
  choice?: string;
  qty: number;
  /** Each, in rupees, as it was when ordered. */
  price: number;
  diet: HotelDiet;
}

export interface HotelOrder {
  id: string;
  /** When it was placed. */
  at: number;
  room: string;
  lines: HotelOrderLine[];
  /** Notes tapped for the kitchen, and any in the guest's words. */
  notes: string[];
  note?: string;
  /** Plates and cutlery for how many. */
  people: number;
  /** null for as soon as possible. */
  deliverAt: number | null;
  pay: 'room' | 'door';
  subtotal: number;
  tax: number;
  total: number;
  /** Minutes to the door, as a range, as the menu said when ordering. */
  eta: readonly [number, number];
}

export interface HotelRequest {
  id: string;
  at: number;
  room: string;
  /** The id of its type in the hotel's requests. */
  type: string;
  label: string;
  team: string;
  /** What the guest asked for: "2 towels", "AC · it rattles". */
  detail: string;
  steps: string[];
}

export interface HotelMessage {
  id: string;
  at: number;
  text: string;
}

/** The sign on the door: neither, do not disturb, or please make up the room. */
export type HotelDoor = 'none' | 'dnd' | 'clean';

export interface HotelStay {
  room: string;
  lastName: string;
  cart: CartLine[];
  orders: HotelOrder[];
  requests: HotelRequest[];
  messages: HotelMessage[];
  /** Ids of the settle-in items ticked off. */
  done: string[];
  door: HotelDoor;
  /** The order just placed, for its thank-you; cleared once seen. */
  placed: string | null;
}

/** A stay with nothing in it yet. One object, so selectors that fall back to it stay stable. */
export const EMPTY_STAY: HotelStay = Object.freeze({
  room: '',
  lastName: '',
  cart: [],
  orders: [],
  requests: [],
  messages: [],
  done: [],
  door: 'none',
  placed: null,
}) as HotelStay;

/** A room number as hotels write them: 412, 1203, or with a wing letter, B12. */
export const ROOM_PATTERN = /^[A-Za-z]?\d{1,4}[A-Za-z]?$/;

/** A short number for an order or request, unique among the ones already there. */
function newId(taken: { id: string }[]): string {
  for (;;) {
    const id = String(1000 + Math.floor(Math.random() * 9000));
    if (!taken.some((item) => item.id === id)) return id;
  }
}

interface HotelStayStore {
  stays: Record<string, HotelStay>;
  setRoom: (slug: string, room: string, lastName?: string) => void;
  addDish: (slug: string, dishId: string, choice?: string) => void;
  setLine: (slug: string, key: string, qty: number) => void;
  clearCart: (slug: string) => void;
  placeOrder: (slug: string, order: Omit<HotelOrder, 'id' | 'at'>) => string;
  sendRequest: (slug: string, request: Omit<HotelRequest, 'id' | 'at'>) => string;
  sendMessage: (slug: string, text: string) => void;
  toggleDone: (slug: string, id: string) => void;
  setDoor: (slug: string, door: HotelDoor) => void;
  seenPlaced: (slug: string) => void;
}

export const useHotelStay = create<HotelStayStore>()(
  persist(
    (set, get) => {
      const stay = (slug: string) => get().stays[slug] ?? EMPTY_STAY;
      const update = (slug: string, change: (stay: HotelStay) => Partial<HotelStay>) =>
        set((state) => {
          const before = state.stays[slug] ?? EMPTY_STAY;
          return { stays: { ...state.stays, [slug]: { ...before, ...change(before) } } };
        });
      return {
        stays: {},
        setRoom: (slug, room, lastName) =>
          update(slug, (s) => ({ room: room.trim().toUpperCase(), lastName: (lastName ?? s.lastName).trim() })),
        addDish: (slug, dishId, choice) => update(slug, (s) => ({ cart: addToCart(s.cart, dishId, choice) })),
        setLine: (slug, key, qty) => update(slug, (s) => ({ cart: setQty(s.cart, key, qty) })),
        clearCart: (slug) => update(slug, () => ({ cart: [] })),
        placeOrder: (slug, order) => {
          const id = newId([...stay(slug).orders, ...stay(slug).requests]);
          update(slug, (s) => ({ orders: [{ ...order, id, at: Date.now() }, ...s.orders], cart: [], placed: id }));
          return id;
        },
        sendRequest: (slug, request) => {
          const id = newId([...stay(slug).orders, ...stay(slug).requests]);
          update(slug, (s) => ({ requests: [{ ...request, id, at: Date.now() }, ...s.requests] }));
          return id;
        },
        sendMessage: (slug, text) =>
          update(slug, (s) => ({
            messages: [...s.messages, { id: `${Date.now()}-${s.messages.length}`, at: Date.now(), text: text.trim() }],
          })),
        toggleDone: (slug, id) =>
          update(slug, (s) => ({ done: s.done.includes(id) ? s.done.filter((d) => d !== id) : [...s.done, id] })),
        setDoor: (slug, door) => update(slug, () => ({ door })),
        seenPlaced: (slug) => update(slug, () => ({ placed: null })),
      };
    },
    {
      name: 'grabbit-hotel-stay',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Read back on the page, after the first render matches the server's.
      skipHydration: true,
    },
  ),
);
