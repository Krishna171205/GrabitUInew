'use client';
import { useEffect, useState } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { GrabbitOrderWithItems } from '@gradient365/gradient-commons';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { CafeLogo, InvoicePage, type InvoiceCafe } from '@/components/gb/InvoicePage';
import TableGames from '@/components/games/TableGames';
import { TableHelp } from '@/components/gb/TableHelp';
import { tableCodeForOrder, useTableHome } from '@/lib/dinein';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';

const INK = '#202020';
const MUTED = '#64748B';
const BLUE = 'var(--gb-primary)';
const CODE_FONT = 'var(--font-archivo), var(--font-ui), system-ui, sans-serif';

/** received -> being made -> ready -> collected. The bar has three parts; collected fills all of them. */
type Stage = 0 | 1 | 2 | 3;
const STAGE_LABELS = ['Received', 'Making', 'Ready'];

function stageOf(status: GrabbitOrderWithItems['status']): Stage {
  if (status === 'completed') return 3;
  if (status === 'ready') return 2;
  if (status === 'confirmed' || status === 'prepping') return 1;
  return 0;
}

/**
 * Whether to offer paying on the phone: only when the cafe's plan includes it. Hidden until
 * the answer is in; shown if it cannot be had, as the server refuses what it must anyway.
 */
function usePayAtTableOffered(slug: string | undefined, owes: boolean): boolean {
  const [offered, setOffered] = useState(false);
  useEffect(() => {
    if (!slug || !owes) return;
    fetch(`/api/proxy/grabit/menu/${encodeURIComponent(slug)}`)
      .then(r => r.json())
      .then(d => setOffered(d?.cafe?.pay_at_table_enabled !== false))
      .catch(() => setOffered(true));
  }, [slug, owes]);
  return owes && offered;
}

/** Whole minutes until `iso`, re-read every 30s so the countdown moves while the page is open. */
function useMinutesUntil(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!iso) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [iso]);
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - now) / 60_000);
}

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

/**
 * The pickup and dine-in tracking screen: the order as a token the customer holds until it
 * is ready. Same physical idea as the bill that replaces it once the order is handed over.
 *
 * Everything on it comes from the order: the stage from its status, the time from what the
 * cafe promised on accept (prep_ready_at) or failing that the slot the customer picked. When
 * the order is ready the screen turns to the cafe's colour, because that is the one moment
 * the customer needs to look up from their phone.
 */
export function PickupTracker({ order, cafeName, cafeLogo, cafeSub, invoiceCafe, token, openReviewOnLoad, directionsHref, readyAt, isDineIn, table }: {
  order: GrabbitOrderWithItems;
  cafeName: string;
  cafeLogo?: string | null;
  /** Distance or outlet address under the cafe name. */
  cafeSub?: string | null;
  /** The cafe as the bill shows it; "View receipt" opens the bill page with it. */
  invoiceCafe: InvoiceCafe;
  token?: string;
  /** The receipt link asked for the rating (review=1): open the bill with it up. */
  openReviewOnLoad?: boolean;
  directionsHref: string;
  /** ISO time the order is promised for, or null when there is none yet. */
  readyAt: string | null;
  isDineIn: boolean;
  table: string | number | null;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [enlarged, setEnlarged] = useState(false);
  const [playing, setPlaying] = useState(false);
  const { slug } = useParams<{ slug: string }>();
  const pathname = usePathname();
  const tableHome = useTableHome(slug);
  // Same render-time localStorage read as the page's tableForOrder: this screen renders after the order loads.
  const tableCode = isDineIn ? tableCodeForOrder(order.public_code ?? order.id) : null;
  const owesAtTable = isDineIn && order.payment_method === 'counter' && order.payment_status !== 'paid' && !!token;
  const payAtTable = usePayAtTableOffered(slug, owesAtTable);
  const [receiptOpen, setReceiptOpen] = useState(!!openReviewOnLoad);
  const stage = stageOf(order.status);
  const ready = stage === 2;
  const collected = stage === 3;
  const minutes = useMinutesUntil(stage >= 2 ? null : readyAt);
  const code = order.public_code ?? `GB-${order.id}`;

  const headline = collected ? 'Enjoy your order'
    : ready ? isDineIn ? 'On its way to your table' : 'Ready, come collect'
    : stage === 1 ? 'Being made' : 'Order received';
  const sub = collected ? isDineIn ? `Served by ${cafeName}` : `Collected from ${cafeName}`
    : ready ? isDineIn ? `${cafeName} is bringing it over` : 'Head to the counter and show this code'
    : stage === 1 ? `${cafeName} is preparing your order` : `Waiting for ${cafeName} to accept`;


  // The games replace this screen but this component stays mounted, so the order page's own
  // polling and live stream keep feeding `order` and the banner below follows it.
  if (playing) {
    return <TableGames onBack={() => setPlaying(false)} banner={ready ? (isDineIn ? 'Your order is on its way to your table' : 'Your order is ready, come collect') : collected ? 'Your order is done. Enjoy!' : null} />;
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#F1F0F5', color: INK, fontSize: 14 }}>
      <div style={{ maxWidth: 500, margin: '0 auto', paddingBottom: 'calc(32px + env(safe-area-inset-bottom))' }}>
        {/* the cafe's colour carries the stage, the token and the cafe, like the bill's band */}
        <div style={{ background: BLUE, borderRadius: '0 0 28px 28px', paddingBottom: 20 }}>
        <section style={{ padding: 'calc(10px + env(safe-area-inset-top)) 20px 24px', color: '#fff' }}>
          <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
            <IconButton label={tableHome.active ? 'Back to your table' : 'Back to your orders'} icon="arrow_back" onClick={() => (tableHome.active ? tableHome.go() : router.push('/orders'))} />
            <IconButton label={tableHome.active ? 'Your table' : 'Home'} icon={tableHome.active ? 'table_restaurant' : 'home'} onClick={() => (tableHome.active ? tableHome.go() : router.replace('/home'))} />
          </nav>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={stage}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              {ready && <ReadyBadge reduceMotion={!!reduceMotion} />}
              <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.1, fontWeight: 700, letterSpacing: '-.02em', color: '#fff' }}>{headline}</h1>
              <p style={{ margin: '6px 0 0', fontSize: 15, color: 'rgba(255,255,255,.82)' }}>{sub}</p>
            </motion.div>
          </AnimatePresence>

          {stage < 2 && readyAt && (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 22 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,.82)' }}>{isDineIn ? 'Served by' : 'Ready by'}</span>
              <span style={{ fontSize: 26, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{timeOf(readyAt)}</span>
              {minutes != null && (
                <span style={{ alignSelf: 'center', fontSize: 12.5, fontWeight: 700, color: BLUE, background: '#fff', borderRadius: 50, padding: '4px 10px' }}>
                  {minutes > 0 ? `in ${minutes} min` : 'any minute now'}
                </span>
              )}
            </div>
          )}

          <Progress stage={stage} ready={ready || collected} reduceMotion={!!reduceMotion} />
        </section>

        {/* the token */}
        <button
          onClick={() => setEnlarged(true)}
          aria-label={`Pickup code ${code}. Tap to enlarge`}
          style={{ display: 'block', width: 'calc(100% - 32px)', margin: '0 16px', padding: 0, border: 'none', background: 'none', cursor: 'pointer', textAlign: 'center', fontFamily: 'inherit', position: 'relative' }}
        >
          <div style={{ background: '#fff', borderRadius: '18px 18px 0 0', padding: '20px 16px 16px', boxShadow: '0 1px 2px rgba(15,23,42,.06), 0 12px 32px -16px rgba(15,23,42,.25)' }}>
            <p style={{ margin: 0, fontSize: 13, color: MUTED }}>{isDineIn ? 'Your order code' : 'Your pickup code'}</p>
            <motion.p
              animate={ready && !reduceMotion ? { scale: [1, 1.06, 1] } : { scale: 1 }}
              transition={{ duration: 1.2, repeat: ready ? Infinity : 0, repeatDelay: 1.4 }}
              style={{ margin: '4px 0 0', fontFamily: CODE_FONT, fontSize: 48, fontWeight: 800, letterSpacing: '.08em', color: BLUE, lineHeight: 1.1 }}
            >
              {code}
            </motion.p>
            {isDineIn && table != null && <p style={{ margin: '6px 0 0', fontSize: 15, fontWeight: 600, color: INK }}>Table {table}</p>}
          </div>
          {/* tear line: notches cut from both edges, dashes between them */}
          <div aria-hidden style={{ position: 'relative', height: 20, background: 'radial-gradient(circle at 0 50%, transparent 10px, #fff 10.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 10px, #fff 10.5px) right / 51% 100% no-repeat' }}>
            <span style={{ position: 'absolute', left: 18, right: 18, top: '50%', borderTop: '2px dashed #E2E8F0' }} />
          </div>
          <div style={{ background: '#fff', borderRadius: '0 0 18px 18px', padding: '10px 16px 16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, fontSize: 13, color: MUTED, boxShadow: '0 12px 32px -16px rgba(15,23,42,.25)' }}>
            <MS name="open_in_full" size={15} color={MUTED} />
            {isDineIn ? 'Tap to show staff' : 'Tap to show at the counter'}
          </div>
        </button>

        {/* still seated: the guest can ask for the waiter, water or the bill */}
        {isDineIn && table != null && tableCode && !collected && slug && <TableHelp slug={slug} table={table} tableCode={tableCode} />}

        {/* the cafe */}
        <div style={{ margin: '12px 16px 0', background: '#fff', borderRadius: 18, padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ borderRadius: 12, overflow: 'hidden', flex: 'none' }}>
            <CafeLogo cafe={{ name: cafeName, logoUrl: cafeLogo, storeHref: '', slug: '', cartHref: '' }} size={48} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cafeName}</p>
            {cafeSub && <p style={{ margin: '2px 0 0', fontSize: 13, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cafeSub}</p>}
          </div>
          {!isDineIn && (
            <a
              href={directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="gb-press"
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '9px 12px', borderRadius: 50, background: 'var(--gb-primary-pale)', color: BLUE, fontSize: 13, fontWeight: 600, textDecoration: 'none', flex: 'none' }}
            >
              <MS name="near_me" size={16} color="var(--gb-primary)" />Directions
            </a>
          )}
        </div>

        </div>

        {/* what is in it */}
        <div style={{ margin: '16px 16px 0', background: '#fff', borderRadius: 18, padding: '16px 16px 12px' }}>
          <p style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 600, color: INK }}>Your order</p>
          {order.items.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0' }}>
              <div style={{ minWidth: 0 }}>
                <span style={{ fontWeight: 600, color: BLUE, marginRight: 8, fontVariantNumeric: 'tabular-nums' }}>{item.quantity}×</span>
                <span style={{ color: INK }}>{item.menu_item_name}</span>
                {item.addons && item.addons.length > 0 && (
                  <p style={{ margin: '2px 0 0 26px', fontSize: 12.5, color: MUTED }}>{item.addons.map((a) => a.name).join(', ')}</p>
                )}
              </div>
              <span style={{ color: INK, flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{inr(item.unit_price * item.quantity + (item.addons_total ?? 0))}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 12, borderTop: '1px dashed #E2E8F0' }}>
            <span style={{ fontWeight: 600, color: INK }}>
              {order.payment_method === 'counter' && order.payment_status !== 'paid' ? 'To pay at counter' : 'Total paid'}
            </span>
            <span style={{ fontSize: 17, fontWeight: 700, color: INK, fontVariantNumeric: 'tabular-nums' }}>{inr(order.total_amount)}</span>
          </div>
        </div>

        {payAtTable && (
          <button
            onClick={() => router.push(`${pathname}/bill?t=${encodeURIComponent(token!)}&o=${order.id}`)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: 'calc(100% - 32px)', margin: '16px 16px 0', border: 'none', borderRadius: 50, background: BLUE, color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', padding: 14 }}
          >
            <MS name="credit_card" size={20} color="#fff" />Pay bill, split or tip
          </button>
        )}

        {!collected && (
          <button
            onClick={() => setPlaying(true)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: 'calc(100% - 32px)', margin: '16px 16px 0', border: 'none', borderRadius: 50, background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', padding: 14 }}
          >
            <MS name="sports_esports" size={20} color="var(--gb-on-primary)" />Play while you wait
          </button>
        )}

        <button
          onClick={() => setReceiptOpen(true)}
          style={collected
            ? { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: 'calc(100% - 32px)', margin: '16px 16px 0', border: 'none', borderRadius: 50, background: BLUE, color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 14 }
            : { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, margin: '16px auto 0', border: 'none', background: 'none', color: BLUE, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 8 }}
        >
          <MS name="receipt_long" size={18} color={collected ? '#fff' : 'var(--gb-primary)'} />
          {collected ? 'View receipt & rate your order' : 'View receipt'}
        </button>
      </div>

      <AnimatePresence>
        {enlarged && <EnlargedCode code={code} cafeName={cafeName} table={isDineIn ? table : null} onClose={() => setEnlarged(false)} />}
        {receiptOpen && (
          <ReceiptSheet
            order={order}
            cafe={invoiceCafe}
            token={token}
            openFeedback={!!openReviewOnLoad}
            onClose={() => setReceiptOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function IconButton({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{ width: 40, height: 40, borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,.18)' }}
    >
      <MS name={icon} size={20} color="#fff" />
    </button>
  );
}

/** One bar in three parts. The part in progress fills with a moving sheen so it reads as live. */
function Progress({ stage, ready, reduceMotion }: { stage: Stage; ready: boolean; reduceMotion: boolean }) {
  const track = 'rgba(255,255,255,.28)';
  const fill = '#fff';
  return (
    <div style={{ marginTop: 22 }} role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={Math.min(stage, 2) + 1} aria-valuetext={stage === 3 ? 'Collected' : STAGE_LABELS[stage]}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {STAGE_LABELS.map((_, i) => {
          const done = i < stage || (ready && i === 2);
          const live = i === stage && !ready && stage < 2;
          return (
            <span key={i} style={{ position: 'relative', height: 6, borderRadius: 6, overflow: 'hidden', background: track }}>
              {(done || live) && (
                <span
                  className={live && !reduceMotion ? 'gb-track-live' : undefined}
                  style={{ position: 'absolute', inset: 0, background: fill, opacity: live ? 0.55 : 1 }}
                />
              )}
            </span>
          );
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 8 }}>
        {STAGE_LABELS.map((label, i) => (
          <span key={label} style={{ fontSize: 12.5, fontWeight: i === stage ? 700 : 500, color: i <= stage ? '#fff' : 'rgba(255,255,255,.6)' }}>
            {label}
          </span>
        ))}
      </div>
      <style>{`
        @keyframes gb-track-sheen { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
        .gb-track-live::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.7), transparent);
          animation: gb-track-sheen 1.4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

/** "Ready now" with a beating dot: the one change on the screen the customer has to notice. */
function ReadyBadge({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 10, padding: '5px 12px 5px 9px', borderRadius: 50, background: '#fff', color: BLUE, fontSize: 12.5, fontWeight: 700 }}>
      <span style={{ position: 'relative', width: 8, height: 8 }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'var(--gb-green)' }} />
        {!reduceMotion && (
          <motion.span
            animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'var(--gb-green)' }}
          />
        )}
      </span>
      Ready now
    </span>
  );
}

/** The bill page, with everything under it, as a sheet over the tracker. */
function ReceiptSheet({ order, cafe, token, openFeedback, onClose }: {
  order: GrabbitOrderWithItems;
  cafe: InvoiceCafe;
  token?: string;
  openFeedback: boolean;
  onClose: () => void;
}) {
  useBodyScrollLock();
  return (
    <motion.div
      className="gb-app"
      role="dialog"
      aria-modal="true"
      aria-label="Receipt"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      style={{ position: 'fixed', inset: 0, zIndex: 90, background: '#F3F5F9', overflowY: 'auto' }}
    >
      <InvoicePage order={order} cafe={cafe} token={token} openFeedback={openFeedback} onClose={onClose} />
    </motion.div>
  );
}

/** Full-screen code for the counter: big enough to read across it, white so it reads in any light. */
function EnlargedCode({ code, cafeName, table, onClose }: { code: string; cafeName: string; table: string | number | null; onClose: () => void }) {
  useBodyScrollLock();
  return (
    <motion.div
      className="gb-app"
      role="dialog"
      aria-modal="true"
      aria-label="Pickup code"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 90, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center', cursor: 'pointer' }}
    >
      <p style={{ margin: 0, fontSize: 16, color: MUTED }}>{cafeName}</p>
      <motion.p
        initial={{ scale: 0.85 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        style={{ margin: '12px 0 0', fontFamily: CODE_FONT, fontSize: 'min(22vw, 120px)', fontWeight: 800, letterSpacing: '.04em', color: BLUE, lineHeight: 1 }}
      >
        {code}
      </motion.p>
      {table != null && <p style={{ margin: '16px 0 0', fontSize: 22, fontWeight: 600, color: INK }}>Table {table}</p>}
      <p style={{ margin: '28px 0 0', fontSize: 14, color: MUTED }}>Tap anywhere to close</p>
    </motion.div>
  );
}
