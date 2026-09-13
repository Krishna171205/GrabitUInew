'use client';
/**
 * The one piece of this that needs a real tap: Safari (unlike Chrome) only
 * honours Notification.requestPermission() from an actual user gesture, so this
 * cannot be requested automatically from an effect the way registration is.
 *
 * Shown once, only to someone who has actually installed the app (Push on iOS
 * only works for a home-screen install anyway, so asking a plain browser tab
 * visitor would be a permission prompt for a feature they can't use).
 */
import { useEffect, useState } from 'react';
import { isStandalone, subscribeToPush } from '@/lib/push';

const DISMISSED_KEY = 'grabbit_push_prompt_dismissed';

export function EnablePushPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) return;
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (!isStandalone()) return;
    if (Notification.permission !== 'default') return;
    try {
      if (localStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      return;
    }
    setVisible(true);
  }, []);

  function dismiss() {
    setVisible(false);
    try { localStorage.setItem(DISMISSED_KEY, '1'); } catch {}
  }

  async function enable() {
    dismiss();
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;
    const reg = await navigator.serviceWorker.ready;
    await subscribeToPush(reg).catch(() => {});
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      style={{
        position: 'fixed', left: 12, right: 12, bottom: 12, zIndex: 300,
        maxWidth: 420, margin: '0 auto',
        background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 16,
        padding: 14, boxShadow: 'var(--gb-shadow-pop)',
        display: 'flex', gap: 10, alignItems: 'center',
      }}
    >
      <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--gb-text)' }}>
        Get notified the moment we ship something new.
      </div>
      <button
        onClick={dismiss}
        style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-muted)', padding: '8px 10px', background: 'none', border: 'none' }}
      >
        Not now
      </button>
      <button
        onClick={enable}
        style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-on-primary)', background: 'var(--gb-primary)', padding: '8px 14px', borderRadius: 10, border: 'none' }}
      >
        Enable
      </button>
    </div>
  );
}
