'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Yearly reminder of the Terms and Privacy Policy (IT Intermediary Rules 3(1)(f)).
 * Shown to a signed-in customer whose last acknowledgement is missing or over a year old;
 * "Got it" records the date on the account (policy_ack_at), which is the evidence it was sent.
 */
export function PolicyReminder() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/proxy/grabit/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { type?: string; policy_ack_at?: string | null } | null) => {
        if (cancelled || !me || me.type !== 'customer') return;
        const last = me.policy_ack_at ? Date.parse(me.policy_ack_at) : NaN;
        if (Number.isNaN(last) || Date.now() - last > YEAR_MS) setShow(true);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!show) return null;

  const ack = () => {
    setShow(false);
    fetch('/api/proxy/grabit/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ policy_ack: true }),
    }).catch(() => {});
  };

  const link: React.CSSProperties = { color: 'inherit', fontWeight: 700, textDecoration: 'underline' };

  return (
    <div
      role="status"
      style={{
        position: 'fixed', left: 16, right: 16, top: 'calc(12px + env(safe-area-inset-top))',
        zIndex: 999, maxWidth: 520, margin: '0 auto', background: '#1A1311', color: '#fff',
        borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12,
        boxShadow: '0 14px 32px -12px rgba(0,0,0,.4)',
      }}
    >
      <p style={{ flex: 1, margin: 0, fontSize: 13, lineHeight: 1.45 }}>
        A reminder of our <Link href="/terms" style={link}>Terms</Link> and{' '}
        <Link href="/privacy" style={link}>Privacy Policy</Link>, which explain how Grabbit works
        and how we use your data.
      </p>
      <button
        onClick={ack}
        style={{ flexShrink: 0, minHeight: 40, padding: '0 16px', borderRadius: 10, border: 'none', background: '#fff', color: '#1A1311', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
      >
        Got it
      </button>
    </div>
  );
}
