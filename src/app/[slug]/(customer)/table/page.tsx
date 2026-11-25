'use client';
/** Where "Dine in" and "Wrong table?" lead. There is no table picker on purpose: the table comes
 *  from the QR or NFC tag on it, whose link carries a code the server checks, so nobody can order
 *  to (or call staff to) a table they are not sitting at. */
import { useParams, useRouter } from 'next/navigation';
import { MS } from '@/components/gb/kit';
import { useCafePath } from '@/lib/skinContext';
import { setTableVisit } from '@/lib/dinein';

export default function ScanTablePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const cafePath = useCafePath(slug);

  return (
    <div className="gb-shell" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: '#fff', borderRadius: '0 0 24px 24px', padding: 'calc(14px + env(safe-area-inset-top)) 18px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => router.back()} aria-label="Back" style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--gb-line)', background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <MS name="arrow_back" size={22} color="var(--gb-ink)" />
        </button>
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--gb-text-strong)' }}>Order from your table</div>
      </div>

      <div style={{ padding: '40px 24px 0', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
        <div style={{ width: 84, height: 84, borderRadius: 24, background: 'var(--gb-primary-pale)', display: 'grid', placeItems: 'center' }}>
          <MS name="qr_code" size={42} color="var(--gb-primary)" />
        </div>
        <div className="gb-serif" style={{ fontSize: 24, fontWeight: 500, color: 'var(--gb-text-strong)' }}>Scan the tag on your table</div>
        <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 600, lineHeight: 1.45, maxWidth: 320 }}>
          Point your camera at the QR code on your table, or tap your phone on its tag. Your order then goes straight to that table.
        </div>
        <div style={{ fontSize: 13, color: 'var(--gb-muted)', fontWeight: 500, maxWidth: 320 }}>
          No tag on your table? Ask a member of staff.
        </div>
      </div>

      <div style={{ position: 'sticky', bottom: 0, padding: '14px 16px calc(16px + env(safe-area-inset-bottom))' }}>
        <button
          onClick={() => { setTableVisit(null); router.replace(cafePath('')); }}
          style={{ width: '100%', border: '1px solid var(--gb-line-3)', borderRadius: 18, padding: '16px 20px', fontSize: 16, fontWeight: 800, color: 'var(--gb-text)', background: '#fff', cursor: 'pointer' }}
        >
          Order for pickup instead
        </button>
      </div>
    </div>
  );
}
