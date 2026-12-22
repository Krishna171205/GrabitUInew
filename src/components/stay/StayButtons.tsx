'use client';

import { useEffect, useRef, useState } from 'react';
import { StayIcon } from './StayIcon';
import s from './stay.module.css';

/** true for two seconds after flash(), for a "Copied" that goes back by itself. */
function useFlash(): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [
    on,
    () => {
      setOn(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setOn(false), 2000);
    },
  ];
}

/**
 * The phone's own share sheet; where there is none, the link goes to the clipboard.
 * `round` is the white circle that sits on the photos.
 */
export function ShareButton({ title, round = false }: { title: string; round?: boolean }) {
  const [copied, flash] = useFlash();
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Closed without sharing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      flash();
    } catch {
      // No clipboard either: nothing more to do.
    }
  }
  const label = copied ? 'Link copied' : 'Share';
  if (round)
    return (
      <button type="button" className={s.round} onClick={share} aria-label={label} title={label}>
        <StayIcon name={copied ? 'check' : 'share'} />
      </button>
    );
  return (
    <button type="button" className={s.share} onClick={share}>
      <StayIcon name={copied ? 'check' : 'share'} />
      <span aria-live="polite">{label}</span>
    </button>
  );
}

export function CopyButton({ text, label, className }: { text: string; label: string; className: string }) {
  const [copied, flash] = useFlash();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      flash();
    } catch {
      // Clipboard blocked: the text is on screen to copy by hand.
    }
  }
  return (
    <button type="button" className={className} onClick={copy}>
      <StayIcon name={copied ? 'check' : 'copy'} />
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
}
