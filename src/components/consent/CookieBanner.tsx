'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { OPEN_SETTINGS_EVENT, openCookieSettings, readConsent, saveConsent, type AnalyticsChoice } from '@/lib/consent';

/** Asks once for analytics consent; reopened from any "Cookie settings" link. */
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  // 'in' once mounted (drives the enter transition), 'out' while it animates away.
  const [phase, setPhase] = useState<'start' | 'in' | 'out'>('start');

  useEffect(() => {
    if (readConsent() === null) setOpen(true);
    const reopen = () => { setPhase('start'); setOpen(true); };
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (!open || phase !== 'start') return;
    const id = requestAnimationFrame(() => setPhase('in'));
    return () => cancelAnimationFrame(id);
  }, [open, phase]);

  if (!open) return null;

  const choose = (c: AnalyticsChoice) => {
    setPhase('out');
    // Exit is quicker than the entrance; save once it is gone (choosing Essential after
    // Accept reloads the page, which should not cut the animation short).
    window.setTimeout(() => { setOpen(false); saveConsent(c); }, 160);
  };

  return (
    <div role="dialog" aria-label="Cookie settings" aria-live="polite" className="gb-consent" data-phase={phase}>
      <div className="gb-consent-title">Cookies on Grabbit</div>
      <p className="gb-consent-text">
        We use essential cookies to run the site. With your OK, we also use analytics to see what
        to improve. <Link href="/privacy">Privacy Policy</Link>
      </p>
      <div className="gb-consent-actions">
        <button type="button" className="gb-consent-btn" onClick={() => choose('essential')}>Essential only</button>
        <button type="button" className="gb-consent-btn gb-consent-btn-primary" onClick={() => choose('all')}>Accept all</button>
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
