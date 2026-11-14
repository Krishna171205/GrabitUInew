import type { Metadata } from 'next';
import LegalLayout from '@/components/LegalLayout';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Privacy Policy · Grabbit | LetsGrabbit — Cafe Pre-order App',
  description: 'How Grabbit (LetsGrabbit) collects, uses, and protects your personal information when you order coffee ahead.',
  keywords: ['grabbit privacy', 'lets grabbit privacy policy', 'grabbit data protection', 'cafe app privacy'],
  openGraph: {
    title: 'Privacy Policy · Grabbit | LetsGrabbit',
    description: 'How Grabbit collects, uses, and protects your personal information when you order coffee ahead.',
    url: `${SITE_URL}/privacy`,
    siteName: 'Grabbit',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy · Grabbit | LetsGrabbit',
    description: 'How Grabbit collects, uses, and protects your personal information.',
  },
  alternates: { canonical: `${SITE_URL}/privacy` },
  robots: { index: true, follow: true },
};

const EMAIL = 'support@letsgrabbit.com';

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updated="14 November 2026">
      <p>
        This Privacy Policy explains how <strong>Unified Nexgrade Private Limited</strong>{' '}
        (&quot;Grabbit&quot;, &quot;we&quot;, &quot;us&quot;), CIN U63112HR2026PTC144729, collects, uses,
        shares and protects personal data when you use the Grabbit website at letsgrabbit.com and
        grabit365.com and the Grabbit apps (the &quot;Platform&quot;). We are the data fiduciary for
        this data under the Digital Personal Data Protection Act, 2023, and this policy is published
        under the Information Technology Act, 2000 and the rules made under it.
      </p>

      <h2>1. Data we collect</h2>
      <p><strong>From customers</strong></p>
      <ul>
        <li><strong>Login and contact:</strong> your mobile number, verified by OTP or WhatsApp, and your name.</li>
        <li>
          <strong>Optional profile details:</strong> email address, date of birth and gender, only if
          you choose to add them. They are used for receipts, birthday offers and cafe loyalty
          programmes, and you can leave them blank.
        </li>
        <li>
          <strong>Orders:</strong> the cafe, items, customisations, notes to the cafe, pickup slot or
          table, amounts paid, discounts, loyalty coins, wallet and referral activity, and refunds.
        </li>
        <li>
          <strong>Payments:</strong> payments are processed by Cashfree Payments or Razorpay. We
          receive the payment status, amount, method type and reference numbers. We never see or
          store your full card number, CVV, UPI PIN or net banking password.
        </li>
        <li>
          <strong>Location:</strong> if you allow it, your device location is used to show cafes
          near you. It is kept in your browser, not on our servers, and is sent to OpenStreetMap
          (Nominatim) only to turn it into an area name. You can type an area instead or refuse
          location access.
        </li>
        <li>
          <strong>Notifications:</strong> if you turn on push notifications, we store a notification
          token for your browser or device to send order updates.
        </li>
        <li>
          <strong>Support:</strong> what you tell us when you email or message us, including
          complaints and refund requests.
        </li>
        <li>
          <strong>Device and usage data:</strong> IP address, browser and device type, pages
          visited, clicks and scrolls, and error reports. See section 5.
        </li>
      </ul>
      <p><strong>From cafe partners</strong></p>
      <ul>
        <li>
          Business and owner details needed to list a cafe and pay it: legal name, PAN, GSTIN, FSSAI
          licence or registration, address, bank account, contact details and KYC documents.
        </li>
      </ul>

      <h2>2. Why we use it</h2>
      <ul>
        <li><strong>To run your order:</strong> place it with the cafe, take payment, send order updates and handle cancellations and refunds.</li>
        <li><strong>To keep you logged in</strong> and secure your account.</li>
        <li><strong>To give support</strong> and resolve complaints.</li>
        <li><strong>To run offers you take part in:</strong> loyalty coins, wallet, referrals and birthday offers.</li>
        <li>
          <strong>To meet legal duties:</strong> tax invoices and GST returns, tax deducted at
          source, accounting records, food safety and consumer protection rules, and requests from
          authorities.
        </li>
        <li><strong>To prevent fraud</strong> and misuse of the Platform.</li>
        <li><strong>To improve the Platform:</strong> understand how it is used and fix errors.</li>
      </ul>
      <p>
        We process data because you have consented by using the Platform and placing orders, or for
        the legitimate uses the law allows, such as meeting legal obligations. We do not sell your
        personal data and do not use it for advertising by third parties.
      </p>

      <h2>3. Who we share it with</h2>
      <ul>
        <li>
          <strong>The cafe you order from:</strong> your name, mobile number, order and pickup
          details, so it can prepare and hand over your order and contact you about it.
        </li>
        <li><strong>Payment processors:</strong> Cashfree Payments and Razorpay, to take payments and issue refunds.</li>
        <li><strong>Messaging providers:</strong> WhatsApp and SMS service providers, to send OTPs and order updates.</li>
        <li><strong>Cloud hosting:</strong> Amazon Web Services, which hosts our servers and database in Mumbai, India.</li>
        <li><strong>Analytics:</strong> Google (Google Analytics, through Google Tag Manager) and Microsoft (Clarity). See section 5.</li>
        <li><strong>Maps:</strong> OpenStreetMap, only for the location lookup described in section 1.</li>
        <li>
          <strong>Authorities:</strong> tax, law enforcement, courts or regulators, when the law
          requires it.
        </li>
        <li>
          <strong>A buyer or successor</strong> of our business, if it is merged or sold, under the
          same protections as this policy.
        </li>
      </ul>
      <p>Everyone we share data with may use it only for the purpose we share it for.</p>

      <h2>4. Where data is stored</h2>
      <p>
        Our servers and database are in India (Mumbai). Analytics providers may process usage data
        on their servers outside India. Any transfer outside India is made only as permitted by
        Indian law.
      </p>

      <h2>5. Analytics, cookies and browser storage</h2>
      <ul>
        <li>
          <strong>Google Analytics</strong> (through Google Tag Manager) counts visits and pages
          viewed.
        </li>
        <li>
          <strong>Microsoft Clarity</strong> records how pages are used, such as clicks, scrolls and
          mouse movement, to find confusing or broken screens. It hides sensitive fields such as phone numbers and email addresses in its recordings.
        </li>
        <li>
          <strong>Error reports</strong> go to our own error-tracking server so we can fix crashes.
        </li>
        <li>
          <strong>Browser storage:</strong> we store your login session, chosen area and cart in
          your browser so the site works. These are needed for the service.
        </li>
      </ul>
      <p>
        You can block or clear cookies and site data in your browser settings. The site will still
        work, but you may need to log in again and re-select your area.
      </p>

      <h2>6. How long we keep it</h2>
      <ul>
        <li><strong>Account and profile data:</strong> while your account is active, and deleted when you ask us to delete it.</li>
        <li>
          <strong>Order, payment, invoice and tax records:</strong> for at least 8 years, as required
          by tax and company law. After you delete your account they are no longer linked to your
          name or contact details beyond what the law requires.
        </li>
        <li><strong>Support messages and complaints:</strong> for up to 3 years after they are resolved.</li>
        <li><strong>Usage and error data:</strong> for up to 14 months.</li>
      </ul>

      <h2>7. How we protect it</h2>
      <p>
        Data is encrypted in transit (HTTPS) and stored on access-controlled servers. Only staff who
        need it for their work can access personal data. Payment credentials are handled only by
        our payment processors, which are certified to the PCI DSS standard. If a personal data
        breach affects you, we will inform you and the Data Protection Board of India as the law
        requires.
      </p>

      <h2>8. Your rights</h2>
      <ul>
        <li><strong>Access:</strong> ask for a summary of the personal data we hold about you and who we have shared it with.</li>
        <li><strong>Correction:</strong> ask us to correct or complete inaccurate data. You can edit your name and profile details yourself.</li>
        <li><strong>Deletion:</strong> ask us to delete your data. See our <a href="/data-deletion">Data Deletion</a> page.</li>
        <li>
          <strong>Withdraw consent:</strong> you can withdraw consent at any time, as easily as you
          gave it. This does not affect orders already placed, and we may then be unable to take
          new orders from you.
        </li>
        <li>
          <strong>Nominate:</strong> name someone to exercise these rights for you in case of death
          or incapacity.
        </li>
        <li><strong>Complain:</strong> to our Grievance Officer (section 10), and then to the Data Protection Board of India.</li>
      </ul>
      <p>
        To use any of these rights, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> from the email
        linked to your account or with the mobile number you log in with. We reply within 30 days.
      </p>

      <h2>9. Children</h2>
      <p>
        The Platform is meant for people aged 18 or over. We do not knowingly collect personal data
        of children. If you believe a child has given us personal data, contact us and we will
        delete it.
      </p>

      <h2>10. Grievance Officer</h2>
      <ul>
        <li><strong>Name:</strong> Mr. Sahil Kumar</li>
        <li><strong>Designation:</strong> Director, Unified Nexgrade Private Limited</li>
        <li><strong>Email:</strong> <a href={`mailto:${EMAIL}?subject=Privacy%20grievance`}>{EMAIL}</a></li>
        <li><strong>Phone:</strong> <a href="tel:+917496064936">+91 74960 64936</a></li>
        <li>
          <strong>Address:</strong> Unified Nexgrade Private Limited, New Employees Colony, 1123 B/23,
          Gali no. 9, Jind, Haryana 126102, India
        </li>
      </ul>
      <p>We acknowledge complaints within 48 hours and resolve them within one month.</p>

      <h2>11. Changes to this policy</h2>
      <p>
        We may update this policy. The date at the top shows the latest version. If a change
        materially affects how we use your data, we will tell you on the Platform before it takes
        effect.
      </p>

      <h2>12. Contact</h2>
      <p>
        For any privacy question, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or see our{' '}
        <a href="/contact">Contact Us</a> page.
      </p>
    </LegalLayout>
  );
}
