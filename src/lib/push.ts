/** Shared by RegisterServiceWorker (silent re-sync) and EnablePushPrompt (first ask). */

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    // iOS Safari's legacy flag - matchMedia alone doesn't cover it on older iOS.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/**
 * Subscribes (or reuses the existing subscription - the browser returns the same
 * one for an unchanged applicationServerKey, so this is safe to call every
 * session) and syncs it to the backend. Silent no-op if VAPID isn't configured
 * or Push isn't supported - callers don't need to check either first.
 */
export async function subscribeToPush(registration: ServiceWorkerRegistration): Promise<void> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publicKey || !('pushManager' in registration)) return;

  const sub = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    // BufferSource: TS's dom lib types this stricter than what a plain Uint8Array
    // actually satisfies at runtime (ArrayBuffer vs. the wider ArrayBufferLike).
    applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
  });

  await fetch('/api/proxy/grabit/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub.toJSON()),
  });
}
