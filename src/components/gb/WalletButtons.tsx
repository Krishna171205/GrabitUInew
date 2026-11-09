'use client';

import { useEffect, useState } from 'react';
import { walletOptions, type WalletKind, type WalletStatus } from '@/lib/walletPass';

// One status fetch per page load, shared by every button on it.
let statusPromise: Promise<WalletStatus | null> | null = null;
function loadStatus(): Promise<WalletStatus | null> {
  statusPromise ??= fetch('/api/proxy/grabit/wallet/passes/status', { headers: { 'x-grabbit-actor': 'customer' } })
    .then((r) => (r.ok ? (r.json() as Promise<WalletStatus>) : null))
    .catch(() => null);
  return statusPromise;
}

const LABEL: Record<WalletKind, string> = { google: 'Add to Google Wallet', apple: 'Add to Apple Wallet' };

/**
 * "Add to Google Wallet" / "Add to Apple Wallet" for a cafe's stamp card. Renders nothing until the
 * API reports the wallet as configured, and only the button that fits the device.
 * TODO: swap the text pills for the official badge SVGs once Sahil downloads them from the Google
 * Wallet and Apple Wallet brand pages (their terms forbid redrawing the badges).
 */
export function WalletButtons({ slug }: { slug: string }) {
  const [kinds, setKinds] = useState<WalletKind[]>([]);
  const [busy, setBusy] = useState<WalletKind | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadStatus().then((s) => { if (alive) setKinds(walletOptions(navigator.userAgent, s)); });
    return () => { alive = false; };
  }, []);

  if (kinds.length === 0) return null;

  async function add(kind: WalletKind) {
    setBusy(kind);
    setFailed(false);
    try {
      const r = await fetch(`/api/proxy/grabit/wallet/${encodeURIComponent(slug)}/${kind === 'google' ? 'google' : 'apple/link'}`,
        { headers: { 'x-grabbit-actor': 'customer' } });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      // The .pkpass is binary, which the JSON/text proxy would corrupt, so the browser fetches it from the API itself.
      window.location.href = kind === 'google' ? d.url : `${process.env.NEXT_PUBLIC_API_URL}${d.path}`;
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ marginTop: 14 }}>
      {kinds.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => add(k)}
          disabled={busy !== null}
          aria-label={`${LABEL[k]}: stamp card`}
          style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44,
            padding: '0 18px', borderRadius: 'var(--gb-r-md)', border: 'none', cursor: 'pointer',
            background: '#000', color: '#fff', fontSize: 14, fontWeight: 700, opacity: busy ? 0.6 : 1,
          }}
        >
          {busy === k ? 'Opening…' : LABEL[k]}
        </button>
      ))}
      {failed && <div role="alert" style={{ fontSize: 12, color: 'var(--gb-danger, #B3261E)', marginTop: 6 }}>Could not add the card just now. Try again.</div>}
    </div>
  );
}
