'use client';
/** Change table: a grid of table numbers, like the Chaayos picker. Choosing one re-enters the
 *  menu with ?table=N so the cart becomes a dine-in order for that table. */
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MS } from '@/components/gb/kit';
import { markDineInStarted } from '@/lib/dinein';
import { useCafePath } from '@/lib/skinContext';

// Cafes have no table count in the API yet, so offer a generous grid; the QR on the table is
// still the source of truth for which table a customer is at.
const TABLE_COUNT = 20;

export default function TablePickerPage() {
  const { slug } = useParams<{ slug: string }>();
  const cafePath = useCafePath(slug);
  const router = useRouter();
  const [current, setCurrent] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    try {
      const t = sessionStorage.getItem('grabbit_table');
      setCurrent(t);
      setSelected(t);
    } catch { /* ignore */ }
  }, []);

  function confirm() {
    if (!selected) return;
    markDineInStarted(slug, selected);
    // From the cart's Dine in choice: carry on to the cart with this table set. From a QR or the
    // menu's Change link: back to the menu for this table.
    if (new URLSearchParams(window.location.search).get('next') === 'cart') {
      try { sessionStorage.setItem('grabbit_table', selected); } catch { /* ignore */ }
      router.replace(cafePath(`/cart`));
    } else {
      router.replace(cafePath(`?table=${selected}`));
    }
  }

  return (
    <div className="gb-shell" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: '#fff', borderRadius: '0 0 24px 24px', padding: 'calc(14px + env(safe-area-inset-top)) 18px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => router.back()} aria-label="Back" style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--gb-line)', background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <MS name="arrow_back" size={22} color="var(--gb-ink)" />
        </button>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--gb-text-strong)' }}>Select your table</div>
      </div>

      <div style={{ padding: '18px 16px 0', flex: 1 }}>
        <div style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600, marginBottom: 14 }}>
          The number is printed on your table{current ? `. You are at Table ${current}.` : '.'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {Array.from({ length: TABLE_COUNT }, (_, i) => String(i + 1)).map((n) => {
            const on = selected === n;
            return (
              <button
                key={n}
                onClick={() => setSelected(n)}
                aria-pressed={on}
                style={{
                  aspectRatio: '1 / 0.8', borderRadius: 16, cursor: 'pointer', fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums',
                  border: on ? '2px solid var(--gb-primary)' : '1px solid var(--gb-line-3)',
                  background: on ? 'var(--gb-primary-pale)' : '#fff',
                  color: on ? 'var(--gb-primary)' : 'var(--gb-text)',
                  boxShadow: on ? 'none' : '0 6px 14px -10px rgba(15,23,42,.3)',
                }}
              >
                {n.padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'sticky', bottom: 0, padding: '14px 16px calc(16px + env(safe-area-inset-bottom))', background: 'linear-gradient(180deg, rgba(248,250,252,0) 0%, var(--gb-surface) 30%)' }}>
        <button
          onClick={confirm}
          disabled={!selected}
          style={{ width: '100%', border: 'none', borderRadius: 18, padding: '16px 20px', fontSize: 16, fontWeight: 800, color: '#fff', background: selected ? 'var(--gb-primary)' : 'var(--gb-muted-3)', cursor: selected ? 'pointer' : 'not-allowed' }}
        >
          {selected ? `Continue to Table ${selected}` : 'Pick a table'}
        </button>
      </div>
    </div>
  );
}
