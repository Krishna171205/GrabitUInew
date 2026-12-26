'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { formatMinute, hotelClock } from '@/lib/hotel/hours';
import { ORDER_STEPS, inr, orderStep, requestStep, slotLabel } from '@/lib/hotel/order';
import { useHotelStay, type HotelOrder, type HotelRequest } from '@/store/hotelStay';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { useHydrated, useNow, useStay } from './useStay';
import s from './hotel.module.css';
import d from './dining.module.css';

/** A bar in segments, one per step, filled up to the step reached. */
function Progress({ steps, at }: { steps: readonly string[]; at: number }) {
  return (
    <ol className={d.progress} aria-label="Progress">
      {steps.map((label, i) => (
        <li
          key={label}
          className={d.progressStep}
          data-state={i < at ? 'done' : i === at ? 'now' : undefined}
          aria-current={i === at ? 'step' : undefined}
        >
          <span className={d.srOnly}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

function OrderCard({ order, now }: { order: HotelOrder; now: number }) {
  const { hotel } = useHotel();
  const time = (at: number) => formatMinute(hotelClock(at, hotel.timeZone).minutes);
  const step = orderStep(order, now, Boolean(hotel.mock));
  const done = step === ORDER_STEPS.length - 1;
  const later = order.deliverAt !== null;
  const dial = hotel.dining.find((outlet) => outlet.menu)?.dial;
  return (
    <li className={d.card} data-done={done || undefined}>
      <div className={d.cardHead}>
        <span className={d.cardIcon}>
          <HotelIcon name="cloche" />
        </span>
        <span className={d.cardTitle}>
          <strong>In-room dining</strong>
          <small>
            Order {order.id} · {time(order.at)} · Room {order.room}
          </small>
        </span>
        <span className={d.status} data-done={done || undefined}>
          {later && step >= 1 ? 'Scheduled' : ORDER_STEPS[step]}
        </span>
      </div>
      <Progress steps={ORDER_STEPS} at={step} />
      <p className={d.cardWhen}>
        {later && order.deliverAt !== null
          ? `Coming ${slotLabel(order.deliverAt, now, hotel.timeZone).replace(/^T/, 't')}`
          : done
            ? 'Enjoy your meal!'
            : `Expected by ${time(order.at + order.eta[1] * 60_000)}`}
      </p>
      <p className={d.cardLines}>
        {order.lines.map((line) => `${line.qty} × ${line.name}${line.choice ? ` (${line.choice})` : ''}`).join(', ')}
      </p>
      <p className={d.cardFoot}>
        <span>
          {inr(order.total)} · {order.pay === 'room' ? 'on your room bill' : 'pay at the door'}
        </span>
        {!done && dial && <span>To change it, dial {dial}</span>}
      </p>
    </li>
  );
}

function RequestCard({ request, now }: { request: HotelRequest; now: number }) {
  const { hotel } = useHotel();
  const step = requestStep(request, now, Boolean(hotel.mock));
  const done = step === request.steps.length - 1;
  const icon = hotel.requests.find((type) => type.id === request.type)?.icon ?? 'bell';
  return (
    <li className={d.card} data-done={done || undefined}>
      <div className={d.cardHead}>
        <span className={d.cardIcon}>
          <HotelIcon name={icon} />
        </span>
        <span className={d.cardTitle}>
          <strong>{request.label}</strong>
          <small>
            {request.team} · {formatMinute(hotelClock(request.at, hotel.timeZone).minutes)} · Room {request.room}
          </small>
        </span>
        <span className={d.status} data-done={done || undefined}>
          {request.steps[step]}
        </span>
      </div>
      <Progress steps={request.steps} at={step} />
      {request.detail && <p className={d.cardLines}>{request.detail}</p>}
    </li>
  );
}

function Chat() {
  const { hotel } = useHotel();
  const stay = useStay(hotel.slug);
  const sendMessage = useHotelStay((state) => state.sendMessage);
  const [text, setText] = useState('');
  const list = useRef<HTMLOListElement>(null);

  // Keep the newest message in view inside the thread, without moving the page.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [stay.messages.length]);

  function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    sendMessage(hotel.slug, text);
    setText('');
  }

  return (
    <div className={d.chat}>
      <ol ref={list} className={d.chatList}>
        <li className={d.msgThem}>
          {hotel.mock
            ? 'This is a sample hotel, so no one will answer here. At a real hotel, the front desk replies in this thread, day or night.'
            : `Hello! Write to us here any time, or dial ${hotel.frontDesk.dial} from your room phone.`}
        </li>
        {stay.messages.map((message) => (
          <li key={message.id} className={d.msgMe}>
            <span>{message.text}</span>
            <small>{formatMinute(hotelClock(message.at, hotel.timeZone).minutes)} · Sent</small>
          </li>
        ))}
      </ol>
      <form className={d.chatForm} onSubmit={send}>
        <label className={d.srOnly} htmlFor="chat-text">
          Message to the front desk
        </label>
        <input
          id="chat-text"
          className={d.chatInput}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write a message"
          maxLength={500}
          autoComplete="off"
        />
        <button type="submit" className={d.chatSend} aria-label="Send" disabled={!text.trim()}>
          <HotelIcon name="send" />
        </button>
      </form>
    </div>
  );
}

/** Orders and requests with where each has got to, the thank-you for an order just placed, and a line to the desk. */
export function RequestsView() {
  const { hotel, base } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const now = useNow(1_000);
  const seenPlaced = useHotelStay((state) => state.seenPlaced);
  const [thanks, setThanks] = useState<string | null>(null);

  // Thank the guest for the order just placed, once: the flag clears as it's shown.
  useEffect(() => {
    if (!hydrated || !stay.placed) return;
    setThanks(stay.placed);
    seenPlaced(hotel.slug);
  }, [hydrated, stay.placed, hotel.slug, seenPlaced]);

  // A link to #chat lands before the thread has rendered; go there once it has.
  useEffect(() => {
    if (hydrated && window.location.hash === '#chat') document.getElementById('chat')?.scrollIntoView();
  }, [hydrated]);

  if (!hydrated || now === null) return <div className={d.waiting} aria-busy="true" />;

  const thanked = thanks ? stay.orders.find((order) => order.id === thanks) : undefined;
  const items = [
    ...stay.orders.map((order) => ({ at: order.at, key: `o${order.id}`, node: <OrderCard order={order} now={now} /> })),
    ...stay.requests.map((request) => ({
      at: request.at,
      key: `r${request.id}`,
      node: <RequestCard request={request} now={now} />,
    })),
  ].sort((a, b) => b.at - a.at);

  return (
    <div className={d.requests}>
      {thanked && (
        <section className={d.thanks} aria-labelledby="thanks-title">
          <span className={d.thanksIcon}>
            <HotelIcon name="check" />
          </span>
          <h2 id="thanks-title" className={d.thanksTitle}>
            Order placed
          </h2>
          <p className={d.thanksText}>
            {thanked.deliverAt === null
              ? `Coming to Room ${thanked.room} in about ${thanked.eta[0]}–${thanked.eta[1]} minutes.`
              : `Coming to Room ${thanked.room}, ${slotLabel(thanked.deliverAt, now, hotel.timeZone).replace(/^T/, 't')}.`}
          </p>
          <p className={d.thanksSmall}>
            Order {thanked.id} · {inr(thanked.total)} · {thanked.pay === 'room' ? 'on your room bill' : 'pay at the door'}
          </p>
        </section>
      )}

      <section className={d.block} aria-labelledby="track-title">
        <h2 id="track-title" className={d.blockTitle}>
          Orders and requests
        </h2>
        {hotel.mock && items.length > 0 && (
          <p className={d.sample}>Sample hotel: nothing is sent anywhere. Each step moves on by itself, so you can see how it works.</p>
        )}
        {items.length === 0 ? (
          <div className={d.none}>
            <p>Nothing yet. Ask for towels, a wake-up call or a meal, and you’ll see it here.</p>
            <div className={d.noneLinks}>
              <Link href={`${base}#ask`} className={s.mini}>
                Ask for something
              </Link>
              {hotel.menu && (
                <Link href={`${base}/dining`} className={s.mini}>
                  Order food
                </Link>
              )}
            </div>
          </div>
        ) : (
          <ul className={d.track}>
            {items.map((item) => (
              <Fragment key={item.key}>{item.node}</Fragment>
            ))}
          </ul>
        )}
      </section>

      <section id="chat" className={d.block} aria-labelledby="chat-title">
        <h2 id="chat-title" className={d.blockTitle}>
          Message the front desk
        </h2>
        <Chat />
      </section>
    </div>
  );
}
