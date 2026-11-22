'use client';

import { useEffect, useState } from 'react';
import { MS } from '@/components/gb/kit';
import type { GrabbitCafe } from '@/types/grabbit';

/**
 * Free Wi-Fi for dine-in guests. Fetched client-side only (and only rendered when the
 * visitor has a table) so the password never lands in the indexed server HTML.
 */
export function useCafeWifi(slug: string) {
  const [wifi, setWifi] = useState<{ ssid: string; password: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/proxy/grabit/menu/${slug}`)
      .then(r => (r.ok ? r.json() : null))
      .then((d: { cafe?: Pick<GrabbitCafe, 'wifi_ssid' | 'wifi_password'> } | null) => {
        const ssid = d?.cafe?.wifi_ssid?.trim();
        if (live && ssid) setWifi({ ssid, password: d?.cafe?.wifi_password?.trim() || null });
      })
      .catch(() => { /* no Wi-Fi */ });
    return () => { live = false; };
  }, [slug]);
  return wifi;
}

export function WifiCard({ slug }: { slug: string }) {
  const wifi = useCafeWifi(slug);
  const [copied, setCopied] = useState(false);

  if (!wifi) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(wifi!.password!);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable: the password is shown, long-press to copy */ }
  }

  return (
    <div style={{ margin: '12px 16px', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12, background: '#fff', border: '1px solid var(--gb-line, #E2E8F0)', borderRadius: 'var(--gb-r-sm)', boxShadow: 'var(--gb-elev-1)' }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center', flex: 'none' }}>
        <MS name="wifi" size={22} color="var(--gb-primary)" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--gb-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Free Wi-Fi</div>
        <div style={{ fontSize: 14.5, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{wifi.ssid}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gb-muted)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', overflowWrap: 'anywhere' }}>
          {wifi.password ?? 'Open network'}
        </div>
      </div>
      {wifi.password && (
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? 'Password copied' : 'Copy password'}
          style={{ flex: 'none', minWidth: 44, minHeight: 44, padding: '0 14px', borderRadius: 'var(--gb-r-xs)', border: '1.5px solid var(--gb-primary)', background: 'transparent', color: 'var(--gb-primary)', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
        >
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}
    </div>
  );
}
