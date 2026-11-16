import type { Metadata } from 'next';
import LegalLayout from '@/components/LegalLayout';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Data Deletion · Grabbit | LetsGrabbit',
  description: 'How to ask Grabbit (LetsGrabbit) to delete your personal data, and what happens when you do.',
  openGraph: {
    title: 'Data Deletion · Grabbit | LetsGrabbit',
    description: 'How to ask Grabbit to delete your personal data, and what happens when you do.',
    url: `${SITE_URL}/data-deletion`,
    siteName: 'Grabbit',
    type: 'website',
    locale: 'en_IN',
  },
  alternates: { canonical: `${SITE_URL}/data-deletion` },
  robots: { index: true, follow: true },
};

const EMAIL = 'support@letsgrabbit.com';

export default function DataDeletionPage() {
  return (
    <LegalLayout title="Data Deletion" updated="15 November 2026">
      <p>
        You can ask <strong>Unified Nexgrade Private Limited</strong> (&quot;Grabbit&quot;, &quot;we&quot;) to
        delete the personal data we hold about you at any time. This page explains how, and what
        happens next.
      </p>

      <h2>How to request deletion</h2>
      <p>
        <strong>Yourself, in a minute:</strong> log in with the one-time password (OTP) sent to
        your mobile number, open <a href="/profile">Profile</a> and tap <strong>Delete
        account</strong>. The OTP confirms it is you, and the deletion happens straight away. You
        can tap <strong>Download my data</strong> first to keep a copy.
      </p>
      <p><strong>Or by email:</strong></p>
      <ol>
        <li>
          Email <a href={`mailto:${EMAIL}?subject=Data%20deletion%20request`}>{EMAIL}</a> with the
          subject &quot;Data deletion request&quot;.
        </li>
        <li>
          Send it from the email address linked to your account, or include the mobile number you
          use to log in to Grabbit, so we can find your account.
        </li>
        <li>
          We will confirm the request with you, so that nobody can delete your data but you.
        </li>
      </ol>

      <h2>What we delete</h2>
      <p>When you delete your account in Profile, or within 30 days of confirming an emailed request, we delete from your Grabbit account:</p>
      <ul>
        <li>Your name, mobile number, email, date of birth, gender and profile photo, and your login to Grabbit.</li>
        <li>Saved addresses, favourites, preferences and notification tokens.</li>
        <li>Any WhatsApp or SMS contact details we hold for order updates, and your consent to promotional messages.</li>
      </ul>

      <h2>What we keep, and for how long</h2>
      <ul>
        <li>
          <strong>Registration details</strong> (the name, mobile number and email you signed up
          with, and your sign-up date) are kept separately for 180 days after deletion, as the IT
          (Intermediary Guidelines) Rules, 2021 require, and then deleted automatically.
        </li>
        <li>
          <strong>Order, payment and tax records</strong> (order items, amounts, payment and refund
          references, invoices) are kept for the period required under tax and company law. They
          are no longer linked to your name or contact details beyond what the law requires.
        </li>
      </ul>

      <h2>For cafes that connected WhatsApp</h2>
      <p>
        If your cafe connected its own WhatsApp Business number to Grabbit, you can disconnect it
        at any time by emailing{' '}
        <a href={`mailto:${EMAIL}?subject=Disconnect%20WhatsApp`}>{EMAIL}</a>. We then delete the
        access credential we stored for your number and go back to sending order updates from the
        shared Grabbit number. Your WhatsApp Business Account stays with you and is not affected.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about your data: <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or our{' '}
        <a href="/contact">Contact Us</a> page. See also our <a href="/privacy">Privacy Policy</a>.
      </p>
    </LegalLayout>
  );
}
