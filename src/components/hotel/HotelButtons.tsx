'use client';

import { useEffect, useRef, useState } from 'react';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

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

/** The phone's own share sheet; where there is none, the link goes to the clipboard. */
export function ShareButton({ title }: { title: string }) {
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
  const label = copied ? 'Link copied' : 'Share this guide';
  return (
    <button type="button" className={s.round} onClick={share} aria-label={label} title={label}>
      <HotelIcon name={copied ? 'check' : 'share'} />
    </button>
  );
}

/** Copies a Wi-Fi name, password or address; the text stays on screen to copy by hand. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, flash] = useFlash();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      flash();
    } catch {
      // Clipboard blocked: the text is on screen.
    }
  }
  return (
    <button type="button" className={s.copy} onClick={copy}>
      <HotelIcon name={copied ? 'check' : 'copy'} />
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
}
