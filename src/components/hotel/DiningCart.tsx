'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatHours, hotelClock, isOpen } from '@/lib/hotel/hours';
import { MAX_QTY, deliverySlots, inr, servedAt, slotLabel, viewCart } from '@/lib/hotel/order';
import { useHotelStay } from '@/store/hotelStay';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { Stepper } from './Stepper';
import { VegMark } from './VegMark';
import { useHydrated, useNow, useStay } from './useStay';
import s from './hotel.module.css';
import d from './dining.module.css';

/** "A", "A and B", "A, B and C". */
const listOf = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** The cart and checkout for in-room dining: where, what, notes, when, how to pay, the bill. */
export function DiningCart() {
  const { hotel, base, openRoom } = useHotel();
  const router = useRouter();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const setLine = useHotelStay((state) => state.setLine);
  const placeOrder = useHotelStay((state) => state.placeOrder);
  const now = useNow(30_000);
  const [notes, setNotes] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [people, setPeople] = useState(1);
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [slot, setSlot] = useState<number | null>(null);
  const [pay, setPay] = useState<'room' | 'door'>('room');
  const [placing, setPlacing] = useState(false);
  const menu = hotel.menu;

  if (!menu) return null;
  if (placing)
    return (
      <p className={d.waiting} role="status">
        <HotelIcon name="cloche" />
        Placing your order…
      </p>
    );
  if (!hydrated || now === null) return <div className={d.waiting} aria-busy="true" />;

  const view = viewCart(stay.cart, menu);
  if (view.count === 0)
    return (
      <div className={d.empty}>
        <span className={d.emptyIcon}>
          <HotelIcon name="cloche" />
        </span>
        <h2 className={d.emptyTitle}>Your cart is empty</h2>
        <p className={d.emptyText}>Add something from the menu and it’ll wait here.</p>
        <Link href={`${base}/dining`} className={s.primary}>
          See the menu
        </Link>
      </div>
    );

  const minute = hotelClock(now, hotel.timeZone).minutes;
  const canNow = servedAt(view, minute);
  const slots = deliverySlots(view, now, hotel.timeZone);
  const mode = canNow ? when : 'later';
  const chosen = slot !== null && slots.includes(slot) ? slot : (slots[0] ?? null);
  const closed = view.lines
    .filter((line) => !isOpen(line.section.hours, minute))
    .map((line) => line.section)
    .filter((section, i, all) => all.indexOf(section) === i);
  // The dishes the kitchen isn't serving now, by name, once each.
  const apart = [...new Set(view.lines.filter((line) => !isOpen(line.section.hours, minute)).map((line) => line.dish.name))];
  const needRoom = stay.room === '';
  const needName = pay === 'room' && stay.lastName === '';
  const dial = hotel.dining.find((outlet) => outlet.menu)?.dial;

  function place() {
    if (!menu) return;
    if (needRoom || needName) {
      openRoom({ needName: pay === 'room' });
      return;
    }
    if (mode === 'later' && chosen === null) return;
    setPlacing(true);
    placeOrder(hotel.slug, {
      room: stay.room,
      lines: view.lines.map((line) => ({
        dishId: line.dish.id,
        name: line.dish.name,
        ...(line.choice ? { choice: line.choice } : {}),
        qty: line.qty,
        price: line.dish.price,
        diet: line.dish.diet,
      })),
      notes,
      ...(note.trim() ? { note: note.trim() } : {}),
      people,
      deliverAt: mode === 'now' ? null : chosen,
      pay,
      subtotal: view.subtotal,
      tax: view.tax,
      total: view.total,
      eta: menu.eta,
    });
    router.push(`${base}/requests`);
  }

  return (
    <div className={d.cart}>
      <section className={d.block} aria-labelledby="to-title">
        <h2 id="to-title" className={d.blockTitle}>
          Deliver to
        </h2>
        <div className={d.deliver}>
          <span className={d.deliverIcon}>
            <HotelIcon name="key" />
          </span>
          <span className={d.deliverText}>
            <strong>{stay.room ? `Room ${stay.room}` : 'Add your room'}</strong>
            <small>
              {!stay.room
                ? 'So we know where to bring it'
                : stay.lastName
                  ? stay.lastName
                  : pay === 'room'
                    ? 'Add your last name to bill the room'
                    : 'Last name not added'}
            </small>
          </span>
          <button type="button" className={s.mini} onClick={() => openRoom({ needName: pay === 'room' })}>
            {stay.room ? 'Change' : 'Add'}
          </button>
        </div>
      </section>

      <section className={d.block} aria-labelledby="items-title">
        <div className={d.blockHead}>
          <h2 id="items-title" className={d.blockTitle}>
            Your order
          </h2>
          <Link href={`${base}/dining`} className={d.addMore}>
            <HotelIcon name="plus" />
            Add more
          </Link>
        </div>
        <ul className={d.lines}>
          {view.lines.map((line) => (
            <li key={line.key} className={d.line}>
              <VegMark diet={line.dish.diet} />
              <span className={d.lineText}>
                <span className={d.lineName}>{line.dish.name}</span>
                {line.choice && <span className={d.lineChoice}>{line.choice}</span>}
                <span className={d.lineEach}>{inr(line.dish.price)} each</span>
              </span>
              <span className={d.lineEnd}>
                <Stepper
                  small
                  value={line.qty}
                  max={MAX_QTY}
                  onChange={(qty) => setLine(hotel.slug, line.key, qty)}
                  label={line.dish.name}
                />
                <span className={d.lineTotal}>{inr(line.dish.price * line.qty)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={d.block} aria-labelledby="kitchen-title">
        <h2 id="kitchen-title" className={d.blockTitle}>
          For the kitchen
        </h2>
        <div className={s.chips}>
          {menu.notes.map((label) => {
            const on = notes.includes(label);
            return (
              <button
                key={label}
                type="button"
                className={s.chip}
                aria-pressed={on}
                onClick={() => setNotes((all) => (on ? all.filter((n) => n !== label) : [...all, label]))}
              >
                {on && <HotelIcon name="check" />}
                {label}
              </button>
            );
          })}
        </div>
        <label className={s.field}>
          <span className={s.fieldLabel}>Allergies, or anything else</span>
          <textarea
            className={s.textarea}
            rows={2}
            maxLength={300}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="A nut allergy, no ice in the drinks…"
          />
        </label>
        <div className={s.countRow}>
          <span className={s.fieldLabel}>Plates and cutlery for</span>
          <Stepper value={people} min={1} max={10} onChange={setPeople} label="person" />
        </div>
      </section>

      <fieldset className={`${d.block} ${d.choose}`}>
        <legend className={d.blockTitle}>When</legend>
        <label className={d.option} data-off={!canNow || undefined}>
          <input type="radio" name="when" checked={mode === 'now'} disabled={!canNow} onChange={() => setWhen('now')} />
          <span className={d.optionText}>
            <strong>As soon as it’s ready</strong>
            <small>
              {canNow
                ? `About ${menu.eta[0]}–${menu.eta[1]} minutes`
                : `${closed.map((section) => `${section.name} is served ${formatHours(section.hours)}`).join('; ')}.`}
            </small>
          </span>
        </label>
        <label className={d.option} data-off={slots.length === 0 || undefined}>
          <input
            type="radio"
            name="when"
            checked={mode === 'later'}
            disabled={slots.length === 0}
            onChange={() => setWhen('later')}
          />
          <span className={d.optionText}>
            <strong>Later</strong>
            <small>Pick a time, up to a day ahead</small>
          </span>
        </label>
        {mode === 'later' &&
          (chosen !== null ? (
            <label className={s.field}>
              <span className={s.fieldLabel}>Bring it at</span>
              <select className={s.input} value={chosen} onChange={(event) => setSlot(Number(event.target.value))}>
                {slots.map((at) => (
                  <option key={at} value={at}>
                    {slotLabel(at, now, hotel.timeZone)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className={s.hint}>
              {listOf(apart)} {apart.length > 1 ? 'are' : 'is'} served at other hours from the rest of your order, so
              it can’t all come together. Order {apart.length > 1 ? 'them on their' : 'it on its'} own.
            </p>
          ))}
      </fieldset>

      <fieldset className={`${d.block} ${d.choose}`}>
        <legend className={d.blockTitle}>Pay</legend>
        <label className={d.option}>
          <input type="radio" name="pay" checked={pay === 'room'} onChange={() => setPay('room')} />
          <span className={d.optionText}>
            <strong>Add to my room bill</strong>
            <small>Settle it when you check out</small>
          </span>
        </label>
        <label className={d.option}>
          <input type="radio" name="pay" checked={pay === 'door'} onChange={() => setPay('door')} />
          <span className={d.optionText}>
            <strong>Pay when it arrives</strong>
            <small>UPI, card or cash at your door</small>
          </span>
        </label>
      </fieldset>

      <section className={d.block} aria-labelledby="bill-title">
        <h2 id="bill-title" className={d.blockTitle}>
          Bill
        </h2>
        <dl className={d.bill}>
          <div>
            <dt>Items</dt>
            <dd>{inr(view.subtotal)}</dd>
          </div>
          <div>
            <dt>
              {menu.tax.label} {Math.round(menu.tax.rate * 100)}%
            </dt>
            <dd>{inr(view.tax)}</dd>
          </div>
          <div className={d.billTotal}>
            <dt>To pay</dt>
            <dd>{inr(view.total)}</dd>
          </div>
        </dl>
        {dial && <p className={d.billNote}>Rather order by phone? Dial {dial} from your room.</p>}
        {hotel.mock && <p className={d.sample}>Sample hotel: this order isn’t sent anywhere.</p>}
      </section>

      <div className={d.barSlot}>
        <button
          type="button"
          className={d.place}
          onClick={place}
          disabled={mode === 'later' && chosen === null}
        >
          <span>{needRoom ? 'Add your room to order' : needName ? 'Add your last name to order' : 'Place order'}</span>
          <strong>{inr(view.total)}</strong>
        </button>
      </div>
    </div>
  );
}
