'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MS, TopBar, Eyebrow } from '@/components/gb/kit';
import type { RealCafe } from '@/components/gb/cards';
import { apiJsonOr } from '@/lib/api';

/**
 * Built from the customer's own orders.
 *
 * This screen used to render four hardcoded rows, and two of them promised things that
 * do not exist: "20% off your next cold coffee, valid at The Raydee Cafe till Sunday"
 * and a "Grabbit Gold" membership. The bell sits on every customer's profile, so anyone
 * who tapped it could walk into Raydee and ask for a discount nobody had agreed to.
 *
 * There is no notifications table and no push infrastructure behind this, so rather than
 * invent one, each row is derived from an order the customer actually placed. That makes
 * it an honest activity feed. If real push lands later, this is the surface it replaces.
 */

interface OrderItem { menu_item_name: string; quantity: number }
interface Order {
  id: number; public_code: string | null; cafe_id: number; status: string; payment_method: string; payment_status: string;
  total_amount: number; created_at: string; updated_at?: string; items: OrderItem[];
  delivery?: { status?: string | null } | null;
}

interface Notif {
  key: string; icon: string; iconColor: string; iconBg: string;
  title: string; body: string; at: Date; href?: string;
}

const DANGER = { iconColor: 'var(--gb-danger)', iconBg: '#FDECEA' };
const GREEN = { iconColor: 'var(--gb-green)', iconBg: '#DFEAD9' };
const WARN = { iconColor: '#9A6400', iconBg: '#FDF3E0' };
const BRAND = { iconColor: 'var(--gb-primary)', iconBg: '#F3D9C8' };
const MUTED = { iconColor: 'var(--gb-muted-2)', iconBg: 'var(--gb-surface)' };

/** The one thing worth telling the customer about this order, as it stands right now. */
function notifFor(o: Order, cafeName: string, cafeSlug?: string): Notif | null {
  const at = new Date(o.updated_at ?? o.created_at);
  const href = cafeSlug ? `/${cafeSlug}/order/${o.public_code ?? o.id}` : undefined;
  const base = { key: `o${o.id}`, at, href };
  const dish = o.items[0]?.menu_item_name;
  const summary = dish
    ? `${dish}${o.items.length > 1 ? ` and ${o.items.length - 1} more` : ''} · ${cafeName}`
    : cafeName;

  if (o.payment_method === 'online' && o.payment_status === 'failed') {
    return { ...base, ...DANGER, icon: 'error', title: 'Payment failed',
      body: `${summary}. Your order wasn't placed. Tap to try paying again.` };
  }
  if (o.payment_method === 'online' && o.payment_status === 'pending') {
    return { ...base, ...WARN, icon: 'error', title: 'Payment not completed',
      body: `${summary}. Tap to finish paying.` };
  }
  if (o.status === 'cancelled') {
    return { ...base, ...DANGER, icon: 'cancel', title: 'Order cancelled',
      body: `${summary}.` };
  }
  const delivering = !!o.delivery;
  switch (o.status) {
    case 'completed':
      return { ...base, ...GREEN, icon: 'check_circle',
        title: delivering ? 'Order delivered' : 'Order picked up', body: `${summary}. Enjoy!` };
    case 'ready':
      return { ...base, ...GREEN, icon: delivering ? 'delivery_dining' : 'check_circle',
        title: delivering ? 'On the way' : 'Ready for pickup', body: `${summary}.` };
    case 'prepping':
      return { ...base, ...BRAND, icon: 'restaurant', title: 'Being prepared', body: `${summary}.` };
    case 'confirmed':
    case 'new_order':
      return { ...base, ...BRAND, icon: 'check_circle', title: 'Order confirmed', body: `${summary}.` };
    default:
      return { ...base, ...MUTED, icon: 'schedule', title: 'Awaiting confirmation', body: `${summary}.` };
  }
}

function relative(at: Date): string {
  const mins = Math.round((Date.now() - at.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  return at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function Row({ n }: { n: Notif }) {
  const inner = (
    <div style={{ display: 'flex', gap: 13, padding: '13px 18px' }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: n.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <MS name={n.icon} size={22} fill color={n.iconColor} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gb-text)' }}>{n.title}</div>
        <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 2, lineHeight: 1.4 }}>{n.body}</div>
        <div style={{ fontSize: 11, color: 'var(--gb-faint-2)', fontWeight: 700, marginTop: 5 }}>{relative(n.at)}</div>
      </div>
    </div>
  );
  return n.href ? <Link href={n.href} style={{ display: 'block' }}>{inner}</Link> : inner;
}

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState<Notif[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/proxy/grabit/orders/mine').then(r => { if (!r.ok) throw new Error('orders'); return r.json(); }),
      apiJsonOr<RealCafe[]>('/api/grabit/cafes', []),
    ])
      .then(([orders, cafes]: [Order[], RealCafe[]]) => {
        const byId = new Map(cafes.map(c => [c.id, c]));
        setNotifs(
          orders
            .map(o => notifFor(o, byId.get(o.cafe_id)?.name ?? 'Grabbit', byId.get(o.cafe_id)?.slug))
            .filter((n): n is Notif => n !== null)
            .sort((a, b) => b.at.getTime() - a.at.getTime())
            .slice(0, 30)
        );
      })
      .catch(() => setFailed(true));
  }, []);

  const isToday = (d: Date) => d.toDateString() === new Date().toDateString();
  const today = (notifs ?? []).filter(n => isToday(n.at));
  const earlier = (notifs ?? []).filter(n => !isToday(n.at));

  const message = (text: string) => (
    <div style={{ padding: '28px 24px', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 13.5, fontWeight: 600 }}>{text}</div>
  );

  return (
    <div className="gb-shell gb-shell-read">
      {/* No "Mark all read": there is no read state to mark, and a button that silently
          does nothing is its own small lie. */}
      <TopBar title="Notifications" />
      {failed ? message("Couldn't load your updates. This is a connection problem, nothing is wrong with your orders.")
        : notifs === null ? message('Loading…')
        : notifs.length === 0 ? message("Nothing yet. Updates about your orders will show up here.")
        : (
          <>
            {today.length > 0 && (
              <div>
                <Eyebrow style={{ padding: '16px 20px 6px' }}>Today</Eyebrow>
                {today.map(n => <Row key={n.key} n={n} />)}
              </div>
            )}
            {earlier.length > 0 && (
              <div>
                <Eyebrow style={{ padding: '16px 20px 6px' }}>Earlier</Eyebrow>
                {earlier.map(n => <Row key={n.key} n={n} />)}
              </div>
            )}
          </>
        )}
    </div>
  );
}
