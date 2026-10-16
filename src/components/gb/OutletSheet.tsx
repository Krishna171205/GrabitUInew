'use client';
/**
 * "All outlets for <brand>": every outlet of one brand, nearest open first.
 * Bottom sheet on phones, centered dialog from the desktop breakpoint up.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MS } from '@/components/gb/kit';
import type { RealCafe } from '@/components/gb/cards';
import { rankOutlets, type LatLng } from '@/components/gb/brand-group';
import { cafeCoords, distanceKm } from '@/components/gb/maps';
import { openStatusLabel } from '@/lib/utils';

const FIRST = 5;

export function OutletSheet({
  brandName, outlets, me, currentSlug, onSelect, onClose,
}: {
  brandName: string;
  outlets: RealCafe[];
  me: LatLng | null;
  currentSlug?: string;
  onSelect: (cafe: RealCafe) => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [all, setAll] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const ranked = useMemo(() => rankOutlets(outlets, me), [outlets, me]);
  const rows = all ? ranked : ranked.slice(0, FIRST);

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Focus moves into the dialog once the portal exists, and back to the opener on close.
  useEffect(() => {
    if (!mounted) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, [mounted]);

  if (!mounted) return null;

  return createPortal((
    <div
      // Portal lands outside .gb-app, so the palette class is needed here.
      className="gb-app fixed inset-0 z-[70] flex flex-col justify-end md:items-center md:justify-center"
      style={{ background: 'rgba(15,23,42,.5)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`All outlets for ${brandName}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="om-enter w-full md:max-w-[480px] rounded-t-[26px] md:rounded-[26px]"
        style={{ background: 'var(--gb-surface)', maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 -12px 40px rgba(15,23,42,.18)' }}
      >
        {/* grab handle: phones only, a visual cue that this is a sheet */}
        <div className="md:hidden" style={{ display: 'flex', justifyContent: 'center', paddingTop: 10 }}>
          <span style={{ width: 38, height: 4, borderRadius: 99, background: 'rgba(15,23,42,.16)' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '14px 20px 14px' }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 21, lineHeight: 1.15, fontWeight: 800, letterSpacing: '-.01em', color: 'var(--gb-ink)' }}>Choose your outlet</h2>
            <div style={{ marginTop: 3, fontSize: 13.5, fontWeight: 600, color: 'var(--gb-muted)' }}>
              {brandName} · {ranked.length} {ranked.length === 1 ? 'outlet' : 'outlets'}
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="active:scale-95"
            style={{ flex: 'none', width: 36, height: 36, borderRadius: 99, background: 'rgba(15,23,42,.06)', border: 0, display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--gb-ink)', transition: 'transform 140ms cubic-bezier(.23,1,.32,1)' }}
          >
            <MS name="close" size={20} />
          </button>
        </div>
        <div style={{ overflowY: 'auto', padding: '2px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((c, i) => {
            const pin = me ? cafeCoords(c) : null;
            const km = me && pin ? distanceKm(me, pin) : null;
            const open = c.acceptingOrders !== false;
            const selected = c.slug === currentSlug;
            const nearest = !!me && i === 0;
            const rated = (c.review_count ?? 0) > 0 && c.avg_rating != null;
            const chip: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 99, fontSize: 12, fontWeight: 700, lineHeight: 1.3 };
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c)}
                aria-current={selected || undefined}
                className="active:scale-[0.985]"
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', cursor: 'pointer',
                  padding: '14px 14px 14px 16px', borderRadius: 18,
                  background: selected ? '#EEF4FF' : 'var(--gb-surface)',
                  border: selected ? '1.5px solid #0055D4' : '1px solid rgba(15,23,42,.10)',
                  boxShadow: selected ? 'none' : '0 1px 2px rgba(15,23,42,.04)',
                  transition: 'transform 150ms cubic-bezier(.23,1,.32,1), background-color 150ms ease',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-.005em', color: 'var(--gb-ink)' }}>{c.outlet_area || c.name}</span>
                    {nearest && (
                      <span style={{ ...chip, background: '#E6F4EC', color: '#18794E', padding: '2px 8px', fontSize: 11, fontWeight: 800, letterSpacing: '.02em' }}>
                        <MS name="near_me" size={12} color="#18794E" />Nearest
                      </span>
                    )}
                  </div>
                  {c.address && (
                    <div style={{ marginTop: 3, fontSize: 12.5, fontWeight: 500, color: 'var(--gb-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.address}</div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
                    <span style={{ ...chip, background: open ? '#E6F4EC' : 'rgba(15,23,42,.06)', color: open ? '#18794E' : 'var(--gb-muted)' }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: open ? 'var(--gb-green)' : 'var(--gb-muted-2)' }} />
                      {openStatusLabel(open, c.reopensAt)}
                    </span>
                    {km != null && <span style={{ ...chip, background: 'rgba(15,23,42,.06)', color: 'var(--gb-ink)' }}>{km < 0.1 ? 'Here' : `${km.toFixed(1)} km`}</span>}
                    {rated && <span style={{ ...chip, background: 'rgba(15,23,42,.06)', color: 'var(--gb-ink)' }}>{Number(c.avg_rating).toFixed(1)} ★</span>}
                  </div>
                </div>
                <span style={{ flex: 'none', display: 'grid', placeItems: 'center' }}>
                  {selected
                    ? <MS name="check_circle" size={26} color="#0055D4" fill />
                    : <MS name="chevron_right" size={24} color="rgba(15,23,42,.35)" />}
                </span>
              </button>
            );
          })}
          {!all && ranked.length > FIRST && (
            <button
              type="button"
              onClick={() => setAll(true)}
              className="active:scale-[0.985]"
              style={{ padding: '13px 16px', borderRadius: 99, background: '#EEF4FF', border: 0, cursor: 'pointer', fontSize: 14.5, fontWeight: 800, color: '#0055D4', transition: 'transform 150ms cubic-bezier(.23,1,.32,1)' }}
            >
              See all {ranked.length} outlets
            </button>
          )}
        </div>
      </div>
    </div>
  ), document.body);
}
