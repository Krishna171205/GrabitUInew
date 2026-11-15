/**
 * Cookie consent for analytics (Google Analytics via GTM, Microsoft Clarity).
 * Essential storage (login, area, cart) needs no consent; analytics does (DPDP Act s.6),
 * and the choice must be as easy to withdraw as to give, hence openCookieSettings().
 * Stored per browser: a cookie choice belongs to the device, not the account.
 */
export type AnalyticsChoice = 'all' | 'essential';

const KEY = 'gb_cookie_consent';
export const CONSENT_EVENT = 'gb:consent';
export const OPEN_SETTINGS_EVENT = 'gb:cookie-settings';

export function readConsent(): AnalyticsChoice | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'all' || v === 'essential' ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: AnalyticsChoice) {
  const before = readConsent();
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {}
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
  // Scripts already running cannot be unloaded; a reload is the reliable way to stop them.
  if (before === 'all' && choice === 'essential') window.location.reload();
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
