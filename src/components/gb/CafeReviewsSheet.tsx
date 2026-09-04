'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MS } from '@/components/gb/kit';

interface CafeReview {
  rating: number;
  tags: string[];
  comment: string | null;
  reviewer_first_name: string;
  items: string;
  created_at: string;
}

interface CafeReviewsResponse {
  avg_rating: number | null;
  review_count: number;
  reviews: CafeReview[];
}

function relativeDate(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function CafeReviewsSheet({ cafeSlug, cafeName, onClose }: {
  cafeSlug: string;
  cafeName: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<CafeReviewsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function load() {
    setFailed(false);
    setData(null);
    fetch(`/api/proxy/grabit/cafes/${cafeSlug}/reviews`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then((d: CafeReviewsResponse) => setData(d))
      .catch(() => setFailed(true));
  }

  useEffect(load, [cafeSlug]);

  return (
    <motion.div
      className="gb-app"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(24,14,5,.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={onClose}
    >
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110) onClose(); }}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="gb-review-sheet"
        style={{
          width: '100%', height: '72dvh', background: 'var(--gb-surface)',
          borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -18px 48px rgba(30,15,5,.28)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative',
        }}
      >
        <div style={{ padding: '10px 0 4px' }}>
          <div style={{ width: 44, height: 5, borderRadius: 999, background: 'var(--gb-line-3)', margin: '0 auto', cursor: 'grab' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 18px 12px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gb-serif" style={{ fontSize: 19, fontWeight: 500, lineHeight: 1.2 }}>{cafeName}</div>
            {data && data.review_count > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <MS name="star" size={14} fill color="#E0A62E" />
                <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gb-text)' }}>{Number(data.avg_rating).toFixed(1)}</span>
                <span style={{ fontSize: 12, color: 'var(--gb-muted-2)', fontWeight: 600 }}>({data.review_count} review{data.review_count === 1 ? '' : 's'})</span>
              </div>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}>
            <MS name="close" size={22} color="var(--gb-icon)" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 18px' }}>
          {failed && (
            <div style={{ textAlign: 'center', padding: '40px 10px' }}>
              <div style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600, marginBottom: 12 }}>Couldn't load reviews.</div>
              <button onClick={load} style={{ border: '1px solid var(--gb-line-2)', background: '#fff', color: 'var(--gb-text)', fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 999, cursor: 'pointer' }}>Retry</button>
            </div>
          )}

          {!failed && data && data.reviews.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 10px', fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600 }}>No reviews yet.</div>
          )}

          {!failed && data && data.reviews.map((r, i) => (
            <div key={i} style={{ padding: '14px 0', borderTop: i === 0 ? 'none' : '1px solid var(--gb-line-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', gap: 1 }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <MS key={n} name="star" size={13} fill color={n <= r.rating ? '#E0A62E' : 'var(--gb-line-3)'} />
                  ))}
                </div>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-text)' }}>{r.reviewer_first_name}</span>
                <span style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', marginLeft: 'auto' }}>{relativeDate(r.created_at)}</span>
              </div>
              {r.tags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  {r.tags.map((t) => (
                    <span key={t} style={{ fontSize: 11, fontWeight: 700, color: 'var(--gb-muted-2)', border: '1px solid var(--gb-line-3)', borderRadius: 999, padding: '3px 9px' }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {r.items && (
                <div style={{ fontSize: 11.5, color: 'var(--gb-muted-2)', fontWeight: 600, marginTop: 4 }}>{r.items}</div>
              )}
              {r.comment && (
                <div style={{ fontSize: 13, color: 'var(--gb-text)', lineHeight: 1.45, marginTop: 6 }}>{r.comment}</div>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
