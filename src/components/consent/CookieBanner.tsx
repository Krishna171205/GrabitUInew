'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { OPEN_SETTINGS_EVENT, openCookieSettings, readConsent, saveConsent, type AnalyticsChoice } from '@/lib/consent';

/** Asks once for analytics consent; reopened from any "Cookie settings" link. */
export function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (readConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  if (!open) return null;

  const choose = (c: AnalyticsChoice) => {
    setOpen(false);
    saveConsent(c);
  };

  const btn: React.CSSProperties = {
    minHeight: 36, padding: '0 14px', borderRadius: 10, fontSize: 13, fontWeight: 800,
    cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie settings"
      style={{
        position: 'fixed', left: 12, right: 12, bottom: 'calc(12px + env(safe-area-inset-bottom))',
        zIndex: 1000, maxWidth: 440, margin: '0 auto', background: '#fff', color: '#1A1311',
        border: '1px solid rgba(0,0,0,.08)', borderRadius: 14, padding: '10px 12px',
        boxShadow: '0 12px 28px -12px rgba(0,0,0,.25)',
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px',
      }}
    >
      <p style={{ flex: '1 1 200px', margin: 0, fontSize: 12, lineHeight: 1.4, color: '#5C5148' }}>
        We use analytics cookies to improve Grabbit, only if you allow.{' '}
        <Link href="/privacy" style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>Privacy</Link>
      </p>
      <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
        <button
          onClick={() => choose('essential')}
          style={{ ...btn, background: '#fff', color: '#1A1311', border: '1px solid #CFC6BC' }}
        >
          Essential only
        </button>
        <button
          onClick={() => choose('all')}
          style={{ ...btn, background: 'var(--gb-primary, #0055D4)', color: '#fff', border: 'none' }}
        >
          Accept
        </button>
      </div>
    </div>
  );
}

/** Footer/settings link that reopens the banner. */
export function CookieSettingsLink({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className={className}
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', textAlign: 'left', ...style }}
    >
      Cookie settings
    </button>
  );
}
