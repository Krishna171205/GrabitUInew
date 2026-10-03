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
