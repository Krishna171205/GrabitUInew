/** Wire shape of GET /api/grabit/loyalty?cafeId=... (preorderservice's global Jackson
 *  config is snake_case, so this matches OmegaLoyaltyClient.Balance's fields as-sent,
 *  not as named in the Java record). */
export interface LoyaltyBalance {
  active: boolean;
  earn_pct: number;
  redeem_value_per_point: number;
  min_points_to_redeem: number;
  min_order_value_to_redeem: number;
  max_redeem_pct: number;
  points: number;
  lifetime_pts: number;
}

/** Wire shape of GET /api/grabit/loyalty/history?cafeId=... (snake_case, same reason as above). */
export interface LoyaltyHistory {
  active: boolean;
  redeem_value_per_point: number;
  expiry_days: number | null;
  points: number;
  collected: number;
  used: number;
  /** Soonest-expiring unspent coins (summed over that day). Null when nothing will lapse. */
  expiring_soon: { points: number; at: string } | null;
  transactions: { id: number; kind: 'earn' | 'redeem' | 'adjust' | 'expiry'; points: number; created_at: string; note: string | null }[];
}

export type StampRewardType = 'free_item' | 'flat_off' | 'coins';
export interface StampTier { stamps: number; reward_label: string; reward_type: StampRewardType; value: number }

/** Wire shape of GET /api/grabit/loyalty/stamps?cafeId=... : the cafe's stamp card and where this
 *  customer is on it. `stamps` counts the current card (1..card_size), `lifetime_stamps` all of them. */
export interface StampStatus {
  active: boolean;
  tiers: StampTier[];
  card_size: number;
  stamps: number;
  lifetime_stamps: number;
  stamped_today: boolean;
  next: StampTier | null;
}

/** "3 more stamps → free cookie", or a reached line when the card is sitting on a tier. Null when there is nothing to say. */
export function stampProgressLine(s: StampStatus | null | undefined): string | null {
  if (!s?.active || !s.next) return null;
  const left = s.next.stamps - s.stamps;
  if (left === 0) return `${s.next.stamps} stamps reached: ${s.next.reward_label.toLowerCase()}`;
  // next wraps to the first tier once the card is full, so a negative gap means a fresh card.
  if (left < 0) return `${s.next.stamps} stamps → ${s.next.reward_label.toLowerCase()}`;
  return `${left} more ${left === 1 ? 'stamp' : 'stamps'} → ${s.next.reward_label.toLowerCase()}`;
}
