'use client';

import Link from 'next/link';
import { ORDER_STEPS, inr, orderStep, viewCart } from '@/lib/hotel/order';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { useHydrated, useNow, useStay } from './useStay';
import s from './hotel.module.css';

/** At the foot of the screen: the order on its way, or else what's waiting in the cart. */
export function FloatBar() {
  const { hotel, base } = useHotel();
  const stay = useStay(hotel.slug);
  const hydrated = useHydrated();
  const now = useNow(5_000);
  if (!hydrated || now === null || !hotel.menu) return null;

  const last = ORDER_STEPS.length - 1;
  const live = stay.orders.find((order) => order.deliverAt === null && orderStep(order, now, Boolean(hotel.mock)) < last);
  if (live)
    return (
      <Link href={`${base}/requests`} className={s.float}>
        <span className={s.floatIcon}>
          <HotelIcon name="cloche" />
        </span>
        <span className={s.floatText}>
          <strong>{ORDER_STEPS[orderStep(live, now, Boolean(hotel.mock))]}</strong>
          <small>
            Order {live.id} · Room {live.room}
          </small>
        </span>
        <span className={s.floatGo}>Track</span>
      </Link>
    );

  const cart = viewCart(stay.cart, hotel.menu);
  if (cart.count === 0) return null;
  return (
    <Link href={`${base}/cart`} className={s.float}>
      <span className={s.floatCount}>{cart.count}</span>
      <span className={s.floatText}>
        <strong>
          {cart.count === 1 ? '1 item' : `${cart.count} items`} · {inr(cart.subtotal)}
        </strong>
        <small>In-room dining</small>
      </span>
      <span className={s.floatGo}>View cart</span>
    </Link>
  );
}
