import type { GrabbitOrderWithItems } from '@gradient365/gradient-commons';

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface BillTotals {
  /** The cafe charges GST, so the bill shows the split instead of a plain subtotal. */
  taxed: boolean;
  foodTotal: number;
  taxable: number;
  cgst: number;
  sgst: number;
  /** Half the GST rate, as printed next to CGST and SGST ("2.5"). */
  halfPct: string;
  deliveryCharge: number;
}

/**
 * What the bill says the money was made of. Shared by the on-screen bill and the PDF so
 * the two can never disagree, and both match the POS bill (omegaservice ReceiptController).
 *
 * On a delivery order the total carries the ride as well as the food. The cafe's GST rate
 * belongs to what it cooked, so the tax is carved out of the food alone and the delivery
 * charge is its own line: billing it at the food rate overstated the customer's CGST and
 * SGST, and leaving it out meant the item rows did not add up to the total.
 *
 * The price already contains the GST, so the bill shows the value it was carved out of and
 * the two halves, with the odd paisa going to SGST, same as the POS.
 */
export function billTotals(order: GrabbitOrderWithItems): BillTotals {
  const gstRate = Number(order.cafe_gst_rate ?? 0);
  const deliveryCharge = Number(order.delivery?.charge ?? 0);
  const foodTotal = round2(order.total_amount - deliveryCharge);
  const taxable = gstRate > 0 ? round2(foodTotal / (1 + gstRate / 100)) : foodTotal;
  const gst = round2(foodTotal - taxable);
  const cgst = Math.floor((gst / 2) * 100) / 100;
  return {
    taxed: gstRate > 0,
    foodTotal,
    taxable,
    cgst,
    sgst: round2(gst - cgst),
    halfPct: String(Math.round((gstRate / 2) * 100) / 100),
    deliveryCharge,
  };
}
