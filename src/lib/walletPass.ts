/** Which "add to wallet" buttons to offer: a phone gets its own wallet, desktop gets Google's. */
export type WalletStatus = { google: boolean; apple: boolean };
export type WalletKind = 'google' | 'apple';

export function walletOptions(userAgent: string, status: WalletStatus | null): WalletKind[] {
  if (!status) return [];
  const ios = /iPhone|iPad|iPod/i.test(userAgent);
  if (ios) return status.apple ? ['apple'] : status.google ? ['google'] : [];
  return status.google ? ['google'] : [];
}
