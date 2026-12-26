/**
 * In-room dining from the hotel guide: the cart's lines, the bill, when the kitchen can
 * send each dish, and the steps an order and a request go through.
 */
import type { HotelDish, HotelMenu, HotelMenuSection } from '@/content/hotelMenu';
import { DAY, formatMinute, hotelClock, isOpen } from './hours';

/** A dish in the cart, with the guest's pick when the dish asks for one. */
export interface CartLine {
  key: string;
  dishId: string;
  choice?: string;
  qty: number;
}

/** The most of one line a guest can order from the guide; more is a call to the kitchen. */
export const MAX_QTY = 20;

/** One line per dish and pick: two lassis, one sweet and one salted, are two lines. */
export const lineKey = (dishId: string, choice?: string) => (choice ? `${dishId}|${choice}` : dishId);

export function addToCart(lines: readonly CartLine[], dishId: string, choice?: string): CartLine[] {
  const key = lineKey(dishId, choice);
  if (lines.some((line) => line.key === key))
    return lines.map((line) => (line.key === key ? { ...line, qty: Math.min(MAX_QTY, line.qty + 1) } : line));
  return [...lines, { key, dishId, ...(choice ? { choice } : {}), qty: 1 }];
}

/** Sets a line's quantity; nought or less takes it out. */
export function setQty(lines: readonly CartLine[], key: string, qty: number): CartLine[] {
  if (qty <= 0) return lines.filter((line) => line.key !== key);
  return lines.map((line) => (line.key === key ? { ...line, qty: Math.min(MAX_QTY, Math.floor(qty)) } : line));
}

/** How many of a dish are in the cart, over all its picks. */
export const countOf = (lines: readonly CartLine[], dishId: string) =>
  lines.reduce((sum, line) => (line.dishId === dishId ? sum + line.qty : sum), 0);

export interface DishEntry {
  dish: HotelDish;
  section: HotelMenuSection;
}

/** Every dish on a menu by its id, with the section that says when it's served. */
export function dishIndex(menu: HotelMenu): Map<string, DishEntry> {
  const index = new Map<string, DishEntry>();
  for (const section of menu.sections) for (const dish of section.dishes) index.set(dish.id, { dish, section });
  return index;
}

export interface CartView {
  lines: (CartLine & DishEntry)[];
  count: number;
  subtotal: number;
  tax: number;
  total: number;
}

/** Rounds to paise. */
const paise = (amount: number) => Math.round(amount * 100) / 100;

/** The cart against the menu: lines whose dish has left the menu drop out. */
export function viewCart(lines: readonly CartLine[], menu: HotelMenu): CartView {
  const index = dishIndex(menu);
  const known = lines.flatMap((line) => {
    const entry = index.get(line.dishId);
    return entry && line.qty > 0 ? [{ ...line, ...entry }] : [];
  });
  const subtotal = known.reduce((sum, line) => sum + line.dish.price * line.qty, 0);
  const tax = paise(subtotal * menu.tax.rate);
  return {
    lines: known,
    count: known.reduce((sum, line) => sum + line.qty, 0),
    subtotal,
    tax,
    total: paise(subtotal + tax),
  };
}

/** Rupees as Indians write them: ₹1,295, or ₹61.70 with paise. */
export function inr(amount: number): string {
  const whole = Number.isInteger(amount);
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** Whether the kitchen serves everything in the cart at a minute of the hotel's day. */
export const servedAt = (view: CartView, minute: number) => view.lines.every((line) => isOpen(line.section.hours, minute));

const MINUTE = 60_000;

/**
 * When a cart can be brought later: on the quarter hour, every `step` minutes from `lead`
 * minutes ahead for the next day, at the times its every dish is served.
 */
export function deliverySlots(view: CartView, now: number, timeZone: string, lead = 45, step = 30): number[] {
  const quarter = 15 * MINUTE;
  const first = Math.ceil((now + lead * MINUTE) / quarter) * quarter;
  const slots: number[] = [];
  for (let at = first; at <= now + DAY * MINUTE; at += step * MINUTE)
    if (servedAt(view, hotelClock(at, timeZone).minutes)) slots.push(at);
  return slots;
}

/** "Today, 8:30 PM" or "Tomorrow, 7 AM", on the hotel's clock. */
export function slotLabel(at: number, now: number, timeZone: string): string {
  const then = hotelClock(at, timeZone);
  const today = hotelClock(now, timeZone).day;
  return `${then.day === today ? 'Today' : 'Tomorrow'}, ${formatMinute(then.minutes)}`;
}

/** What an order goes through, to the door. */
export const ORDER_STEPS = ['Order placed', 'The kitchen has it', 'Being cooked', 'On its way', 'Delivered'] as const;

/** What a request goes through, unless its type says otherwise. */
export const REQUEST_STEPS = ['Sent', 'Seen', 'On the way', 'Done'] as const;

/**
 * Seconds after it's sent that a sample hotel's order or request reaches each step. A sample
 * has no kitchen or team behind it, so its steps move on their own, quickly enough to watch.
 */
export const DEMO_ORDER_AT = [0, 6, 16, 40, 70] as const;
export const DEMO_REQUEST_AT = [0, 5, 18, 45] as const;

/** Which of `count` steps something sent at `at` has reached by `now`, on a sample's timings. */
export function demoStep(at: number, now: number, marks: readonly number[], count: number): number {
  const seconds = (now - at) / 1000;
  let step = 0;
  for (let i = 0; i < Math.min(count, marks.length); i++) if (seconds >= marks[i]) step = i;
  return step;
}

/**
 * The step an order has reached, as an index into ORDER_STEPS. Only a sample hotel moves on
 * its own; a real hotel's kitchen would report its progress, so until then it stays placed.
 * An order for later waits with the kitchen till its time.
 */
export function orderStep(order: { at: number; deliverAt: number | null }, now: number, sample: boolean): number {
  if (!sample) return 0;
  const step = demoStep(order.at, now, DEMO_ORDER_AT, ORDER_STEPS.length);
  return order.deliverAt === null ? step : Math.min(step, 1);
}

/** The step a request has reached, as an index into its own steps. */
export function requestStep(request: { at: number; steps: readonly string[] }, now: number, sample: boolean): number {
  return sample ? demoStep(request.at, now, DEMO_REQUEST_AT, request.steps.length) : 0;
}
