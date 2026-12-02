import { describe, expect, it } from 'vitest';
import { walletCovers, type CafeWalletConfig } from './wallet';

const cfg: CafeWalletConfig = {
  enabled: true,
  slabs: [{ amount_paise: 200000, bonus_paise: 50000 }],
  bonus_expiry_days: 90,
  paid_expiry_days: 365,
  min_order_paise: 20000,
  bonus_max_pct: 50,
  streak_bonus_paise: 0,
  referral_bonus_paise: 0,
};
const bal = { base_balance_paise: 100000, bonus_balance_paise: 25000 };

describe('walletCovers', () => {
  it('spends bonus first, up to its share of the order', () => {
    expect(walletCovers(cfg, bal, 40000)).toEqual({ ok: true, bonusPaise: 20000, basePaise: 20000 });
  });

  it('refuses an order below the cafe minimum, and says the minimum', () => {
    const r = walletCovers(cfg, bal, 15000);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toContain('₹200');
  });

  it('says how much more to add when the balance is short', () => {
    const r = walletCovers(cfg, bal, 500000);
    expect(!r.ok && r.reason).toContain('Add');
  });

  it('does not count a bonus that has expired', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect(walletCovers(cfg, { ...bal, bonus_expires_at: past }, 40000)).toEqual({ ok: true, bonusPaise: 0, basePaise: 40000 });
  });

  it('is off when the cafe has not enabled the wallet', () => {
    expect(walletCovers({ ...cfg, enabled: false }, bal, 40000).ok).toBe(false);
  });
});
