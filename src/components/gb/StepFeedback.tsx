'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MS } from '@/components/gb/kit';
import { TAGS, markReviewed, readReviewOutcome, ReviewOutcomeNote, type ReviewOutcome } from '@/components/gb/ReviewSheet';
import { CafeHeaderCard, type InvoiceCafe } from '@/components/gb/InvoicePage';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';

const INK = '#202020';
const MUTED = '#595959';
const BLUE = 'var(--gb-primary)';
const STAR = '#F4C150';
const FACES = ['🤔', '😞', '😕', '😐', '😊', '😍'];
const STEPS = 3;

/**
 * The rating, one question per screen: overall stars, then what stood out, then a note.
 * One question at a time is what gets people to finish; a form with all of them is what
 * they close. It asks only what the review stores (rating, tags, comment), so nothing a
 * customer answers is thrown away.
 *
 * The per-order token (?t=) goes along because the receipt link opens in whatever browser
 * the phone picks, usually with no session.
 */
export function FeedbackForm({ orderId, customerName, cafe, token, onClose, onReviewed }: {
  orderId: number;
  customerName: string | null;
  cafe: InvoiceCafe;
  token?: string;
  onClose: () => void;
  onReviewed: () => void;
}) {
  const [step, setStep] = useState(0);
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);
  useBodyScrollLock();

  const firstName = customerName?.trim().split(/\s+/)[0];

  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      const query = token ? `?t=${encodeURIComponent(token)}` : '';
      const r = await fetch(`/api/proxy/grabit/orders/${orderId}/review${query}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, tags: [...tags], comment: comment.trim() || null }),
      });
      // 409: rated already, from the app or another tab. Same outcome for the customer.
      if (!r.ok && r.status !== 409) throw new Error(String(r.status));
      setOutcome(await readReviewOutcome(r));
      markReviewed(orderId);
      onReviewed();
      setStep(STEPS);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const questions = ['How was your overall experience?', rating >= 4 ? 'What did you love?' : 'What could be better?', 'Share your comments'];
  const next = step === STEPS - 1 ? submit : () => setStep(step + 1);

  return (
    <motion.div
      className="gb-app"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      style={{ position: 'fixed', inset: 0, zIndex: 95, background: BLUE, overflowY: 'auto', color: INK, fontSize: 14 }}
    >
      <div style={{ maxWidth: 500, margin: '0 auto', padding: 'calc(16px + env(safe-area-inset-top)) 15px 40px' }}>
        <button
          onClick={onClose}
          aria-label="Back to the bill"
          style={{ display: 'flex', alignItems: 'center', gap: 4, border: 'none', background: 'none', color: '#fff', fontSize: 14, fontWeight: 600, padding: '0 0 12px', cursor: 'pointer', fontFamily: 'inherit' }}
        >
          <MS name="arrow_back" size={20} color="#fff" />Bill
        </button>

        <CafeHeaderCard cafe={cafe} radius={4}>
          <div style={{ height: 13 }} />
        </CafeHeaderCard>

        {/* notebook binding between the header and the card */}
        <div
          aria-hidden
          style={{
            position: 'relative', zIndex: 3, height: 32, margin: '-14px 6px -17px',
            background: 'radial-gradient(circle at 50% 72%, #2b2b2b 0 3px, transparent 3.6px) 0 0 / 18px 100% repeat-x, radial-gradient(ellipse 5px 9px at 50% 40%, transparent 3.2px, #8a8f98 3.6px 4.8px, transparent 5.2px) 0 0 / 18px 100% repeat-x',
          }}
        />

        <div style={{ background: '#fff', borderRadius: 10, padding: '30px 10px 10px', position: 'relative', zIndex: 1, overflow: 'hidden' }}>
          {step < STEPS ? (
            <>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500, textAlign: 'center', lineHeight: 1.2 }}>
                👋 Hey {firstName || 'there'}! 🛍️ Tell us how your recent order experience was.
              </h3>
              <h6 style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '40px 0 8px', fontSize: 14, fontWeight: 500, color: MUTED }}>
                Questions {step + 1}/{STEPS}
                <span style={{ width: 150, height: 10, border: `1px solid ${BLUE}`, borderRadius: 50, padding: 1, boxSizing: 'border-box', display: 'inline-block' }}>
                  <motion.span
                    animate={{ width: `${((step + 1) / STEPS) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                    style={{ display: 'block', height: '100%', borderRadius: 50, background: BLUE }}
                  />
                </span>
              </h6>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
                  <p style={{ margin: 0, fontSize: 18 }}>{questions[step]}</p>

                  {step === 0 && (
                    <>
                      <motion.div
                        key={rating}
                        initial={{ scale: 0.6, rotate: -10 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                        aria-hidden
                        style={{ height: 80, fontSize: 58, lineHeight: '70px', textAlign: 'center' }}
                      >
                        {FACES[rating]}
                      </motion.div>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 4, paddingBottom: 20 }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <motion.button
                            key={n}
                            whileTap={{ scale: 0.82 }}
                            aria-label={`${n} star${n > 1 ? 's' : ''}`}
                            onClick={() => setRating(n)}
                            style={{ border: 'none', background: 'none', padding: '0 2px', cursor: 'pointer', lineHeight: 0 }}
                          >
                            <MS name="star" size={36} fill={n <= rating} color={STAR} />
                          </motion.button>
                        ))}
                      </div>
                    </>
                  )}

                  {step === 1 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '18px 0 4px' }}>
                      {TAGS.map((tag) => {
                        const on = tags.has(tag);
                        return (
                          <button
                            key={tag}
                            onClick={() => setTags((prev) => { const s = new Set(prev); if (on) s.delete(tag); else s.add(tag); return s; })}
                            style={{ padding: '8px 14px', borderRadius: 50, fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${on ? BLUE : '#E2E2E2'}`, background: on ? BLUE : '#fff', color: on ? '#fff' : INK }}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {step === 2 && (
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Write here (optional)"
                      rows={4}
                      maxLength={500}
                      style={{ width: '100%', marginTop: 14, padding: 10, borderRadius: 8, border: '1px solid #E2E2E2', fontSize: 14, fontFamily: 'inherit', resize: 'none', boxSizing: 'border-box', color: INK }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {failed && (
                <div style={{ fontSize: 13, color: 'var(--gb-danger)', textAlign: 'center', marginTop: 12 }}>
                  Couldn&apos;t send that. Check your connection and try again.
                </div>
              )}
              <button
                onClick={next}
                disabled={(step === 0 && !rating) || busy}
                style={{ width: '100%', marginTop: 24, padding: '6px 12px', minHeight: 38, borderRadius: 20, border: `1px solid ${BLUE}`, background: BLUE, color: '#fff', fontSize: 16, cursor: 'pointer', fontFamily: 'inherit', opacity: (step === 0 && !rating) || busy ? 0.55 : 1 }}
              >
                {busy ? 'Sending…' : step === STEPS - 1 ? 'Submit' : step === 1 && !tags.size ? 'Skip' : 'Next'}
              </button>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '10px 6px 6px' }}>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} aria-hidden style={{ fontSize: 58 }}>
                🙏
              </motion.div>
              <h3 style={{ margin: '8px 0 0', fontSize: 18, fontWeight: 600 }}>Thank you{firstName ? `, ${firstName}` : ''}!</h3>
              {outcome
                ? <ReviewOutcomeNote outcome={outcome} accent={BLUE} muted={MUTED} />
                : <p style={{ margin: '6px 0 0', color: MUTED }}>{cafe.name} will see your feedback.</p>}
              <button
                onClick={onClose}
                style={{ width: '100%', marginTop: 24, padding: '6px 12px', minHeight: 38, borderRadius: 20, border: `1px solid ${BLUE}`, background: BLUE, color: '#fff', fontSize: 16, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Back to bill
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
