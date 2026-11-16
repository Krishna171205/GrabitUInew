import type { Metadata } from 'next';
import LegalLayout from '@/components/LegalLayout';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Privacy Policy · Grabbit | LetsGrabbit: Cafe Pre-order App',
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
  alternates: {
    canonical: `${SITE_URL}/privacy`,
    languages: { 'en-IN': `${SITE_URL}/privacy`, 'hi-IN': `${SITE_URL}/privacy/hi` },
  },
  robots: { index: true, follow: true },
};

const EMAIL = 'support@letsgrabbit.com';

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updated="16 November 2026">
      <p>
        <a href="/privacy/hi" lang="hi">यह नीति हिंदी में पढ़ें</a>
      </p>
      <p>
        This Privacy Policy explains how <strong>Unified Nexgrade Private Limited</strong>{' '}
        (&quot;Grabbit&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;), a company incorporated in
        India with CIN U63112HR2026PTC144729, collects, uses, shares and protects personal data when
        you use the Grabbit website, the Grabbit mobile application and related services (together,
        the &quot;Platform&quot;). It is published under the Information Technology Act, 2000 and the
        rules made under it, the Consumer Protection (E-Commerce) Rules, 2020, and the Digital
        Personal Data Protection Act, 2023, to the extent applicable.
      </p>

      <h2>1. Your consent</h2>
      <p>
        When you sign up or log in, you tap Continue below a statement that you are 18 or older and
        that you agree to our <a href="/terms">Terms of Service</a> and this Privacy Policy. That is
        your consent to the processing described here for providing our services. Some uses, such
        as analytics cookies and promotional messages, need your separate consent, which you are
        free to give or refuse.
      </p>

      <h2>2. Information we collect</h2>
      <p>
        <strong>Information you give us.</strong> Your mobile number and name; optional profile
        details such as email address, date of birth and gender; your orders, pickup preferences and
        notes to the cafe; and what you tell us when you contact support.
      </p>
      <p>
        <strong>Payment information.</strong> Online payments are processed by our payment partners.
        We receive the payment status, amount, method and transaction reference. We do not collect
        or store your card number, CVV, UPI PIN or banking passwords.
      </p>
      <p>
        <strong>Information collected automatically.</strong> Device and browser information, IP
        address, how you use the Platform, and your approximate location if you allow it. In the
        mobile app, the camera is used only to scan QR codes, such as a table QR code at a cafe, if
        you allow it; we do not store photos.
      </p>
      <p>
        <strong>Cafe partners.</strong> Business, tax, licence, bank and identity details needed to
        list a cafe on the Platform and pay it. These are collected with the written consent of the
        cafe partner under its agreement with us.
      </p>

      <h2>3. How we use your information</h2>
      <ul>
        <li>To process your orders, payments and refunds, and send you order updates.</li>
        <li>To create and manage your account and keep it secure.</li>
        <li>To respond to your questions and resolve complaints.</li>
        <li>To run loyalty programmes, offers and referrals you choose to take part in.</li>
        <li>To send you promotional messages, only if you have agreed to receive them.</li>
        <li>To understand how the Platform is used and improve it, with your consent where required.</li>
        <li>To detect and prevent fraud and misuse.</li>
        <li>
          To comply with the law, including tax, accounting, food safety and consumer protection
          requirements, and lawful requests from authorities.
        </li>
      </ul>
      <p>We do not sell your personal data.</p>

      <h2>4. Who we share it with</h2>
      <ul>
        <li>
          <strong>The cafe you order from</strong>, only the details needed to prepare and hand over
          your order and to contact you about it. Cafes are bound by contract to use this
          information only for your order.
        </li>
        <li>
          <strong>Service providers</strong> who help us run the Platform, such as payment,
          messaging, hosting, analytics and mapping providers. They may use the information only to
          provide their services to us.
        </li>
        <li><strong>Government authorities, regulators and courts</strong>, where the law requires it.</li>
        <li><strong>A successor business</strong>, if Grabbit is merged or sold, which will be bound by this policy.</li>
      </ul>

      <h2>5. Where your data is stored</h2>
      <p>
        Your data is stored on servers located in India. Some service providers may process limited
        data outside India, only as permitted under Indian law.
      </p>

      <h2>6. Cookies</h2>
      <p>
        We use essential cookies and browser storage to keep you logged in and remember your area
        and cart. Analytics cookies are used only if you accept them. You can change your choice at
        any time through Cookie settings on the Platform, or block cookies in your browser settings,
        although some features may then not work.
      </p>

      <h2>7. How long we keep it</h2>
      <p>
        We keep personal data for as long as your account is active and as needed for the purposes
        in this policy. After that, we keep it only for as long as the law requires, including
        registration details for 180 days after an account is closed, and order, payment and tax
        records for the period required under tax and company law. We then delete or anonymise it.
        See our <a href="/data-deletion">Data Deletion</a> page.
      </p>

      <h2>8. How we protect it</h2>
      <p>
        We follow reasonable security practices and procedures, including encryption of data in
        transit and at rest, and restricted access to personal data. Payment details are handled by
        payment partners certified under industry security standards. If a personal data breach
        affects you, we will inform you and the authorities as required by law.
      </p>

      <h2>9. Your rights</h2>
      <p>You may ask us to:</p>
      <ul>
        <li>give you a summary of your personal data and who we have shared it with;</li>
        <li>correct or update inaccurate data;</li>
        <li>delete your data;</li>
        <li>withdraw any consent you have given, as easily as you gave it;</li>
        <li>stop promotional messages (you can also turn them off in your profile, reply STOP or use the unsubscribe link);</li>
        <li>record a nominee to exercise your rights in case of your death or incapacity.</li>
      </ul>
      <p>
        You can do most of this yourself: log in with the one-time password (OTP) sent to your
        mobile number, then open Profile to download a copy of your data, edit your details, turn
        off promotional messages or delete your account. You can also write to{' '}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a> from your registered email address or with your
        registered mobile number. We verify every request, by OTP login or by confirming with you
        on your registered contact details, before acting on it, and respond within 30 days. Withdrawing consent does not affect orders already placed,
        but we may not be able to provide some services afterwards.
      </p>
      <p>If you are not satisfied with our response, you may complain to the Data Protection Board of India.</p>

      <h2>10. Children</h2>
      <p>
        The Platform is meant for people aged 18 or above. We do not knowingly collect personal data
        of anyone under 18. If you believe a person under 18 has shared personal data with us,
        please contact us and we will delete it.
      </p>

      <h2>11. Grievance Officer</h2>
      <ul>
        <li><strong>Name:</strong> Mr. Sahil Kumar</li>
        <li><strong>Designation:</strong> Director, Unified Nexgrade Private Limited</li>
        <li><strong>Email:</strong> <a href={`mailto:${EMAIL}?subject=Privacy%20grievance`}>{EMAIL}</a></li>
        <li><strong>Phone:</strong> <a href="tel:+917496064936">+91 74960 64936</a></li>
        <li><strong>Address:</strong> #1123 B/23, Gali No. 09, Employees Colony, Jind, Haryana 126102, India</li>
      </ul>
      <p>We acknowledge complaints within 24 hours and resolve them within 15 days.</p>

      <h2>12. Changes to this policy</h2>
      <p>
        We may update this policy from time to time. The date at the top shows the latest version.
        We will tell you on the Platform before any material change takes effect, and we remind
        users of this policy at least once a year.
      </p>

      <h2>13. Contact us</h2>
      <p>
        For any question about this policy, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or
        visit our <a href="/contact">Contact Us</a> page.
      </p>
    </LegalLayout>
  );
}
