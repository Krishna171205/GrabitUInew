/**
 * The cafe's wallet rules and whether a wallet can pay for an order. The server decides for
 * real (WalletService.debitForOrder); this mirrors it so checkout can say why a wallet can't
 * pay before the customer presses the button, instead of after.
 */
export interface CafeWalletConfig {
  enabled: boolean;
  slabs: { amount_paise: number; bonus_paise: number }[];
  bonus_expiry_days: number | null;
  paid_expiry_days: number | null;
  min_order_paise: number;
  bonus_max_pct: number;
  streak_bonus_paise: number;
  referral_bonus_paise: number;
}

export interface WalletBalances {
  base_balance_paise: number;
  bonus_balance_paise: number;
  base_expires_at?: string | null;
  bonus_expires_at?: string | null;
}

export type WalletCover =
  | { ok: true; basePaise: number; bonusPaise: number }
  | { ok: false; reason: string };

const rupees = (paise: number) => `₹${Math.ceil(paise / 100).toLocaleString('en-IN')}`;
const live = (at: string | null | undefined, now: number) => !at || Date.parse(at) > now;

/** What the wallet would take for an order of `payablePaise`, or why it can't pay. */
export function walletCovers(
  cfg: CafeWalletConfig | null | undefined,
  bal: WalletBalances | null | undefined,
  payablePaise: number,
  now: number = Date.now(),
): WalletCover {
  if (!cfg?.enabled || !bal) return { ok: false, reason: 'Wallet is not available here' };
  if (payablePaise <= 0) return { ok: false, reason: 'Nothing to pay' };
  if (payablePaise < cfg.min_order_paise) {
    return { ok: false, reason: `Wallet works on orders of ${rupees(cfg.min_order_paise)} or more` };
  }
  // An expired balance is gone; the server zeroes it, so never count it here.
  const base = live(bal.base_expires_at, now) ? bal.base_balance_paise : 0;
  const bonus = live(bal.bonus_expires_at, now) ? bal.bonus_balance_paise : 0;
  const bonusCap = Math.floor((payablePaise * cfg.bonus_max_pct) / 100);
  const bonusPaise = Math.min(bonus, bonusCap, payablePaise);
  const basePaise = payablePaise - bonusPaise;
  if (basePaise > base) return { ok: false, reason: `Add ${rupees(basePaise - base)} more to your wallet to pay this` };
  return { ok: true, basePaise, bonusPaise };
}

/** "Get ₹2,500 to spend" for a recharge slab. */
export function slabTotalPaise(s: { amount_paise: number; bonus_paise: number }): number {
  return s.amount_paise + s.bonus_paise;
}
