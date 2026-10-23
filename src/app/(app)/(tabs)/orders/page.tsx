'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MS, NavSpacer } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { isRealOrder, isAwaitingPayment } from '@/components/gb/orders';
import type { RealCafe } from '@/components/gb/cards';
import { useCart } from '@/store/cart';
import { apiJsonOr } from '@/lib/api';
import { useSkin } from '@/lib/skinContext';

interface OrderItem {
  id: number; menu_item_id: number; menu_item_name: string; quantity: number; unit_price: number;
  addons?: { id: number; name: string; price: number }[];
}
interface Order {
  id: number; public_code: string | null; cafe_id: number; status: string; payment_method: string; payment_status: string;
  total_amount: number; created_at: string; items: OrderItem[];
  /**
   * "grabit" for app orders, "pos" for counter bills merged in from the POS. POS rows
   * carry no Grabit id (id is 0, the POS id rides in pos_order_id), no reorder mapping
   * and no details page - the card hides all three.
   */
  source: string;
  pos_order_id: number | null;
  /**
   * Present only on delivery orders, which are never collected from the counter.
   * The list endpoint sends a thin version of the leg - status and charge, no
   * address or rider - which is all a card needs. See OrderService's list mapping.
   */
  delivery?: { status?: string | null; charge?: number | null } | null;
}

// A failed online order reaches here (see isRealOrder) - and markFailed only ever
// touches payment_status, never order.status (which stays stuck at 'pending'
// forever - see OrderRepository), so it needs its own check here or it would
// misread as still active.
function isActive(o: Order) {
  if (o.payment_method === 'online' && o.payment_status === 'failed') return false;
  return o.status !== 'completed' && o.status !== 'cancelled';
}

function statusLabel(o: Order): { text: string; color: string; bg: string; icon: string } {
  const delivering = !!o.delivery;
  if (o.payment_method === 'online' && o.payment_status === 'failed')
    return { text: 'Payment failed', color: 'var(--gb-danger)', bg: '#FDECEA', icon: 'error' };
  // Started, not paid for. The card links to the order screen, which is where the
  // customer finds out whether their payment was declined or simply never finished.
  if (o.payment_method === 'online' && o.payment_status === 'pending')
    return { text: 'Payment not completed', color: '#9A6400', bg: '#FDF3E0', icon: 'error' };
  switch (o.status) {
    case 'pending': return { text: 'Awaiting confirmation', color: 'var(--gb-muted-2)', bg: 'var(--gb-surface)', icon: 'schedule' };
    case 'new_order': case 'confirmed': return { text: 'Confirmed', color: 'var(--gb-green)', bg: '#E9F5EC', icon: 'check_circle' };
    case 'prepping': return { text: 'Preparing', color: 'var(--gb-green)', bg: '#E9F5EC', icon: 'restaurant' };
    // A delivery order is never collected, so "ready for pickup" and "picked up"
    // describe the wrong journey: the same status means the rider has it.
    case 'ready': return delivering
      ? { text: 'On the way', color: 'var(--gb-green)', bg: '#E9F5EC', icon: 'delivery_dining' }
      : { text: 'Ready for pickup', color: 'var(--gb-green)', bg: '#E9F5EC', icon: 'check_circle' };
    case 'completed': return delivering
      ? { text: 'Delivered', color: 'var(--gb-muted-2)', bg: 'var(--gb-surface)', icon: 'check_circle' }
      : { text: 'Picked up', color: 'var(--gb-muted-2)', bg: 'var(--gb-surface)', icon: 'check_circle' };
    case 'cancelled': return { text: 'Cancelled', color: 'var(--gb-danger)', bg: '#FDECEA', icon: 'cancel' };
    default: return { text: o.status, color: 'var(--gb-muted-2)', bg: 'var(--gb-surface)', icon: 'schedule' };
  }
}

function fmtWhen(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    + ', ' + new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// Counter (POS) orders have no details page on the backend - this reads straight
// off the row's already-loaded `o`, the same data the card itself renders from.
// Styled to match the Grabbit order-tracking screen (order/[id]/page.tsx): same
// gradient header + checkmark + summary card language, so a counter order's
// history doesn't look like a second, lesser app. It's a full-screen overlay
// rather than a real page since there's no backend route behind a POS order.
function PosOrderDetailSheet({ o, cafeName, onClose }: { o: Order; cafeName: string; onClose: () => void }) {
  const s = statusLabel(o);
  const cancelled = o.status === 'cancelled';
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'var(--gb-surface)', overflowY: 'auto' }}>
      <div style={{ background: cancelled ? 'linear-gradient(158deg,#9E2A2B 0%,#C13B3C 100%)' : 'linear-gradient(158deg,#2A5238 0%,#38743F 100%)', paddingTop: 'calc(40px + env(safe-area-inset-top))', paddingLeft: 22, paddingRight: 22, paddingBottom: 30, color: '#fff', textAlign: 'center', position: 'relative' }}>
        <button
          onClick={onClose}
          aria-label="Close"
          style={{ position: 'absolute', top: 'env(safe-area-inset-top)', left: 8, width: 38, height: 38, border: 'none', background: 'rgba(255,255,255,.16)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <MS name="arrow_back" size={20} color="#fff" />
        </button>
        <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
          <MS name={s.icon} size={36} fill color="#fff" />
        </div>
        <div className="gb-serif" style={{ fontSize: 26, fontWeight: 500, marginTop: 14 }}>{s.text}</div>
        <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,.82)', fontWeight: 500, marginTop: 4 }}>
          {cafeName} · {fmtWhen(o.created_at)}
        </div>
      </div>

      <div style={{ margin: '-16px 16px 0', position: 'relative', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 20, padding: 18, boxShadow: 'var(--gb-shadow-pop)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--gb-muted-2)' }}>Placed at the counter</div>
        <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 4 }}>No online payment - collected in person</div>
      </div>

      <div style={{ margin: '16px 16px 0', background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 20, padding: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--gb-muted-2)', marginBottom: 10 }}>Order summary</div>
        {o.items.map((i) => (
          <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13.5, color: 'var(--gb-text)', padding: '6px 0' }}>
            <span>{i.menu_item_name}{i.quantity > 1 ? ` ×${i.quantity}` : ''}</span>
            <span style={{ fontWeight: 700, flex: 'none' }}>{inr(i.unit_price * i.quantity)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--gb-line-2)', fontSize: 14.5, fontWeight: 800, color: 'var(--gb-text)' }}>
          <span>Total paid</span>
          <span>{inr(o.total_amount)}</span>
        </div>
      </div>

      <button
        onClick={onClose}
        style={{ width: 'calc(100% - 32px)', margin: '16px 16px calc(24px + env(safe-area-inset-bottom))', border: '1px solid #E7DCCC', background: '#fff', color: 'var(--gb-ink)', fontSize: 14, fontWeight: 700, padding: 12, borderRadius: 13, textAlign: 'center', cursor: 'pointer' }}
      >
        Back to your orders
      </button>
    </div>
  );
}

function OrderRow({ o, cafeName, cafeSlug, cafeLogo }: { o: Order; cafeName: string; cafeSlug?: string; cafeLogo?: string | null }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [posDetailOpen, setPosDetailOpen] = useState(false);
  const s = statusLabel(o);
  const initial = cafeName.trim().charAt(0).toUpperCase() || '?';
  // Counter bills have no reorder mapping (menu ids don't cross the counter gap).
  const canReorder = o.source !== 'pos' && cafeSlug && o.items.length > 0;
  // App orders link by their public code - the numeric id never shows in a URL.
  // POS (counter) orders have no such page on the backend, but the list endpoint
  // already sends everything a details view needs (items, date, total) - opening
  // it is a local sheet over data already in hand, not a new page or fetch.
  const cardHref = o.source !== 'pos' && cafeSlug ? `/${cafeSlug}/order/${o.public_code ?? o.id}` : null;

  // Nested inside the card's Link, so this has to be a button: the card opens the
  // order, this opens the cafe's menu, which is what the label always claimed.
  function viewMenu(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (cafeSlug) router.push(`/${cafeSlug}`);
  }

  function reorder(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (!cafeSlug) return;
    o.items.forEach(i => addItem({
      menu_item_id: i.menu_item_id, name: i.menu_item_name, price: i.unit_price,
      quantity: i.quantity, image_url: null, addons: i.addons,
    }, cafeSlug));
    router.push(`/${cafeSlug}/cart`);
  }

  async function share(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    setMenuOpen(false);
    if (!cafeSlug) return;
    const url = `${window.location.origin}/${cafeSlug}`;
    if (navigator.share) {
      navigator.share({ title: cafeName, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url).catch(() => {});
    }
  }

  const cardBody = (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          {cafeLogo ? (
            <div style={{ width: 44, height: 44, borderRadius: '50%', flex: 'none', background: '#fff', border: '1px solid var(--gb-line-2)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cafeLogo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          ) : (
            <div style={{ width: 44, height: 44, borderRadius: 'var(--gb-r-sm)', flex: 'none', background: 'linear-gradient(135deg, var(--gb-primary) 0%, #7A2E17 100%)', display: 'grid', placeItems: 'center' }}>
              <span className="gb-serif" style={{ fontSize: 19, fontWeight: 600, color: 'rgba(255,255,255,.9)' }}>{initial}</span>
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* The kebab is positioned absolutely at the top right of the card, so this
                row keeps its 28px (plus the 12px inset) clear of anything. */}
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gb-text)', paddingRight: cardHref ? 30 : 0 }}>{cafeName}</div>
            <div style={{ fontSize: 12, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {o.items.map((i) => i.quantity > 1 ? `${i.menu_item_name} ×${i.quantity}` : i.menu_item_name).join(', ')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 11, paddingTop: 11, borderTop: '1px dashed var(--gb-line-2)' }}>
          <div style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', fontWeight: 600 }}>{fmtWhen(o.created_at)}</div>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--gb-text)' }}>{inr(o.total_amount)}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700, color: s.color, background: s.bg, padding: '4px 9px', borderRadius: 999 }}>
              <MS name={s.icon} size={13} fill />{s.text}
            </span>
            {/* Where the order was placed: the app, or the cafe counter. POS rows
                look identical otherwise, and staff ask "was this an app order". */}
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--gb-muted-2)' }}>
              {o.source === 'pos' ? '· Counter' : '· Grabbit'}
            </span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {cafeSlug && (
              <button onClick={viewMenu} style={{ display: 'inline-flex', alignItems: 'center', gap: 2, border: 'none', background: 'transparent', color: 'var(--gb-primary)', fontSize: 12, fontWeight: 700, padding: '6px 2px', cursor: 'pointer' }}>
                View menu<MS name="chevron_right" size={14} />
              </button>
            )}
            {canReorder && (
              <button onClick={reorder} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: '1px solid var(--gb-line-3)', background: '#fff', color: 'var(--gb-primary)', fontSize: 12, fontWeight: 700, padding: '6px 12px', borderRadius: 999, cursor: 'pointer' }}>
                <MS name="replay" size={14} />Reorder
              </button>
            )}
          </div>
        </div>
      </>
    );

  return (
    <div style={{ background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', marginBottom: 12, overflow: 'hidden', boxShadow: 'var(--gb-elev-2)', position: 'relative' }}>
      {cardHref ? (
        <Link href={cardHref} style={{ display: 'block', padding: '14px 14px 12px' }}>
          {cardBody}
        </Link>
      ) : (
        // A div, not a button: cardBody already contains its own "View menu" button,
        // and a button can't nest inside a button.
        <div
          role="button"
          tabIndex={0}
          onClick={() => setPosDetailOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setPosDetailOpen(true); }}
          style={{ display: 'block', padding: '14px 14px 12px', cursor: 'pointer' }}
        >
          {cardBody}
        </div>
      )}
      {posDetailOpen && (
        <PosOrderDetailSheet o={o} cafeName={cafeName} onClose={() => setPosDetailOpen(false)} />
      )}

      {cardHref && (
        <>
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen((v) => !v); }}
            aria-label="More options"
            style={{ position: 'absolute', top: 12, right: 12, width: 28, height: 28, border: 'none', background: 'transparent', color: 'var(--gb-muted-2)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <MS name="more_vert" size={19} />
          </button>
          {menuOpen && (
            <>
              <div onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
              <div style={{ position: 'absolute', top: 40, right: 12, zIndex: 41, background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-sm)', boxShadow: 'var(--gb-elev-3)', overflow: 'hidden', minWidth: 168 }}>
                <button onClick={share} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '11px 14px', border: 'none', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--gb-text)', cursor: 'pointer', textAlign: 'left' }}>
                  <MS name="share" size={17} />Share restaurant
                </button>
                <Link href={`/${cafeSlug}/order/${o.public_code ?? o.id}`} onClick={() => setMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '11px 14px', fontSize: 13, fontWeight: 600, color: 'var(--gb-text)', borderTop: '1px solid var(--gb-line)' }}>
                  <MS name="receipt_long" size={17} />Order details
                </Link>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const skin = useSkin();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [cafes, setCafes] = useState<RealCafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    // An empty list and a failed request are not the same thing. Swallowing the
    // error here rendered "No active orders right now" at a customer whose orders
    // exist perfectly well and whose request just hit a restarting API - the most
    // alarming possible way to say "we couldn't reach the server".
    Promise.all([
      fetch('/api/proxy/grabit/orders/mine').then((r) => { if (!r.ok) throw new Error('orders'); return r.json(); }),
      apiJsonOr<RealCafe[]>('/api/grabit/cafes', []),
    ])
      .then(([o, c]) => { setOrders(o); setCafes(c); setLoadFailed(false); })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const cafeById = new Map(cafes.map((c) => [c.id, c]));
  // A cafe's own address shows only that cafe's orders.
  const skinCafeId = skin ? cafes.find((c) => c.slug === skin)?.id : undefined;
  const realOrders = orders.filter((o) => isRealOrder(o) && (!skin || o.cafe_id === skinCafeId));
  // Unpaid checkouts are not history, but they are the customer's only route back
  // to the order screen that explains a declined payment - so they lead Active,
  // newest first, rather than being filtered out of the app entirely.
  const awaitingPayment = orders.filter((o) => isAwaitingPayment(o) && (!skin || o.cafe_id === skinCafeId));
  const active = [...awaitingPayment, ...realOrders.filter(isActive)];
  const past = realOrders.filter((o) => !isActive(o));
  const q = query.trim().toLowerCase();
  const matchesQuery = (o: Order) => {
    if (!q) return true;
    const cafeName = cafeById.get(o.cafe_id)?.name?.toLowerCase() ?? '';
    if (cafeName.includes(q)) return true;
    return o.items.some((i) => i.menu_item_name.toLowerCase().includes(q));
  };
  const shown = (tab === 'active' ? active : past).filter(matchesQuery);

  const pill = (isOn: boolean) => ({
    border: `1px solid ${isOn ? 'var(--gb-ink)' : 'var(--gb-line-3)'}`,
    background: isOn ? 'var(--gb-ink)' : '#fff', color: isOn ? '#fff' : '#5A4E42',
    fontSize: 13, fontWeight: 700, padding: '8px 18px', borderRadius: 999, cursor: 'pointer',
  });

  return (
    <div className="gb-shell gb-shell-wide">
      <div style={{ paddingTop: 'calc(30px + env(safe-area-inset-top))', paddingLeft: 20, paddingRight: 20, paddingBottom: 6 }}>
        <div className="gb-serif" style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-.01em' }}>Your orders</div>
      </div>

      <div style={{ padding: '10px 20px 0' }}>
        <div className="gb-search-cap" style={{ position: 'relative' }}>
          <MS name="search" size={19} color="var(--gb-muted-2)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by restaurant or dish"
            style={{ width: '100%', border: '1px solid var(--gb-line-2)', background: 'var(--gb-card)', borderRadius: 'var(--gb-r-sm)', padding: '12px 14px 12px 42px', fontSize: 14, color: 'var(--gb-text)', outline: 'none' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, padding: '12px 20px 4px' }}>
        <button style={pill(tab === 'active')} onClick={() => setTab('active')}>Active ({active.length})</button>
        <button style={pill(tab === 'past')} onClick={() => setTab('past')}>Past ({past.length})</button>
      </div>

      <div style={{ padding: '18px 16px 0' }}>
        {loading ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 13.5, fontWeight: 600 }}>Loading…</div>
        ) : loadFailed ? (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <div style={{ color: 'var(--gb-muted)', fontSize: 13.5, fontWeight: 600 }}>
              Couldn&apos;t load your orders. They&apos;re safe - this is a connection problem.
            </div>
            <button
              onClick={() => location.reload()}
              style={{ marginTop: 14, border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 13.5, fontWeight: 800, padding: '10px 22px', borderRadius: 999, cursor: 'pointer' }}
            >
              Try again
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 13.5, fontWeight: 600 }}>
            {q ? 'No orders match your search.' : tab === 'active' ? 'No active orders right now.' : 'No past orders yet.'}
          </div>
        ) : (
          /* One order per row on a phone, a grid of them on a laptop. */
          <div className="gb-card-grid">
            {shown.map((o) => (
              <OrderRow key={o.source === 'pos' ? `pos-${o.pos_order_id}` : `gb-${o.id}`} o={o} cafeName={cafeById.get(o.cafe_id)?.name ?? 'Grabbit'} cafeSlug={cafeById.get(o.cafe_id)?.slug} cafeLogo={cafeById.get(o.cafe_id)?.logo_url} />
            ))}
          </div>
        )}
      </div>
      <NavSpacer />
    </div>
  );
}
