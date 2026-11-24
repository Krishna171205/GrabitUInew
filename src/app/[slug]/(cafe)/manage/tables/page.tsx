'use client';
/** Printable QR codes and NFC links, one per table. Each points at /{slug}?t=<code>: the server
 *  mints the code per table and checks it on every order and staff call, so editing the link
 *  cannot reach another table. Codes never change, so a reprint matches the tag already out. */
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
  const [links, setLinks] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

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
    (async () => {
      const res = await fetch(`/api/proxy/grabit/tables/links?count=${count}`);
      if (!res.ok) throw new Error(String(res.status));
      const rows: { table_number: number; code: string }[] = await res.json();
      const urls = Object.fromEntries(rows.map((r) => [r.table_number, `${origin}/${slug}?t=${encodeURIComponent(r.code)}`]));
      const pairs = await Promise.all(rows.map(async (r) =>
        [r.table_number, await QRCode.toDataURL(urls[r.table_number], { margin: 1, width: 360, errorCorrectionLevel: 'M' })] as const));
      if (live) { setLinks(urls); setCodes(Object.fromEntries(pairs)); setError(null); }
    })().catch(() => { if (live) setError('Could not load table links. Sign in again and reload.'); });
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
        <p className="no-print" style={{ fontSize: 13.5, color: 'var(--muted)', margin: '-8px 0 20px', lineHeight: 1.45 }}>
          Each table has its own secure link, so customers can only order to the table they are at.
          Writing NFC tags? Copy the link under each table into your NFC app.
        </p>
        {error && <p className="no-print" style={{ color: 'var(--danger, #B42318)', fontWeight: 600 }}>{error}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
            <div key={n} className="qr-sheet" style={{ background: '#fff', border: '1px solid var(--hairline-strong)', borderRadius: 18, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--muted)' }}>SCAN TO ORDER</div>
              {codes[n]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={codes[n]} alt={`QR code for table ${n}`} style={{ width: '100%', maxWidth: 190, margin: '8px auto 4px', display: 'block' }} />
                : <div style={{ height: 190 }} />}
              <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>Table {String(n).padStart(2, '0')}</div>
              {links[n] && (
                <button
                  type="button"
                  className="no-print"
                  onClick={() => navigator.clipboard?.writeText(links[n])}
                  title="Copy link for an NFC tag"
                  style={{ marginTop: 8, width: '100%', fontSize: 11, color: 'var(--muted)', background: 'none', border: '1px dashed var(--hairline-strong)', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', overflowWrap: 'anywhere' }}
                >
                  {links[n]}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </StaffChrome>
  );
}
