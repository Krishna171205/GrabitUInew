'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { GrabbitOrderWithItems, GrabbitOrderStatus } from '@gradient365/gradient-commons';
import { useCart } from '@/store/cart';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { downloadReceipt } from '@/components/gb/receipt';
import { InvoicePage } from '@/components/gb/InvoicePage';
import { PickupTracker } from '@/components/gb/PickupTracker';
import { useBackTo } from '@/lib/useBackTo';
import { directionsUrl, distanceLabel } from '@/components/gb/maps';
import { getSavedCoords } from '@/components/gb/location';
import { resumePayment, PENDING_ORDER_KEY } from '@/lib/cashfree';
import { useBrandOutlets } from '@/components/gb/OutletSwitch';
import { tableForOrder, useTableHome, useMenuPath } from '@/lib/dinein';
import { useCafePath } from '@/lib/skinContext';

function stepIndex(s: GrabbitOrderStatus): number {
  const map: Record<GrabbitOrderStatus, number> = {
    pending: 0, new_order: 0, confirmed: 1, prepping: 1, ready: 2, completed: 3, cancelled: 0,
  };
  return map[s] ?? 0;
}

// What the rider card under the address says, in step with what actually happened - it used
// to say "is bringing it" for every non-empty rider name regardless of status, so a
// delivered or failed order still read as one currently in transit, contradicting the
// subtitle and timeline on the very same screen.
function riderStatusLine(status: string, riderName: string | null): string {
  if (status === 'delivered') return riderName ? `${riderName} delivered it` : 'Delivered';
  if (status === 'failed') return riderName ? `${riderName} could not complete this delivery` : 'This delivery could not be completed';
  if (status === 'assigned') return riderName ? `${riderName} is on the way to collect it` : 'A rider is on the way to collect it';
  return riderName ? `${riderName} is bringing it` : 'On its way to you';
}

// Same fix for the café row's one-line summary, which had the identical "bringing it to
// you" for every status including delivered and failed.
function cafeRowDeliverySub(status: string, distanceKm: number | null | undefined): string {
  if (status === 'delivered') return distanceKm != null ? `${distanceKm} km · delivered` : 'Delivered';
  if (status === 'failed') return distanceKm != null ? `${distanceKm} km · delivery not completed` : 'Delivery not completed';
  return distanceKm != null ? `${distanceKm} km away · bringing it to you` : 'Bringing it to you';
}

/**
 * The specific mistake the payment screens exist to prevent.
 *
 * A customer told their payment failed reaches for the UPI app they just used, finds our
 * payee sitting in its history, and pays it directly. That money arrives with no checkout
 * session attached, so it cannot be matched to any order: Cashfree refunds it days later
 * and the customer is left having paid for an order that was never placed. It is how
 * order 2693 lost Rs. 410, and no retry button on its own stops someone who has already
 * decided the app is broken. Naming the mistake is what stops it.
 */
function PayHereOnlyNote({ style }: { style?: React.CSSProperties }) {
  return (
    <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', padding: '11px 13px', background: '#FDF3E0', border: '1px solid #F0DFBE', borderRadius: 13, textAlign: 'left', ...style }}>
      <MS name="info" size={17} color="#9A6400" />
      <div style={{ fontSize: 12.5, lineHeight: 1.45, color: '#7A5200', fontWeight: 600 }}>
        Please pay only from here. A payment sent straight from your UPI app can&apos;t be
        linked to this order, so it gets refunded instead of placing it.
      </div>
    </div>
  );
}

// One-line "17 Dec, 3:04 pm" for the facts card on the cancelled-order screen.
function whenLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
}

function OrderFactRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--gb-muted-2)', flex: 'none' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-text)', textAlign: 'right', minWidth: 0 }}>{value}</span>
    </div>
  );
}

type NodeState = 'done' | 'current' | 'upcoming';
function TimelineNode({ state, icon, title, sub, last }: { state: NodeState; icon: string; title: string; sub: string; last?: boolean }) {
  const bg = state === 'done' ? 'var(--gb-green)' : state === 'current' ? 'var(--gb-primary)' : '#fff';
  const border = state === 'upcoming' ? '2px solid #E7DCCC' : `2px solid ${bg}`;
  const iconColor = state === 'upcoming' ? '#C9BCA9' : '#fff';
  const dim = state === 'upcoming';
  return (
    <div style={{ display: 'flex', gap: 14 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ width: 26, height: 26, borderRadius: '50%', background: bg, border, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <MS name={state === 'done' ? 'check' : icon} size={15} fill color={iconColor} />
        </span>
        {!last && <span style={{ width: 2, flex: 1, background: '#EEE4D6', minHeight: 22 }} />}
      </div>
      <div style={{ paddingBottom: 20 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: dim ? '#94A3B8' : 'var(--gb-text)' }}>{title}</div>
        <div style={{ fontSize: 12.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 1 }}>{sub}</div>
      </div>
    </div>
  );
}

// Top-left back button on every terminal header (placed/cancelled/failed). Goes
// straight to the orders list, not router.back(): this screen's own back-button
// history is hijacked by useBackTo below (browser back skips the cart/Cashfree
// entries and lands on /home instead), so a plain back() here would do the same -
// landing a customer who tapped in from their order history on /home instead of
// where they came from.
function BackToOrdersButton() {
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();
  const tableHome = useTableHome(slug); // at a table, back leads to the table, not the orders tab
  return (
    <button
      onClick={() => (tableHome.active ? tableHome.go() : router.push('/orders'))}
      aria-label={tableHome.active ? 'Back to your table' : 'Back to your orders'}
      style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top))', left: 8, width: 38, height: 38, border: 'none', background: 'rgba(255,255,255,.16)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
    >
      <MS name="arrow_back" size={20} color="#fff" />
    </button>
  );
}

export default function OrderPage() {
  const { id, slug } = useParams<{ slug: string; id: string }>();
  const cafePath = useCafePath(slug);
  const menuPath = useMenuPath(slug);
  const token = typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('t') ?? '')
    : '';
  const router = useRouter();
  // At a table, "home" is that table's page; everywhere else the Grabbit home.
  const tableHome = useTableHome(slug);
  const goHome = () => (tableHome.active ? tableHome.go() : router.replace('/home'));
  useBackTo(tableHome.active ? null : '/home'); // browser back matches the "Back to home" button
  const { clearCart } = useCart();
  const [order, setOrder] = useState<GrabbitOrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  // A genuine 404 (bad/expired code, or a customer link for an order that was never
  // created) is permanent, unlike a 502/timeout blip - "Try again" will never recover
  // it, and telling the customer their payment is safe when nothing was ever found is
  // actively misleading. Kept separate from `denied` because the copy differs.
  const [notFound, setNotFound] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  // The pending screen below waits on SSE/poll/verify-payment to move the order
  // out of "pending" - normally seconds. If nothing has moved it after 90s, the
  // last attempt likely failed silently (see PaymentReconciliationService: a
  // single failed attempt never flips the order, by design, so it can retry) -
  // stop implying an imminent auto-redirect and offer a manual check + support.
  const [pendingTooLong, setPendingTooLong] = useState(false);
  const [manualChecking, setManualChecking] = useState(false);
  // What Cashfree says became of the customer's last payment attempt, when the order
  // itself is still pending. A declined attempt leaves the order ACTIVE (and so
  // retriable) for ~30 minutes, so this is the only thing that can tell the customer
  // their payment failed before that expires. See OrderController#verifyPayment.
  const [lastAttempt, setLastAttempt] = useState<{ status: string; reason: string } | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  // Read by the verify poll, which lives in an effect that deliberately does not
  // re-subscribe when the order changes.
  const awaitingPayment = useRef(false);
  // Set alongside `denied`. The polling effect below never re-subscribes, so it cannot
  // see the state; without this it keeps asking for an order it has already been told
  // it cannot have, once a minute, for as long as the tab is open.
  const deniedRef = useRef(false);
  // Same reasoning as deniedRef, for the 404 case: a code that doesn't exist keeps
  // not existing, so stop polling it every 60s once we know.
  const notFoundRef = useRef(false);
  // EventSource retries on its own, forever, with no way to tell it not to. Closing it
  // is the only way to stop a denied page reconnecting to the stream for as long as the
  // tab is open. Held in a ref because the first fetch can resolve before the stream
  // below is even constructed.
  const streamRef = useRef<EventSource | null>(null);
  // Order pages ride on the public code (GRB-7K4P); old numeric links keep working.
  const codeParam = /^GRB-[A-Z0-9]{4}$/i.test(id) ? id.toUpperCase() : null;
  const fetchPath = codeParam ? `/api/proxy/grabit/orders/code/${codeParam}` : `/api/proxy/grabit/orders/${id}`;
  // Payment verify, retry and the live stream all address the numeric id - resolved
  // from the loaded order on code URLs, straight from the param otherwise.
  const numericId = order?.id != null ? String(order.id) : (codeParam ? null : id);
  // The order carries the cafe's name but not where it is, and there is no
  // single-cafe endpoint. The list is two rows today and the browser already has
  // it from the screens before this one.
  const [cafeGeo, setCafeGeo] = useState<{ name: string; outlet_area?: string | null; address?: string | null; city?: string | null; latitude?: number | string | null; longitude?: number | string | null; logo_url?: string | null } | null>(null);
  const [myCoords, setMyCoords] = useState<{ lat: number; lng: number } | null>(null);
  const brandOutlets = useBrandOutlets(slug);
  // Guards the GA4 purchase push below against firing twice for the same order -
  // the effect it lives in re-runs on every poll/SSE refresh, not just the
  // transition into "placed".
  const purchaseFiredRef = useRef<number | null>(null);
  useEffect(() => {
    setMyCoords(getSavedCoords());
    if (!slug) return;
    let cancelled = false;
    fetch('/api/proxy/grabit/cafes')
      .then(r => (r.ok ? r.json() : []))
      .then((list: { slug: string; name: string; outlet_area?: string | null; address?: string | null; city?: string | null; latitude?: number | string | null; longitude?: number | string | null; logo_url?: string | null }[]) => {
        if (!cancelled) setCafeGeo(list.find(c => c.slug === slug) ?? null);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  // Cashfree's returnUrl points here for EVERY checkout outcome - paid, failed, or
  // the customer cancelling/backing out - so arrival alone isn't proof of payment.
  // Only clear the cart once the order is confirmed actually placed (non-online
  // payment, or online + paid); a pending/failed/cancelled payment must leave the
  // cart intact so the customer can retry instead of re-adding everything.
  useEffect(() => {
    if (!order) return;
    if (order.payment_method === 'online' && order.payment_status !== 'paid') return;
    clearCart();
    // The cart offers to resume an unpaid order; this one is paid, so drop the stash.
    sessionStorage.removeItem(PENDING_ORDER_KEY);
    sessionStorage.removeItem('grabbit_slot');
    sessionStorage.removeItem('grabbit_table');
    sessionStorage.removeItem('grabbit_table_code');
    sessionStorage.removeItem('grabbit_notes');

    if (purchaseFiredRef.current !== order.id) {
      purchaseFiredRef.current = order.id;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'purchase',
        ecommerce: {
          transaction_id: String(order.id),
          value: order.total_amount,
          currency: 'INR',
          items: order.items.map(item => ({
            item_id: String(item.menu_item_id),
            item_name: item.menu_item_name,
            price: item.unit_price,
            quantity: item.quantity,
          })),
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  useEffect(() => {
    const refresh = (isPoll: boolean): Promise<void> => {
      // fetchPath resolves via codeParam independently of numericId, so a code URL
      // (GRB-xxxx) must NOT wait on numericId here - numericId only becomes non-null
      // AFTER order loads, and order only loads via this same refresh(). Gating this
      // fetch on numericId deadlocked every single code-URL order page: it never
      // fetched at all, ever, and fell straight to the generic "couldn't load" screen
      // on the very first render. verify() and the SSE stream below correctly still
      // wait on numericId - they genuinely need it, and only resolve once refresh()
      // has actually loaded the order.
      // Access is not going to be granted on the next attempt either: the token is
      // wrong or expired, and neither changes while this tab sits open. A stale magic
      // link left open used to poll a 403 every 60s forever, each one a full
      // AccessDeniedException stack trace in the API's log.
      if (deniedRef.current || notFoundRef.current) return Promise.resolve();
      return fetch(`${fetchPath}?t=${encodeURIComponent(token)}`)
        .then(r => {
          // Only an actual authorization verdict means the order isn't theirs. Any
          // other non-ok (a 502 while the API restarts, a dropped connection, a
          // gateway blip) used to land here too and pin the customer on "You don't
          // have access to this order" for good - the 60s poll below would recover
          // the data but nothing ever cleared the flag. Leave the screen as it is
          // and let the next poll sort it out.
          if (r.status === 401 || r.status === 403) {
            deniedRef.current = true;
            streamRef.current?.close();
            setDenied(true);
            return null;
          }
          // A 404 is the backend's real, permanent verdict, not a blip - it used to
          // fall into the generic "couldn't load, try again, payment is safe" bucket
          // below, which reads as a transient server problem and offers a retry
          // button that will 404 again forever.
          if (r.status === 404) {
            notFoundRef.current = true;
            streamRef.current?.close();
            setNotFound(true);
            return null;
          }
          if (!r.ok) return null;
          return r.json();
        })
        .then(d => { if (d) setOrder(d); if (!isPoll) setLoading(false); })
        .catch(() => { if (!isPoll) setLoading(false); });
    };

    // The customer lands here straight from Cashfree checkout, so their arrival is the
    // earliest reliable signal that a payment happened. Ask the backend to confirm it
    // server-to-server right now rather than waiting on the webhook (which is delivered
    // by a third party and can be rejected or dropped) or on the reconciliation cron.
    // Without this the cafe's POS can sit blind for minutes on an order that is already
    // paid, which defeats the point of pre-ordering. Backend ignores the call unless the
    // order is genuinely online+pending, so a refresh or remount costs nothing.
    //
    // The response also carries last_attempt when the order is still pending because
    // the customer's last attempt was declined or abandoned - the only way this page
    // learns that, since the order itself stays pending and retriable for ~30 minutes.
    const verify = (): Promise<void> => {
      if (deniedRef.current || numericId == null) return Promise.resolve();
      return fetch(`/api/proxy/grabit/orders/${numericId}/verify-payment?t=${encodeURIComponent(token)}`, { method: 'POST' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => { setLastAttempt(d?.last_attempt ?? null); })
        .catch(() => { /* cron remains the backstop */ })
        .finally(() => refresh(true));
    };

    verify();
    refresh(false);

    // Pass the per-order token so magic-link visitors (no cookie) still get live
    // updates; cookie-authed sessions work with or without it (proxy prefers cookie).
    // Built once the numeric id is known - on a code URL that is after the load.
    let stream: EventSource | null = null;
    if (numericId != null) {
      const streamUrl = token
        ? `/api/stream/grabit/orders/order/${numericId}?t=${encodeURIComponent(token)}`
        : `/api/stream/grabit/orders/order/${numericId}`;
      stream = new EventSource(streamUrl);
      streamRef.current = stream;
      // A denial can land before this line runs, in which case nothing closed the stream
      // that did not yet exist.
      if (deniedRef.current) stream.close();
      const eventTypes = [
        'PAYMENT_CAPTURED',
        'ORDER_CONFIRMED',
        'ORDER_PREPPING',
        'ORDER_READY',
        'ORDER_COMPLETED',
        'ORDER_STATUS_CHANGED',
      ];
      const onEvent = () => refresh(true);
      eventTypes.forEach(type => stream!.addEventListener(type, onEvent));

      // Cashfree now tells the backend about a declined or abandoned attempt the moment
      // it happens, and the backend relays it here. refresh() would only re-read our own
      // database, which still says "pending" (deliberately - the order stays payable), so
      // this has to verify against Cashfree to learn what actually went wrong. This is the
      // path that gets a customer from "verifying your payment" to "payment failed, retry"
      // without them touching anything or waiting for the next poll.
      stream.addEventListener('PAYMENT_ATTEMPT_FAILED', () => { verify(); });
      // Do NOT close() on error: native EventSource auto-reconnects with backoff and
      // resends Last-Event-ID (server replays missed events). Closing here would kill
      // that and silently degrade to polling. On reconnect, refetch to reconcile.
      stream.onerror = () => { if (!deniedRef.current) refresh(true); };
    }

    // Reconciliation remains the source of correctness after reconnects/deploys.
    const poll = setInterval(() => refresh(true), 60000);

    // refresh() only re-reads our own database, which says "pending" for the entire
    // ~30 minutes Cashfree keeps a declined order ACTIVE. Only verify() asks Cashfree
    // what actually happened, so a customer whose payment just failed needs this to
    // find out - 5s for the first two minutes, which is the window a failure lands in.
    // After that the 60s poll, SSE and the manual check below take over, so a tab left
    // open overnight is not sitting on Cashfree's rate limit.
    let verifyTicks = 0;
    const verifyPoll = setInterval(() => {
      if (!awaitingPayment.current || document.visibilityState !== 'visible') return;
      if (++verifyTicks > 24) { clearInterval(verifyPoll); return; }
      verify();
    }, 5000);

    // Mobile browsers throttle/suspend timers and the SSE connection while the tab
    // is backgrounded (screen locked, app-switched away) - exactly the window during
    // which the order is most likely to actually complete. Without this, a customer
    // reopening the tab keeps looking at whatever state it froze on until the next
    // tick fires, which may be a long time after they're already looking at the
    // screen. Force a reconcile the moment the page is visible again.
    //
    // While payment is outstanding this has to be verify(), not refresh(): coming back
    // from the UPI app is the single most likely moment for the customer to have just
    // been declined, and our own database will not know that for another half hour.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (awaitingPayment.current) verify(); else refresh(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);

    return () => {
      stream?.close();
      clearInterval(poll);
      clearInterval(verifyPoll);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
    };
  }, [fetchPath, numericId, slug, router, token]);

  // Starts counting the moment we're actually showing "pending" to this customer,
  // not from mount - a customer who lands here already paid never sees it at all.
  useEffect(() => {
    awaitingPayment.current = order?.payment_method === 'online' && order?.payment_status === 'pending';
    if (!awaitingPayment.current) {
      setPendingTooLong(false);
      return;
    }
    const timer = setTimeout(() => setPendingTooLong(true), 90000);
    return () => clearTimeout(timer);
  }, [order?.payment_method, order?.payment_status]);

  /**
   * Pay for THIS order again, rather than sending the customer back to the cart.
   *
   * The cart is the wrong instrument here. It lives in localStorage, it holds one
   * cafe at a time, and a WhatsApp link opens in WhatsApp's own in-app browser -
   * a different storage jar entirely, where the cart is empty and there is no
   * session. "Retry payment" would have dropped them on an empty cart.
   *
   * The order already carries the exact items, variations, add-ons, offer and
   * total, and the backend will mint a fresh Cashfree session for any unpaid
   * order (reCreatePaymentSession refuses only a PAID one) authorised by the
   * per-order access token this page already holds. So retrying needs no cart, no
   * login, and cannot drift from what the customer originally ordered.
   */
  const [retrying, setRetrying] = useState(false);
  const retryPayment = async () => {
    setRetryError(null);
    setRetrying(true);
    const err = await resumePayment(order!.id, token, cafePath(`/order/${id}?t=${encodeURIComponent(token)}`));
    // No else branch: on success the browser is already navigating to Cashfree.
    if (err) { setRetryError(err); setRetrying(false); }
  };

  // Same verify+refresh the page already does automatically on landing, exposed as
  // a manual retry for the "still stuck" fallback below - re-polls Cashfree
  // server-to-server rather than trusting anything client-side.
  const checkNow = () => {
    // Post-load by construction (the button only renders on a loaded order), so the
    // numeric id is always at hand - a code param would 404 the id-only endpoints.
    const oid = order?.id ?? (codeParam ? null : id);
    if (oid == null) return;
    setManualChecking(true);
    fetch(`/api/proxy/grabit/orders/${oid}/verify-payment?t=${encodeURIComponent(token)}`, { method: 'POST' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { setLastAttempt(d?.last_attempt ?? null); })
      .catch(() => {})
      .finally(() =>
        fetch(`/api/proxy/grabit/orders/${oid}?t=${encodeURIComponent(token)}`)
          .then(r => (r.ok ? r.json() : null))
          .then(d => { if (d) setOrder(d); })
          .catch(() => {})
          .finally(() => setManualChecking(false)));
  };

  const center = { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: 'var(--gb-muted)', fontSize: 16, background: 'var(--gb-surface)' } as const;
  if (loading) return <div style={center}>Loading…</div>;
  if (denied) return <div style={center}>You don&apos;t have access to this order</div>;
  if (notFound) {
    return (
      <div style={{ ...center, flexDirection: 'column', gap: 14, padding: '0 32px', textAlign: 'center' }}>
        <div>We couldn&apos;t find this order. The link may be wrong or expired.</div>
        <a href="mailto:hello@unifiednexgrade.com" style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-primary)' }}>Contact us</a>
      </div>
    );
  }
  // Reached when the very first load didn't come back - almost always a blip, not a
  // missing order, and telling a customer who just paid that their order does not
  // exist is the single most alarming thing this screen could say. The poll behind
  // this recovers on its own; say so, and give them a button rather than a verdict.
  if (!order) {
    return (
      <div style={{ ...center, flexDirection: 'column', gap: 14, padding: '0 32px', textAlign: 'center' }}>
        <div>We couldn&apos;t load this order just now. Your order and any payment are safe.</div>
        <button
          onClick={() => location.reload()}
          style={{ border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14, fontWeight: 800, padding: '11px 24px', borderRadius: 999, cursor: 'pointer' }}
        >
          Try again
        </button>
        <a href="mailto:hello@unifiednexgrade.com" style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-primary)' }}>Contact us</a>
      </div>
    );
  }

  // Support link on the failed/pending screens: the WhatsApp Business number is
  // template-only outbound messaging (order updates), nobody is watching for
  // inbound replies there, so a customer's message would just sit unread. Email
  // pre-fills the order context so the customer only has to hit send.
  const supportEmailUrl = `mailto:hello@unifiednexgrade.com?subject=${encodeURIComponent(
    `Help with order #${order.public_code ?? order.id} — ${order.cafe_name ?? slug}`
  )}&body=${encodeURIComponent(
    `Order ID: ${order.public_code ?? order.id}\nCafe: ${order.cafe_name ?? slug}\nAmount: ₹${order.total_amount}\nPayment status: ${order.payment_status}\n\n(Please describe the issue below)\n`
  )}`;

  // The cafe's own name, from the order. Title-casing the URL slug is a guess that reads
  // fine on screen and wrong on a receipt: "raydee" is not what the cafe calls itself. The
  // slug stays the fallback for an order placed before the name was synced.
  const cafeName = order.cafe_name
    || (slug ? slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'the café');
  const mapCafe = cafeGeo ?? { name: cafeName };
  const cafeDistance = distanceLabel(mapCafe, myCoords);
  // A delivery order has no pickup slot, and formatting null through Date() printed
  // "Invalid Date" in the header. The delivery block is the flag for the whole screen.
  const delivery = order.delivery ?? null;
  // pickup_slot is what the customer asked for; the cafe can promise a different
  // time on accept (prep_ready_at = accept time + their own prep minutes), same as
  // the "Counter promised" time on the ops board and the WhatsApp confirmation.
  // Show the cafe's promise once there is one, not the stale ask.
  const pickupBasis = order.prep_ready_at ?? order.pickup_slot;
  // The order view carries the fulfilment mode but not the table; the cart kept that locally.
  const isDineIn = (order as { order_type?: string }).order_type === 'dine_in';
  const dineInTable = isDineIn ? tableForOrder(order.public_code ?? order.id) : null;
  const idx = stepIndex(order.status);
  const nodeState = (threshold: number): NodeState => idx > threshold ? 'done' : idx === threshold ? 'current' : 'upcoming';
  // A failed delivery still paid and still happened, so it stays on this screen rather than
  // the payment-failed one above - but a cheerful green checkmark saying "Order placed"
  // over "could not complete this delivery" read as the app not noticing its own failure.
  const deliveryFailed = delivery?.status === 'failed';

  // A cafe/staff cancellation (via Omega) is the most definitive terminal state an
  // order can reach - checked before payment_status, which a cancelled order can
  // still carry a stale value for (e.g. a counter order cancelled before payment
  // was ever collected). Without this, stepIndex's 'cancelled' -> 0 mapping made
  // this fall through to the normal tracker showing "Order confirmed" as the
  // *current* active step - a cancelled order silently reading as still in progress.
  // The cafe's bill: the tracker's "View receipt" opens it, and a finished delivery opens on
  // it. The receipt link's review=1 opens it with the rating already up.
  const invoiceCafe = {
    name: cafeName,
    area: [cafeGeo?.outlet_area, cafeGeo?.city].filter(Boolean).join(', ') || null,
    logoUrl: cafeGeo?.logo_url,
    storeHref: cafePath(),
    slug,
    cartHref: cafePath('/cart'),
    address: cafeGeo?.address?.trim() || null,
    mapsHref: cafeGeo ? directionsUrl(cafeGeo) : null,
  };
  const askedForReview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('review') === '1';
  if (order.status === 'completed' && delivery) {
    return <InvoicePage order={order} token={token || undefined} openFeedback={askedForReview} cafe={invoiceCafe} />;
  }

  if (order.status === 'cancelled') {
    const refunding = order.payment_method === 'online'
      && ['paid', 'refund_initiated', 'refunded'].includes(order.payment_status);
    const orderCode = order.public_code ?? `GB-${order.id}`;
    const placedAt = whenLabel(order.created_at);
    const pickupAt = whenLabel(pickupBasis);
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--gb-surface)', paddingBottom: 32 }}>
        <div style={{ background: 'linear-gradient(158deg,#9E2A2B 0%,#C13B3C 100%)', paddingTop: 'calc(32px + env(safe-area-inset-top))', paddingLeft: 20, paddingRight: 20, paddingBottom: 26, color: '#fff', textAlign: 'center', position: 'relative' }}>
          <BackToOrdersButton />
          <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <MS name="cancel" size={26} color="#fff" />
          </div>
          <div className="gb-serif" style={{ fontSize: 21, fontWeight: 500, marginTop: 12 }}>Order cancelled</div>
          <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,.82)', fontWeight: 500, marginTop: 3 }}>
            {cafeName} couldn&apos;t accept this order.
            {refunding && ' Your payment is being refunded and should reach you within 5-7 business days.'}
          </div>
        </div>
        {/* The cancelled screen used to be just the red header and three buttons, so a
            customer (or support) had no order ID, date or items to refer to. */}
        <div style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--gb-muted-2)', marginBottom: 10 }}>Order details</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <OrderFactRow label="Order ID" value={orderCode} />
            <OrderFactRow label="Cafe" value={cafeName} />
            {placedAt && <OrderFactRow label="Placed" value={placedAt} />}
            {pickupAt && <OrderFactRow label="Pickup time" value={pickupAt} />}
          </div>
          {order.items.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed var(--gb-line-2)' }}>
              {order.items.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 7 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--gb-text)' }}>{item.quantity}× {item.menu_item_name}</div>
                    {item.addons && item.addons.length > 0 && (
                      <div style={{ fontSize: 12, color: 'var(--gb-muted-2)', marginTop: 1 }}>+ {item.addons.map((a) => a.name).join(', ')}</div>
                    )}
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--gb-text)', flex: 'none' }}>{inr(item.unit_price * item.quantity + (item.addons_total ?? 0))}</div>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 12, borderTop: '1px solid var(--gb-line-2)' }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>Order total</div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>{inr(order.total_amount)}</div>
          </div>
        </div>
        <button
          onClick={() => router.replace(menuPath())}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% - 32px)', margin: '16px 16px 0', border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14.5, fontWeight: 800, padding: 13, borderRadius: 13, cursor: 'pointer', boxShadow: '0 10px 20px -10px rgba(177,90,50,.6)' }}
        >
          Order again<MS name="arrow_forward" size={17} />
        </button>
        <a
          href={supportEmailUrl}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% - 32px)', margin: '10px 16px 0', border: '1.5px solid #EEE4D6', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 12, borderRadius: 13, textDecoration: 'none' }}
        >
          <MS name="mail" size={17} />Contact us
        </a>
        <button
          onClick={goHome}
          style={{ width: 'calc(100% - 32px)', margin: '10px 16px 0', border: '1px solid #E7DCCC', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 12, borderRadius: 13, textAlign: 'center', cursor: 'pointer' }}
        >
          {tableHome.active ? 'Back to your table' : 'Back to home'}
        </button>
      </div>
    );
  }

  // Cashfree's returnUrl points straight at this page for EVERY checkout outcome -
  // paid, failed, or the customer backing out - so arrival here is not proof of
  // payment. Counter orders have no online payment step and start confirmed, so
  // only online orders need this gate; pending/failed here is the real order state
  // (see OrderService.create + PaymentReconciliationService), not a client guess.
  //
  // Two different facts reach this screen. payment_status === 'failed' is the order
  // itself being over, which Cashfree only reports once its ~30 minute order TTL
  // expires. lastAttempt is the verdict on the attempt the customer just made, which
  // is final within seconds - and until we showed it, a declined customer (sometimes
  // already debited) watched a "verifying your payment" spinner for that entire half
  // hour with no idea anything had gone wrong. The order deliberately stays pending
  // and retriable underneath; this only stops the screen from lying about it.
  const attemptOver = order.payment_status === 'pending' && lastAttempt !== null;
  // USER_DROPPED/CANCELLED means they closed the checkout, not that a payment broke.
  // No money moved, so promising them a refund would be its own small lie.
  const abandoned = lastAttempt?.status === 'USER_DROPPED' || lastAttempt?.status === 'CANCELLED';
  if (order.payment_method === 'online' && (order.payment_status === 'failed' || attemptOver)) {
    return (
      <div style={{ minHeight: '100dvh', background: 'var(--gb-surface)', paddingBottom: 32 }}>
        <div style={{ background: 'linear-gradient(158deg,#9E2A2B 0%,#C13B3C 100%)', paddingTop: 'calc(32px + env(safe-area-inset-top))', paddingLeft: 20, paddingRight: 20, paddingBottom: 26, color: '#fff', textAlign: 'center', position: 'relative' }}>
          <BackToOrdersButton />
          <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <MS name="close" size={26} color="#fff" />
          </div>
          <div className="gb-serif" style={{ fontSize: 21, fontWeight: 500, marginTop: 12 }}>
            {abandoned ? 'Payment not completed' : 'Payment failed'}
          </div>
          <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,.82)', fontWeight: 500, marginTop: 3 }}>
            {abandoned
              ? "You closed the payment before it went through, so nothing was charged. Your cart is still saved."
              : "Your order wasn't placed. If any amount was debited, it's auto-refunded within 5-7 business days."}
          </div>
        </div>
        <PayHereOnlyNote style={{ margin: '14px 16px 0' }} />
        <button
          onClick={retryPayment}
          disabled={retrying}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% - 32px)', margin: '12px 16px 0', border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14.5, fontWeight: 800, padding: 13, borderRadius: 13, cursor: retrying ? 'default' : 'pointer', opacity: retrying ? 0.7 : 1, boxShadow: '0 10px 20px -10px rgba(177,90,50,.6)' }}
        >
          {retrying ? 'Starting payment…' : <>Retry payment<MS name="arrow_forward" size={17} /></>}
        </button>
        {retryError && (
          <div style={{ margin: '10px 16px 0', color: 'var(--gb-danger)', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>{retryError}</div>
        )}
        <a
          href={supportEmailUrl}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% - 32px)', margin: '10px 16px 0', border: '1.5px solid #EEE4D6', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 12, borderRadius: 13, textDecoration: 'none' }}
        >
          <MS name="mail" size={17} />Contact us
        </a>
        <button
          onClick={goHome}
          style={{ width: 'calc(100% - 32px)', margin: '10px 16px 0', border: '1px solid #E7DCCC', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 12, borderRadius: 13, textAlign: 'center', cursor: 'pointer' }}
        >
          {tableHome.active ? 'Back to your table' : 'Back to home'}
        </button>
      </div>
    );
  }

  if (order.payment_method === 'online' && order.payment_status === 'pending') {
    return (
      <div style={{ minHeight: '100dvh', background: '#fff', paddingBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 'calc(14px + env(safe-area-inset-top)) 16px 12px', borderBottom: '1px solid var(--gb-line)' }}>
          <button
            onClick={() => setShowCancelConfirm(true)}
            aria-label="Cancel and go back"
            style={{ width: 32, height: 32, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--gb-ink)' }}
          >
            <MS name="expand_more" size={24} />
          </button>
          <span style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--gb-ink)' }}>Processing payment</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', padding: '0 32px', textAlign: 'center' }}>
          <p style={{ fontSize: 15, color: 'var(--gb-muted)', fontWeight: 500, lineHeight: 1.5 }}>
            {pendingTooLong
              ? "This is taking longer than usual. If money was deducted, it's auto-refunded automatically - no action needed. You can check again or contact us."
              : "Please wait while your payment is being verified. You'll be redirected automatically."}
          </p>
          <span className="gb-pulse-ring" style={{ display: 'inline-block', width: 34, height: 34, marginTop: 18, borderRadius: '50%', border: '3px solid var(--gb-line-3)', borderTopColor: 'var(--gb-primary)' }} />
          {pendingTooLong && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', marginTop: 22 }}>
              <PayHereOnlyNote />
              <button
                onClick={checkNow}
                disabled={manualChecking}
                style={{ border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14, fontWeight: 800, padding: 12, borderRadius: 13, cursor: manualChecking ? 'default' : 'pointer', opacity: manualChecking ? 0.7 : 1 }}
              >
                {manualChecking ? 'Checking…' : 'Check now'}
              </button>
              <a
                href={supportEmailUrl}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: '1.5px solid #EEE4D6', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 11, borderRadius: 13, textDecoration: 'none' }}
              >
                <MS name="mail" size={17} />Contact us
              </a>
            </div>
          )}
        </div>

        {showCancelConfirm && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <div style={{ background: '#fff', borderRadius: 16, padding: 22, width: '100%', maxWidth: 340 }}>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--gb-text)' }}>Confirmation</div>
              <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 8, lineHeight: 1.5 }}>
                Are you sure you want to cancel the transaction?
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  style={{ flex: 1, border: '1.5px solid #EEE4D6', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 11, borderRadius: 11, cursor: 'pointer' }}
                >
                  No
                </button>
                <button
                  onClick={() => router.replace(cafePath(`/cart?cancelled=1`))}
                  style={{ flex: 1, border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 14, fontWeight: 700, padding: 11, borderRadius: 11, cursor: 'pointer' }}
                >
                  Yes
                </button>
              </div>
            </div>
          </div>
        )}
        <style>{`
          @keyframes gb-spin { to { transform: rotate(360deg); } }
          .gb-pulse-ring { animation: gb-spin .8s linear infinite; }
        `}</style>
      </div>
    );
  }

  if (!delivery) {
    return (
      <PickupTracker
        order={order}
        cafeName={cafeName}
        cafeLogo={cafeGeo?.logo_url}
        cafeSub={(brandOutlets.enabled && (cafeGeo?.address?.trim() || cafeGeo?.outlet_area)) || cafeDistance || cafeGeo?.outlet_area || null}
        invoiceCafe={invoiceCafe}
        token={token || undefined}
        openReviewOnLoad={askedForReview}
        directionsHref={directionsUrl(mapCafe)}
        readyAt={pickupBasis}
        isDineIn={isDineIn}
        table={dineInTable}
      />
    );
  }

  return (
    <div className="gb-track gb-wide-lg" style={{ minHeight: '100dvh', background: 'var(--gb-surface)', paddingBottom: 40 }}>
      {/* Where the order stands on the left, what is in it on the right, once
          there is room for both. One column on a phone. */}
      <div className="gb-track-cols">
      <div className="gb-track-status">
      {/* success header - or, for a delivery that didn't make it, the same failure
          treatment the payment-failed screen above uses, not a checkmark */}
      <div style={{ background: deliveryFailed ? 'linear-gradient(158deg,#9E2A2B 0%,#C13B3C 100%)' : 'linear-gradient(158deg,#2A5238 0%,#38743F 100%)', paddingTop: 'calc(40px + env(safe-area-inset-top))', paddingLeft: 22, paddingRight: 22, paddingBottom: 30, color: '#fff', textAlign: 'center', position: 'relative' }}>
        <BackToOrdersButton />
        <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
          <MS name={deliveryFailed ? 'error' : 'check_circle'} size={36} fill color="#fff" />
        </div>
        <div className="gb-serif" style={{ fontSize: 26, fontWeight: 500, marginTop: 14 }}>{deliveryFailed ? 'Delivery unsuccessful' : 'Order placed'}</div>
        <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,.82)', fontWeight: 500, marginTop: 4 }}>
          {delivery.status === 'failed'
            ? `${cafeName} could not complete this delivery`
            : delivery.status === 'delivered'
              ? `${cafeName} delivered your order`
              : `${cafeName} is delivering to you`}
        </div>
      </div>

      {/* where it is going */}
        <div style={{ margin: '-16px 16px 0', position: 'relative', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 20, padding: 18, boxShadow: 'var(--gb-shadow-pop)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--gb-muted-2)' }}>Delivering to</div>
          <div style={{ display: 'flex', gap: 9, marginTop: 8 }}>
            <MS name="location_on" size={19} color="var(--gb-primary)" />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>
                {[delivery.line1, delivery.line2].filter(Boolean).join(', ')}
              </div>
              {delivery.landmark && (
                <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 2 }}>{delivery.landmark}</div>
              )}
            </div>
          </div>
          {delivery.rider_name && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--gb-line-2)', display: 'flex', alignItems: 'center', gap: 9 }}>
              <MS name="sports_motorsports" size={19} color="var(--gb-primary)" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--gb-text)' }}>{riderStatusLine(delivery.status, delivery.rider_name)}</div>
                <div style={{ fontSize: 12, color: 'var(--gb-muted)', fontWeight: 600 }}>From {cafeName}</div>
              </div>
              {delivery.rider_phone && (
                <a href={`tel:${delivery.rider_phone}`} style={{ background: '#F4EBDF', color: 'var(--gb-primary)', width: 38, height: 38, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MS name="call" size={19} />
                </a>
              )}
            </div>
          )}
        </div>

      {/* timeline */}
      <div style={{ margin: '20px 20px 0' }}>
        <TimelineNode state={nodeState(0)} icon="check" title="Order confirmed" sub={`${cafeName} got your order`} />
        <TimelineNode state={nodeState(1)} icon="restaurant" title="Preparing your order" sub="Barista is on it" />
          <>
            {/* The leg has five states, not two: pending_assignment, assigned, picked_up,
                delivered, failed. Reading only the last two left an assigned rider
                showing as nothing happening, and a failed delivery showing as one still
                on its way, forever. */}
            <TimelineNode
              state={
                delivery.status === 'delivered' ? 'done'
                  : delivery.status === 'picked_up' || delivery.status === 'failed' ? 'current'
                  : delivery.status === 'assigned' ? 'current'
                  : 'upcoming'
              }
              icon="delivery_dining"
              title={delivery.status === 'assigned' ? 'Rider on the way to the cafe' : 'On the way'}
              sub={
                delivery.status === 'assigned'
                  ? delivery.rider_name ? `${delivery.rider_name} is collecting it` : 'A rider is heading to the cafe'
                  : delivery.rider_name ? `${delivery.rider_name} has your order` : 'A rider will pick it up from the cafe'
              }
            />
            {delivery.status === 'failed' ? (
              <TimelineNode
                state="current"
                icon="error"
                title="Delivery could not be completed"
                sub="The cafe will be in touch. Nothing more is charged."
                last
              />
            ) : (
              <TimelineNode
                state={delivery.status === 'delivered' ? 'done' : 'upcoming'}
                icon="home"
                title="Delivered"
                sub="Straight to your door"
                last
              />
            )}
          </>
      </div>

      </div>

      <div className="gb-track-detail">
      {/* café row */}
      <div style={{ margin: '4px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: 15, display: 'flex', alignItems: 'center', gap: 13 }}>
        <div style={{ width: 46, height: 46, borderRadius: 12, overflow: 'hidden', flex: 'none' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&h=560&fit=crop&auto=format&q=72" alt={cafeName} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--gb-text)' }}>{cafeName}</div>
          <div style={{ fontSize: 12, color: 'var(--gb-muted-2)', fontWeight: 600 }}>
            {cafeRowDeliverySub(delivery.status, delivery.distance_km)}
          </div>
        </div>
      </div>

      {/* order summary */}
      <div style={{ margin: '4px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: 15 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--gb-muted-2)', marginBottom: 10 }}>Order summary</div>
        {order.items.map((item) => (
          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gb-text)' }}>{item.quantity}× {item.menu_item_name}</div>
              {item.addons && item.addons.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--gb-muted-2)', marginTop: 1 }}>+ {item.addons.map((a) => a.name).join(', ')}</div>
              )}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gb-text)', flex: 'none' }}>{inr(item.unit_price * item.quantity + (item.addons_total ?? 0))}</div>
          </div>
        ))}
        {delivery && delivery.charge != null && (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gb-muted)' }}>Delivery</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gb-muted)' }}>{inr(delivery.charge)}</div>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--gb-line-2)' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>Total paid</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gb-text)' }}>{inr(order.total_amount)}</div>
        </div>
      </div>

      {/* receipt */}
      <button
        onClick={() => downloadReceipt(order, cafeName)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% - 32px)', margin: '12px 16px 0', border: '1px solid #E7DCCC', background: '#fff', color: 'var(--gb-ink)', fontSize: 14.5, fontWeight: 700, padding: 13, borderRadius: 14, cursor: 'pointer' }}
      >
        <MS name="receipt_long" size={18} />Download receipt
      </button>

      {/* back to home */}
      <button onClick={goHome} style={{ width: 'calc(100% - 32px)', margin: '12px 16px 0', border: '1px solid #E7DCCC', background: '#fff', color: 'var(--gb-ink)', fontSize: 15, fontWeight: 700, padding: 15, borderRadius: 14, textAlign: 'center', cursor: 'pointer' }}>
        {tableHome.active ? 'Back to your table' : 'Back to home'}
      </button>
      </div>
      </div>
    </div>
  );
}
