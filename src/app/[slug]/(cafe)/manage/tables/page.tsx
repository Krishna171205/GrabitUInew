'use client';
/** Printable QR codes, one per table. Each points at /{slug}?table=N, which opens the dine-in
 *  landing screen for that table. */
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import { StaffChrome, Button } from '@/components/ui/kit';

const COUNT_KEY = 'grabbit_table_qr_count';

export default function TableQrPage() {
  const { slug } = useParams<{ slug: string }>();
  const [count, setCount] = useState(10);
  const [origin, setOrigin] = useState('');
  const [codes, setCodes] = useState<Record<number, string>>({});

  useEffect(() => {
    setOrigin(window.location.origin);
    try {
      const saved = Number(localStorage.getItem(COUNT_KEY));
      if (saved >= 1 && saved <= 100) setCount(saved);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!origin) return;
    let live = true;
    Promise.all(
      Array.from({ length: count }, (_, i) => i + 1).map(async (n) => {
        const url = `${origin}/${slug}?table=${n}`;
        return [n, await QRCode.toDataURL(url, { margin: 1, width: 360, errorCorrectionLevel: 'M' })] as const;
      }),
    ).then((pairs) => { if (live) setCodes(Object.fromEntries(pairs)); });
    return () => { live = false; };
  }, [origin, slug, count]);

  function changeCount(v: number) {
    const n = Math.max(1, Math.min(100, Math.floor(v) || 1));
    setCount(n);
    try { localStorage.setItem(COUNT_KEY, String(n)); } catch { /* ignore */ }
  }

  return (
    <StaffChrome slug={slug} active="tables" title="Table QR codes" sub="Print one per table. Customers scan to order from their seat.">
      <style>{`@media print { .gb-staff-tabs, nav, .no-print { display: none !important; } .qr-sheet { break-inside: avoid; } }`}</style>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px 40px' }}>
        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600 }}>
            Number of tables
            <input
              type="number" min={1} max={100} value={count}
              onChange={(e) => changeCount(Number(e.target.value))}
              style={{ width: 80, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--hairline-strong)', fontSize: 15 }}
            />
          </label>
          <Button onClick={() => window.print()}>Print QR codes</Button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
            <div key={n} className="qr-sheet" style={{ background: '#fff', border: '1px solid var(--hairline-strong)', borderRadius: 18, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--muted)' }}>SCAN TO ORDER</div>
              {codes[n]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={codes[n]} alt={`QR code for table ${n}`} style={{ width: '100%', maxWidth: 190, margin: '8px auto 4px', display: 'block' }} />
                : <div style={{ height: 190 }} />}
              <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>Table {String(n).padStart(2, '0')}</div>
            </div>
          ))}
        </div>
      </div>
    </StaffChrome>
  );
}
