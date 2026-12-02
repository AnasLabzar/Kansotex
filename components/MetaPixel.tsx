"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { hasAnalyticsConsent, onConsentChange } from "@/lib/consent";
import { META_PIXEL_ID, metaPageview } from "@/lib/metaPixel";

/**
 * Next.js navigates client-side, so the base code only sees the first page.
 * This tracker fires PageView on every later route change.
 */
function MetaPixelRouteTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false; // initial PageView is sent by the base code
      return;
    }
    metaPageview();
  }, [pathname, searchParams]);

  return null;
}

export function MetaPixel() {
  // The pixel only loads once the visitor accepted cookies
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setAllowed(hasAnalyticsConsent()));
    return onConsentChange((v) => setAllowed(v === "all"));
  }, []);

  if (!META_PIXEL_ID || !allowed) return null;

  return (
    <>
      {/* Meta Pixel base code */}
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');
          `,
        }}
      />
      <Suspense fallback={null}>
        <MetaPixelRouteTracker />
      </Suspense>
    </>
  );
}
