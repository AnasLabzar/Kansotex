"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { GA_TRACKING_ID, pageview } from "@/lib/gtag";

function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname) {
      const query = searchParams?.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      pageview(url);
    }
  }, [pathname, searchParams]);

  return null;
}

export function GoogleAnalytics() {
  return (
    <>
      {/* Google tag (gtag.js) */}
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
      />
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = gtag;
            // Google Consent Mode v2: nothing is stored until the visitor accepts
            var ktxGranted = /(?:^|;\\s*)ktx_consent=all/.test(document.cookie);
            var ktxState = ktxGranted ? 'granted' : 'denied';
            gtag('consent', 'default', {
              ad_storage: ktxState,
              ad_user_data: ktxState,
              ad_personalization: ktxState,
              analytics_storage: ktxState,
              wait_for_update: 500
            });
            window.addEventListener('ktx-consent', function (e) {
              var v = e.detail === 'all' ? 'granted' : 'denied';
              gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
            });
            gtag('js', new Date());
            gtag('config', '${GA_TRACKING_ID}', {
              page_path: window.location.pathname,
            });
          `,
        }}
      />
      <Suspense fallback={null}>
        <AnalyticsTracker />
      </Suspense>
    </>
  );
}
