import type { Metadata } from 'next';
import LegalLayout from '@/components/LegalLayout';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Terms & Conditions · Grabbit | LetsGrabbit — Cafe Pre-order Platform',
  description: 'The terms governing your use of the Grabbit (LetsGrabbit) cafe pre-ordering platform in Delhi.',
  keywords: ['grabbit terms', 'lets grabbit terms', 'cafe app terms delhi', 'grabbit conditions'],
  openGraph: {
    title: 'Terms & Conditions · Grabbit | LetsGrabbit',
    description: 'The terms governing your use of the Grabbit cafe pre-ordering platform.',
    url: `${SITE_URL}/terms`,
    siteName: 'Grabbit',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms & Conditions · Grabbit | LetsGrabbit',
    description: 'The terms governing your use of the Grabbit cafe pre-ordering platform.',
  },
  alternates: { canonical: `${SITE_URL}/terms` },
  robots: { index: true, follow: true },
};

const EMAIL = 'support@letsgrabbit.com';

export default function TermsPage() {
  return (
    <LegalLayout title="Terms & Conditions" updated="14 November 2026">
      <p>
        These Terms &amp; Conditions (&quot;Terms&quot;) govern your use of Grabbit, the website at
        letsgrabbit.com and grabit365.com and the Grabbit apps (the &quot;Platform&quot;), operated
        by <strong>Unified Nexgrade Private Limited</strong> (CIN U63112HR2026PTC144729), registered
        office New Employees Colony, 1123 B/23, Gali no. 9, Jind, Haryana 126102 (&quot;Grabbit&quot;,
        &quot;we&quot;, &quot;us&quot;). By creating an account or placing an order you agree to these
        Terms, our <a href="/privacy">Privacy Policy</a> and our{' '}
        <a href="/refunds">Refunds &amp; Cancellations</a> policy, which form part of these Terms.
      </p>

      <h2>1. What Grabbit does</h2>
      <p>
        Grabbit lets you order food and beverages ahead from participating cafes, for pickup at a
        time slot you choose or for service at your table in the cafe. Each cafe (&quot;Merchant&quot;)
        is an independent business. The Merchant is the seller of the food and is responsible for
        preparing it, its quality and safety, and handing it over to you. Grabbit is an online
        marketplace: we list Merchants, pass your order to them, collect payment and handle support.
        We do not prepare, store or sell food ourselves.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You must be 18 or over to create an account and place orders.</li>
        <li>You log in with your mobile number, verified by OTP or WhatsApp. Keep your OTP to yourself. You are responsible for orders placed from your account.</li>
        <li>Give accurate details. Use one account per person.</li>
        <li>
          We may suspend or close an account that is used for fraud, abuse of offers or coins,
          payment chargebacks without cause, or abuse of cafe staff. Where we can, we will tell you
          why.
        </li>
      </ul>

      <h2>3. Orders and pricing</h2>
      <ul>
        <li>Prices are in Indian Rupees and include applicable taxes unless stated otherwise. The checkout screen shows the full break-up before you pay.</li>
        <li>Each Merchant sets its own menu, prices and availability, which may change. The price shown at checkout when you place the order is the price you pay.</li>
        <li>An order is confirmed only after successful payment, or after the Merchant accepts a pay-at-counter order. The Merchant may reject an order, for example if an item is unavailable. A paid order that is rejected is refunded in full.</li>
        <li>A paid order cannot be cancelled by you, because it goes to the Merchant immediately and they start preparing it. See our <a href="/refunds">Refunds &amp; Cancellations</a> policy for when a refund applies.</li>
        <li>
          Please collect your order within your chosen pickup slot. The Merchant holds a prepared
          order for <strong>30 minutes</strong> after the end of your pickup slot. Orders not
          collected within that time may be discarded, and no refund is due.
        </li>
      </ul>

      <h2>4. Food, allergens and safety</h2>
      <p>
        Item descriptions, ingredients, allergen information and veg or non-veg marking are provided
        by the Merchant. If you have an allergy or dietary need, check with the cafe before you
        order. Each Merchant holds its own FSSAI licence or registration, shown on its cafe page.
        Complaints about food quality or safety can be raised with us and we will take them up with
        the Merchant.
      </p>

      <h2>5. Payments and tax invoices</h2>
      <ul>
        <li>Online payments are processed by our payment partners, Cashfree Payments and Razorpay, through UPI, cards, net banking and wallets. We do not store your card details, CVV or UPI PIN.</li>
        <li>You agree to pay the total shown at checkout, including any packaging or convenience charges shown before you pay.</li>
        <li>Where a Merchant allows it, you may pay at the counter when you collect your order. That payment is made to the Merchant directly.</li>
        <li>For restaurant orders, Grabbit is required by GST law (Section 9(5) of the CGST Act, 2017) to pay the GST and issue the tax invoice. So your invoice is issued by Grabbit on behalf of the Merchant.</li>
      </ul>

      <h2>6. Grabbit Coins, wallet and referrals</h2>
      <ul>
        <li>Some cafes reward orders with Grabbit Coins. Coins are issued by each cafe and can be used only at the cafe that issued them.</li>
        <li>The value of a coin and how long coins last are set by each cafe and shown in your coins page. Coins expire at the end of that period.</li>
        <li>Coins and referral bonuses have no cash value, and cannot be transferred or exchanged for cash.</li>
        <li>Coins or bonuses earned through fraud, fake accounts or orders that are refunded or reversed may be removed.</li>
        <li>Grabbit or a cafe may change or end a coins, wallet or referral programme. Coins already earned stay usable until they expire, or for 30 days after we announce the end of a programme if that is sooner.</li>
      </ul>

      <h2>7. Acceptable use</h2>
      <ul>
        <li>Do not place fraudulent or fake orders, misuse offers, or use another person&apos;s account or payment method.</li>
        <li>Do not attempt to disrupt, scrape, reverse-engineer or gain unauthorised access to the Platform.</li>
        <li>Do not post reviews or content that is false, abusive or infringes anyone&apos;s rights.</li>
      </ul>

      <h2>8. Content and intellectual property</h2>
      <p>
        The Grabbit name, logo, design and software belong to Unified Nexgrade Private Limited. Cafe
        names, logos, menus and photos belong to the Merchants and are used with their permission.
        You may use the Platform only for your personal, non-commercial use.
      </p>

      <h2>9. Liability</h2>
      <p>
        Grabbit is a marketplace and is not the preparer or seller of any food. To the extent
        permitted by law, the Merchant, and not Grabbit, is responsible for the quality, safety and
        fitness of the food it supplies, and Grabbit&apos;s liability for any order is limited to the
        amount you paid for that order. This does not limit our duties to handle your complaints
        and process refunds as set out in our policies, or any right you have under the Consumer
        Protection Act, 2019 that cannot be excluded.
      </p>

      <h2>10. Complaints and Grievance Officer</h2>
      <p>
        For any problem with an order, payment or refund, email{' '}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a> with your order ID. If you are not satisfied, contact
        our Grievance Officer, whose details are on our <a href="/contact">Contact Us</a> page. We
        acknowledge complaints within 48 hours and resolve them within one month.
      </p>

      <h2>11. Changes to these Terms</h2>
      <p>
        We may update these Terms. The date at the top shows the latest version. If a change
        materially affects you, we will tell you on the Platform before it takes effect. Using the
        Platform after the change means you accept the updated Terms.
      </p>

      <h2>12. Governing law and disputes</h2>
      <p>
        These Terms are governed by the laws of India. Subject to your rights under the Consumer
        Protection Act, 2019, including the right to file a complaint where you live, courts at
        Jind, Haryana shall have jurisdiction over any dispute.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these Terms? Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or see our{' '}
        <a href="/contact">Contact Us</a> page.
      </p>
    </LegalLayout>
  );
}
