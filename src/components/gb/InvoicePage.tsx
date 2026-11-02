'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { GrabbitOrderWithItems } from '@gradient365/gradient-commons';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { downloadReceipt } from '@/components/gb/receipt';
import { billTotals } from '@/components/gb/billTotals';
import { FeedbackForm } from '@/components/gb/StepFeedback';
import { isReviewed } from '@/components/gb/ReviewSheet';
import { PrintConfetti } from '@/components/gb/PrintConfetti';
import { BillBestsellers, BillFindUs, BillPoweredBy, BillProfileCard } from '@/components/gb/BillExtras';

const INK = '#202020';
const MUTED = '#595959';
const BLUE = 'var(--gb-primary)';

const KEY_PRINTED = 'grabit.bill.printed';

// The bill prints once per order. Opening the same link again shows it straight away:
// the animation is a moment, not something to sit through every time.
function alreadyPrinted(orderId: number): boolean {
  try {
    return (JSON.parse(localStorage.getItem(KEY_PRINTED) ?? '[]') as number[]).includes(orderId);
  } catch {
    return true;
  }
}
function markPrinted(orderId: number) {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY_PRINTED) ?? '[]') as number[];
    localStorage.setItem(KEY_PRINTED, JSON.stringify([...ids, orderId].slice(-50)));
  } catch {}
}

// A receipt printer feeds paper in short pushes, not one smooth slide. Four pushes with a
// beat between each is what makes it read as printing rather than a card sliding in. The
// last push tears the bill free: it overshoots, swells and settles, so it pops into the hand.
const FEED_Y = ['-100%', '-76%', '-76%', '-52%', '-52%', '-28%', '-28%', '4%', '0%'];
const FEED_SCALE = [1, 1, 1, 1, 1, 1, 1, 1.05, 1];
const FEED_TIMES = [0, 0.18, 0.27, 0.45, 0.54, 0.72, 0.8, 0.92, 1];

export interface InvoiceCafe {
  name: string;
  area?: string | null;
  logoUrl?: string | null;
  storeHref: string;
  slug: string;
  cartHref: string;
  /** Street address and a maps link, for the "visit again" card. Absent = card hidden. */
  address?: string | null;
  mapsHref?: string | null;
}

const maskPhone = (p: string) => (p ? `${'*'.repeat(Math.max(0, p.length - 4))}${p.slice(-4)}` : '');

function PinIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden style={{ flex: 'none', marginTop: 1 }}>
      <path d="M9 1.7C6.2 1.7 3.9 3.8 3.9 6.5c0 3.1 3.4 7.9 4.6 9.6a.6.6 0 0 0 .9 0c1.3-1.7 4.6-6.5 4.6-9.6C14.1 3.8 11.8 1.7 9 1.7Z" stroke={INK} strokeWidth=".8" strokeLinejoin="round" />
      <circle cx="9" cy="6.75" r="1.7" stroke={INK} strokeWidth=".8" />
    </svg>
  );
}

/** Logo tile, or the cafe's name on Grabbit blue when it has no logo yet. */
export function CafeLogo({ cafe, size }: { cafe: InvoiceCafe; size: number }) {
  if (cafe.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={cafe.logoUrl} alt={cafe.name} style={{ width: size, height: size, objectFit: 'contain', display: 'block' }} />;
  }
  return (
    <div style={{ width: size, height: size, background: BLUE, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 4, fontSize: 11, fontWeight: 800, lineHeight: 1.1, textTransform: 'uppercase', letterSpacing: '.02em', boxSizing: 'border-box' }}>
      {cafe.name}
    </div>
  );
}

/** White header card: logo on the left, where the cafe is and a link to it on the right. */
export function CafeHeaderCard({ cafe, radius, children }: { cafe: InvoiceCafe; radius: number; children?: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: radius, padding: 12, boxShadow: '0 0 3px rgba(0,0,0,.16)', position: 'relative', zIndex: 2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: '0 0 41%' }}><CafeLogo cafe={cafe} size={65} /></div>
        <div style={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: INK, lineHeight: 1.2, marginBottom: 4, overflowWrap: 'anywhere' }}>{cafe.name}</div>
          {cafe.area && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, fontSize: 14, color: INK, lineHeight: 1.2 }}>
              <PinIcon /><span>{cafe.area}</span>
            </div>
          )}
          <Link href={cafe.storeHref} style={{ display: 'inline-block', marginTop: 7, fontSize: 16, fontWeight: 600, color: INK, borderBottom: `1px solid ${INK}`, textDecoration: 'none' }}>
            View Store
          </Link>
        </div>
      </div>
      {children}
    </div>
  );
}

const th: React.CSSProperties = { borderBottom: '1px solid #888', padding: '7px 10px 2px', fontWeight: 400, color: MUTED, textAlign: 'right' };
const td: React.CSSProperties = { padding: '7px 10px', fontWeight: 600, textAlign: 'right', verticalAlign: 'top' };

function TotalRow({ label, value, grand }: { label: string; value: string; grand?: boolean }) {
  return (
    <tr style={grand ? { borderTop: '1px dashed #E2E2E2' } : undefined}>
      <td style={{ ...td, textAlign: 'left', fontWeight: grand ? 600 : 500, color: grand ? INK : MUTED, fontSize: grand ? 18 : 14 }}>{label}</td>
      <td style={{ ...td, fontSize: grand ? 18 : 14 }}>{value}</td>
    </tr>
  );
}

/**
 * The cafe card with the printer's slot and the bill feeding out of it. The bill page shows
 * it under its band; the tracking screen shows it in a sheet before the order is handed over.
 */
function PrintedReceipt({ order, cafe, animate }: { order: GrabbitOrderWithItems; cafe: InvoiceCafe; animate: boolean }) {
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  // Poppers go off once the paper is out, then clear themselves.
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(() => setCelebrate(false), 2200);
    return () => clearTimeout(id);
  }, [celebrate]);
  const t = billTotals(order);
  const placed = new Date(order.created_at);
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);
  const online = order.payment_method === 'online';
  const feed = !animate
    ? {}
    : reduceMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3 } }
      : { initial: { y: '-100%' }, animate: { y: FEED_Y, scale: FEED_SCALE }, transition: { duration: 1.8, times: FEED_TIMES, ease: 'easeOut' as const } };

  return (
    <>
    <CafeHeaderCard cafe={cafe} radius={12}>
      {/* the printer's slot */}
      <div aria-hidden style={{ height: 10, background: INK, borderRadius: 50, marginTop: 5 }} />
    </CafeHeaderCard>

    {/* Clipped at the slot so the paper comes out of it rather than sliding over it.
        Room underneath for the "See Full Info" pill that hangs off the paper. */}
    <div style={{ overflow: 'hidden', margin: '-17px 0 0', padding: '0 23px 20px', position: 'relative', zIndex: 1 }}>
      <motion.div {...feed} onAnimationComplete={() => { if (animate && !reduceMotion) setCelebrate(true); }} style={{ position: 'relative' }}>
        <div style={{ background: '#fff', padding: '32px 0 15px', maxHeight: expanded ? 3000 : 300, overflow: 'hidden', transition: 'max-height .3s ease-in-out' }}>
          {(order.cafe_gstin || order.cafe_fssai_number) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '0 15px', marginBottom: 8 }}>
              {order.cafe_gstin && (
                <p style={{ margin: 0, color: MUTED, fontWeight: 600, lineHeight: '20px' }}>GSTIN:<span style={{ display: 'block', fontWeight: 400 }}>{order.cafe_gstin}</span></p>
              )}
              {order.cafe_fssai_number && (
                <p style={{ margin: 0, color: MUTED, fontWeight: 600, lineHeight: '20px' }}>FSSAI:<span style={{ display: 'block', fontWeight: 400 }}>{order.cafe_fssai_number}</span></p>
              )}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 15px', borderTop: '1px dashed #E2E2E2', borderBottom: '1px dashed #E2E2E2' }}>
            <p style={{ margin: 0, flex: 1, fontWeight: 600 }}>
              Hi {order.customer_name?.trim().split(/\s+/)[0] || 'there'}, here&apos;s your bill!
            </p>
            <button onClick={() => downloadReceipt(order, cafe.name)} aria-label="Download bill as PDF" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', lineHeight: 0 }}>
              <MS name="download" size={26} color={INK} />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '12px 15px', fontWeight: 600 }}>
            <p style={{ margin: 0 }}>
              <span style={{ display: 'block', marginBottom: 4, color: MUTED }}>Amount:</span>
              {inr(order.total_amount)} ({online ? 'Online' : 'Counter'})
            </p>
            <p style={{ margin: 0, textAlign: 'right' }}>
              <span style={{ display: 'block', marginBottom: 4 }}>
                {placed.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} | {placed.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).toLowerCase().replace(' ', '')}
              </span>
              {itemCount} item{itemCount === 1 ? '' : 's'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 15px', fontWeight: 600, boxShadow: '0 -1px 4px -1px rgba(0,0,0,.14)' }}>
            <p style={{ margin: 0 }}><span style={{ display: 'block', marginBottom: 4, color: MUTED }}>Order Id:</span>{order.public_code ?? order.id}</p>
            {online && order.payment_status === 'paid' && (
              <span aria-label="Paid" style={{ border: '2px solid var(--gb-green)', color: 'var(--gb-green)', borderRadius: 6, padding: '2px 8px', fontWeight: 800, fontSize: 15, letterSpacing: '.12em', transform: 'rotate(-12deg)' }}>PAID</span>
            )}
            <p style={{ margin: 0, textAlign: 'right' }}><span style={{ display: 'block', marginBottom: 4, color: MUTED }}>Mobile No:</span>{maskPhone(order.customer_phone)}</p>
          </div>

          <div style={{ margin: '0 15px 8px', paddingBottom: 8, borderBottom: `1px dashed ${MUTED}` }} />
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ ...th, width: '40%', textAlign: 'left' }}>Item</th>
                <th style={{ ...th, width: '12%' }}>Qty</th>
                <th style={{ ...th, width: '24%' }}>Rate</th>
                <th style={{ ...th, width: '24%' }}>Amt</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td style={{ ...td, textAlign: 'left' }}>
                    {item.menu_item_name}
                    {item.addons && item.addons.length > 0 && (
                      <div style={{ fontSize: 12, fontWeight: 500, color: MUTED, marginTop: 2 }}>+ {item.addons.map((a) => a.name).join(', ')}</div>
                    )}
                  </td>
                  <td style={td}>{item.quantity}</td>
                  <td style={td}>{inr(item.unit_price)}</td>
                  <td style={td}>{inr(item.unit_price * item.quantity + (item.addons_total ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ margin: '8px 15px 0', paddingTop: 8, borderTop: `1px dashed ${MUTED}` }} />
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <TotalRow label="Subtotal" value={inr(t.foodTotal)} />
              {t.deliveryCharge > 0 && <TotalRow label="Delivery Charges" value={inr(t.deliveryCharge)} />}
              {t.taxed && <TotalRow label="Net Amount" value={inr(t.taxable)} />}
              {t.taxed && <TotalRow label={`GST (CGST ${inr(t.cgst)} + SGST ${inr(t.sgst)})`} value={inr(t.cgst + t.sgst)} />}
              <TotalRow label="Grand Total" value={inr(order.total_amount)} grand />
            </tbody>
          </table>
        </div>
        {/* scalloped tear-off edge */}
        <div aria-hidden style={{ height: 13, marginTop: -1, background: 'radial-gradient(circle at 50% 100%, transparent 6.5px, #fff 7px) 0 0 / 20px 13px repeat-x' }} />
        <button
          onClick={() => setExpanded((v) => !v)}
          style={{ position: 'absolute', left: '50%', bottom: -15, transform: 'translateX(-50%)', background: '#fff', color: BLUE, border: `1px solid ${BLUE}`, borderRadius: 50, padding: '8px 16px', fontSize: 16, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}
        >
          {expanded ? 'See Less' : 'See Full Info'}
        </button>
      </motion.div>
    </div>
      {celebrate && <PrintConfetti />}
    </>
  );
}

/**
 * What a completed order opens to, from the receipt link or the orders list: the cafe's
 * bill printed out of a slot under its header, then the rating one tap away at the bottom.
 * Same figures as the PDF and the POS bill (billTotals).
 */
export function InvoicePage({ order, cafe, token, openFeedback, onClose }: {
  order: GrabbitOrderWithItems;
  cafe: InvoiceCafe;
  token?: string;
  /** Shown as a sheet over the tracker: a close button on the title strip. */
  onClose?: () => void;
  /** The receipt link asks for the rating with review=1: open it straight away. */
  openFeedback?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  // Opened as a sheet from the tracker it prints every time; the bill page itself prints once.
  const [animate] = useState(() => !!onClose || !alreadyPrinted(order.id));
  const [feedbackOpen, setFeedbackOpen] = useState(!!openFeedback && !isReviewed(order.id));
  const [reviewed, setReviewed] = useState(() => isReviewed(order.id));

  useEffect(() => { markPrinted(order.id); }, [order.id]);

  return (
    <div style={{ minHeight: '100dvh', background: '#F3F5F9', color: INK, fontSize: 14 }}>
      <div style={{ maxWidth: 500, margin: '0 auto', background: '#F1F0F5', minHeight: '100dvh', paddingBottom: reviewed ? 90 : 180 }}>
        {/* blue band: title strip, cafe card, and the bill printing out of it */}
        <div style={{ background: BLUE, padding: '0 12px 12px' }}>
          <div style={{ margin: '0 -12px 20px', position: 'relative' }}>
            <div style={{ position: 'relative', background: '#fff', textAlign: 'center', padding: 'calc(8px + env(safe-area-inset-top)) 10px 6px', fontSize: 14 }}>
              Invoice
              {onClose && (
                <button onClick={onClose} aria-label="Close receipt" style={{ position: 'absolute', right: 8, bottom: 2, width: 30, height: 30, border: 'none', borderRadius: '50%', background: '#F1F0F5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MS name="close" size={18} color={INK} />
                </button>
              )}
            </div>
            <div aria-hidden style={{ height: 10, background: '#fff', WebkitMask: 'conic-gradient(from -45deg at 50% 100%, #000 90deg, #0000 0) 0 0 / 12px 100%', mask: 'conic-gradient(from -45deg at 50% 100%, #000 90deg, #0000 0) 0 0 / 12px 100%' }} />
          </div>

          <PrintedReceipt order={order} cafe={cafe} animate={animate} />

          {/* coins note */}
          <div style={{ position: 'relative', marginTop: 12, background: '#fff', borderRadius: 12, padding: '15px 20px 25px', textAlign: 'center', overflow: 'hidden' }}>
            <div aria-hidden style={{ position: 'absolute', inset: 0, opacity: 0.55, backgroundImage: 'radial-gradient(circle at 8% 20%, #FFB100 0 3px, transparent 4px), radial-gradient(circle at 22% 78%, #0055D4 0 2.5px, transparent 3.5px), radial-gradient(circle at 37% 12%, #38743F 0 2px, transparent 3px), radial-gradient(circle at 63% 85%, #F06292 0 3px, transparent 4px), radial-gradient(circle at 78% 18%, #0055D4 0 2px, transparent 3px), radial-gradient(circle at 92% 70%, #FFB100 0 2.5px, transparent 3.5px), radial-gradient(circle at 52% 30%, #99BBFF 0 2px, transparent 3px)' }} />
            <p style={{ position: 'relative', margin: 0, fontSize: 14 }}>Grabbit Coins, if earned, will be credited after the order is fulfilled.</p>
            <span style={{ position: 'absolute', left: 0, right: 0, bottom: 5, fontSize: 10, color: MUTED }}>T&amp;C applied</span>
          </div>
        </div>

        <BillBestsellers slug={cafe.slug} storeHref={cafe.storeHref} cartHref={cafe.cartHref} />
        {cafe.address && cafe.mapsHref && <BillFindUs name={cafe.name} address={cafe.address} mapsHref={cafe.mapsHref} />}
        <BillProfileCard orderId={order.id} token={token} />
        <BillPoweredBy />
      </div>

      {/* rating prompt, sitting on the action bar */}
      {!reviewed && (
        <div onClick={() => setFeedbackOpen(true)} style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(69px + env(safe-area-inset-bottom))', zIndex: 20, cursor: 'pointer' }}>
          <div style={{ maxWidth: 500, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', borderRadius: '24px 24px 0 0', boxShadow: '0 -2px 8px rgba(0,0,0,.1)', padding: '16px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <motion.div
                aria-hidden
                animate={reduceMotion ? undefined : { rotate: [0, -12, 12, -6, 0], scale: [1, 1.12, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.6 }}
                style={{ width: 48, height: 48, flex: 'none', borderRadius: '50%', background: 'var(--gb-primary-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}
              >
                🎉
              </motion.div>
              <div style={{ fontSize: 16, fontWeight: 500, color: '#222', lineHeight: 1.2, marginLeft: 10 }}>Give feedback 🤩 and enjoy exclusive benefits! 🎉</div>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, textDecoration: 'underline', color: '#222', whiteSpace: 'nowrap', marginLeft: 10 }}>Submit Now</div>
          </div>
        </div>
      )}

      {/* action bar */}
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 21, background: '#fff', padding: '15px 0 calc(15px + env(safe-area-inset-bottom))', boxShadow: '0 0 6px rgba(0,0,0,.25)' }}>
        <div style={{ maxWidth: 500, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30, padding: '0 15px' }}>
          <Link href="/orders" style={{ textAlign: 'center', padding: 10, borderRadius: 50, border: `1px solid ${BLUE}`, background: '#fff', color: BLUE, fontSize: 15, fontWeight: 500, textDecoration: 'none' }}>My Orders</Link>
          <Link href={cafe.storeHref} style={{ textAlign: 'center', padding: 10, borderRadius: 50, border: `1px solid ${BLUE}`, background: BLUE, color: '#fff', fontSize: 15, fontWeight: 500, textDecoration: 'none' }}>Order Now</Link>
        </div>
      </div>

      <AnimatePresence>
        {feedbackOpen && (
          <FeedbackForm
            orderId={order.id}
            customerName={order.customer_name}
            cafe={cafe}
            token={token}
            onClose={() => setFeedbackOpen(false)}
            onReviewed={() => setReviewed(true)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
