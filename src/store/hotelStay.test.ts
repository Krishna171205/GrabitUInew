import { beforeEach, describe, expect, it, vi } from 'vitest';

// The store saves to localStorage, which tests run without: give it one in memory, before
// the store is made (static imports would run first, so it's imported below).
const saved = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
});

const { EMPTY_STAY, ROOM_PATTERN, useHotelStay } = await import('./hotelStay');

const SLUG = 'test-hotel';
const stay = (slug = SLUG) => useHotelStay.getState().stays[slug] ?? EMPTY_STAY;

const ORDER = {
  room: '412',
  lines: [{ dishId: 'chai', name: 'Chai', qty: 2, price: 145, diet: 'veg' as const }],
  notes: [],
  people: 1,
  deliverAt: null,
  pay: 'room' as const,
  subtotal: 290,
  tax: 14.5,
  total: 304.5,
  eta: [30, 40] as const,
};

const TOWELS = {
  room: '412',
  type: 'towels',
  label: 'Fresh towels',
  team: 'Housekeeping',
  detail: '2 towels',
  steps: ['Sent', 'Seen', 'On the way', 'Done'],
};

beforeEach(() => {
  useHotelStay.setState({ stays: {} });
  saved.clear();
});

describe('a stay kept on the phone', () => {
  it('takes room numbers as hotels write them', () => {
    for (const room of ['412', '1203', 'B12', '12a']) expect(ROOM_PATTERN.test(room)).toBe(true);
    for (const room of ['', 'room 4', '12345', '4-12', 'AB12']) expect(ROOM_PATTERN.test(room)).toBe(false);
  });

  it('keeps the room in capitals, and the last name until it changes', () => {
    useHotelStay.getState().setRoom(SLUG, ' b12 ', ' Rao ');
    expect(stay()).toMatchObject({ room: 'B12', lastName: 'Rao' });
    useHotelStay.getState().setRoom(SLUG, '413');
    expect(stay()).toMatchObject({ room: '413', lastName: 'Rao' });
  });

  it('fills and empties the cart', () => {
    const { addDish, setLine, clearCart } = useHotelStay.getState();
    addDish(SLUG, 'chai');
    addDish(SLUG, 'chai');
    addDish(SLUG, 'lassi', 'Sweet');
    expect(stay().cart).toEqual([
      { key: 'chai', dishId: 'chai', qty: 2 },
      { key: 'lassi|Sweet', dishId: 'lassi', choice: 'Sweet', qty: 1 },
    ]);
    setLine(SLUG, 'chai', 0);
    expect(stay().cart.map((line) => line.key)).toEqual(['lassi|Sweet']);
    clearCart(SLUG);
    expect(stay().cart).toEqual([]);
  });

  it('places an order newest first, empties the cart and flags it for its thank-you', () => {
    const { addDish, placeOrder, seenPlaced } = useHotelStay.getState();
    addDish(SLUG, 'chai');
    const first = placeOrder(SLUG, ORDER);
    const second = placeOrder(SLUG, ORDER);
    expect(first).not.toBe(second);
    expect(stay().orders.map((order) => order.id)).toEqual([second, first]);
    expect(stay().cart).toEqual([]);
    expect(stay().placed).toBe(second);
    seenPlaced(SLUG);
    expect(stay().placed).toBeNull();
  });

  it('numbers orders and requests apart from each other', () => {
    const { placeOrder, sendRequest } = useHotelStay.getState();
    const ids = new Set<string>();
    for (let i = 0; i < 30; i++) {
      ids.add(placeOrder(SLUG, ORDER));
      ids.add(sendRequest(SLUG, TOWELS));
    }
    expect(ids.size).toBe(60);
    for (const id of ids) expect(id).toMatch(/^\d{4}$/);
    expect(stay().requests[0]).toMatchObject({ ...TOWELS });
  });

  it('ticks things off and back, keeps messages in order and sets the door sign', () => {
    const { toggleDone, sendMessage, setDoor } = useHotelStay.getState();
    toggleDone(SLUG, 'wifi');
    toggleDone(SLUG, 'power');
    toggleDone(SLUG, 'wifi');
    expect(stay().done).toEqual(['power']);
    sendMessage(SLUG, '  Could I have an extra pillow?  ');
    sendMessage(SLUG, 'Thank you');
    expect(stay().messages.map((message) => message.text)).toEqual(['Could I have an extra pillow?', 'Thank you']);
    setDoor(SLUG, 'dnd');
    expect(stay().door).toBe('dnd');
  });

  it('keeps each hotel’s stay apart', () => {
    useHotelStay.getState().addDish('one', 'chai');
    expect(stay('one').cart).toHaveLength(1);
    expect(stay('two')).toBe(EMPTY_STAY);
  });

  it('saves the stay on the phone under its own key', () => {
    useHotelStay.getState().setRoom(SLUG, '412');
    const raw = saved.get('grabbit-hotel-stay');
    expect(raw).toBeDefined();
    expect(JSON.parse(raw ?? '{}').state.stays[SLUG].room).toBe('412');
  });
});
