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
