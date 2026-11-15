'use client';

import { useEffect, useState } from 'react';
import { CONSENT_EVENT, readConsent } from '@/lib/consent';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

/**
 * Google Tag Manager. GTM is the container; GA4 (and anything else) is
 * configured inside it, so adding a tag later needs no deploy.
 *
 * Renders nothing when NEXT_PUBLIC_GTM_ID is unset, which is the case in local
 * dev, so no phantom traffic in the property, no console noise.
 */
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * The app is a client-side-routed SPA: after the first load Next swaps the page
 * with history.pushState and no new document is fetched, so GTM's initial
 * pageview fires exactly once. Push an explicit event per route change instead
 * of relying on every GTM container being configured with a History Change
 * trigger.
 *
 * Reads the query string off window rather than useSearchParams(), which would
 * opt every statically rendered page in the app out of static rendering.
 */
function RouteChangeTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GTM_ID) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'page_view',
      page_path: `${pathname}${window.location.search}`,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname]);

  return null;
}

export function Analytics() {
  // Analytics needs the visitor's consent (DPDP Act s.6): nothing loads until they accept
  // in the cookie banner, and declining later reloads the page so the scripts stop.
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    setAllowed(readConsent() === 'all');
    const onChange = () => setAllowed(readConsent() === 'all');
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);
  if (!allowed) return null;

  return (
    <>
      {GTM_ID && (
        <>
          <Script id="gtm" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="Google Tag Manager"
            />
          </noscript>
          <RouteChangeTracker />
        </>
      )}
      {CLARITY_ID && (
        // Microsoft Clarity: heatmaps + session recordings. Separate concern from
        // GTM/GA4 (which track named events, not raw clicks/scroll/attention), so
        // it's gated on its own env var rather than piggybacking on GTM_ID.
        //
        // id must NOT be "clarity": an element with id="clarity" and no matching
        // name is auto-exposed as window.clarity per the HTML spec's named-access-
        // on-window behavior, clobbering the actual queue function this snippet
        // assigns to window.clarity below - Clarity looked installed (script tag
        // present, 200 response) but never actually recorded anything, silently.
        <Script id="ms-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${CLARITY_ID}");`}
        </Script>
      )}
    </>
  );
}
