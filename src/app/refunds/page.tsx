import type { Metadata } from 'next';
import LegalLayout from '@/components/LegalLayout';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Refunds & Cancellations · Grabbit | LetsGrabbit',
  description: 'When Grabbit (LetsGrabbit) orders can be refunded, and why a paid pre-order cannot be cancelled.',
  keywords: ['grabbit refunds', 'lets grabbit refund', 'cafe pre-order refund', 'grabbit cancellation'],
  openGraph: {
    title: 'Refunds & Cancellations · Grabbit | LetsGrabbit',
    description: 'When Grabbit orders can be refunded, and why a paid pre-order cannot be cancelled.',
    url: `${SITE_URL}/refunds`,
    siteName: 'Grabbit',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Refunds & Cancellations · Grabbit | LetsGrabbit',
    description: 'When Grabbit orders can be refunded, and why a paid pre-order cannot be cancelled.',
  },
  alternates: { canonical: `${SITE_URL}/refunds` },
  robots: { index: true, follow: true },
};

const EMAIL = 'support@letsgrabbit.com';

export default function RefundsPage() {
  return (
    <LegalLayout title="Refunds & Cancellations" updated="14 November 2026">
      <p>
        This policy explains when you can cancel a Grabbit order and how refunds work. Grabbit is
        operated by <strong>Unified Nexgrade Private Limited</strong>. It applies to orders for
        pickup and to orders for service at your table in the cafe. All amounts are in Indian
        Rupees (INR / &#8377;).
      </p>

      <h2>Cancelling an order</h2>
      <p>
        Once your payment goes through, the order is confirmed and sent straight to the cafe&apos;s
        counter, and <strong>it can no longer be cancelled</strong>. Cafes start work against
        confirmed orders, which is what makes your pickup slot possible. Please check your items and
        pickup slot before paying.
      </p>
      <p>
        Orders marked <strong>pay at counter</strong> are not charged online. If you no longer want
        one, simply do not collect it; no payment is taken.
      </p>

      <h2>Automatic full refunds</h2>
      <p>You get a full refund, automatically, when the problem is not on your side:</p>
      <ul>
        <li>The cafe cancels or rejects your order.</li>
        <li>The cafe cannot fulfil the order, or closes before your pickup slot.</li>
        <li>Your payment was charged but the order was not confirmed because of a technical error.</li>
      </ul>

      <h2>Problems with your food</h2>
      <p>
        If an item is wrong, missing, spilled or damaged, or you have a food safety concern, tell us
        within <strong>2 hours of collecting your order</strong>. Email{' '}
        <a href={`mailto:${EMAIL}?subject=Order%20problem`}>{EMAIL}</a> with your order ID, what went
        wrong and, where you can, a photo. You can also tell the cafe staff at the counter.
      </p>
      <p>
        We check every report with the cafe. Where the problem is confirmed, you get a refund for the
        affected items, or a replacement if you prefer and the cafe can make one. Reports made after
        2 hours are still reviewed, but we may not be able to verify them.
      </p>

      <h2>What a refund includes</h2>
      <ul>
        <li>A full refund returns the whole amount you paid, including any packaging charges.</li>
        <li>A refund for some items returns the amount paid for those items.</li>
        <li>Grabbit Coins you used on a refunded order are restored to your coins balance at that cafe.</li>
      </ul>

      <h2>Refund method and timeline</h2>
      <p>
        Refunds are credited to your original payment method (UPI, card, net banking or wallet)
        through our payment partners, Cashfree Payments or Razorpay. Approved refunds are initiated
        within <strong>24 hours</strong> and usually reach your account within{' '}
        <strong>5 to 7 business days</strong>, depending on your bank or UPI provider.
      </p>

      <h2>When no refund is due</h2>
      <ul>
        <li>Change of mind after payment.</li>
        <li>Not collecting a prepared order within 30 minutes after the end of the pickup slot.</li>
        <li>Choosing the wrong item or the wrong pickup slot.</li>
      </ul>

      <h2>Need help?</h2>
      <p>
        If a refund has not reached you in time, or you disagree with a decision, email{' '}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a> with your order ID. Please contact us before raising
        a dispute with your bank; we can usually sort it out faster. If you are still not satisfied,
        you can contact our Grievance Officer, whose details are on our{' '}
        <a href="/contact">Contact Us</a> page. We acknowledge complaints within 48 hours and resolve
        them within one month.
      </p>
    </LegalLayout>
  );
}
