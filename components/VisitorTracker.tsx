"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { hasAnalyticsConsent, onConsentChange } from "@/lib/consent";
import { flushOnExit, track } from "@/lib/track";

function PageViews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    track("page_view");
  }, [pathname, searchParams]);
  return null;
}

/** First-party journey tracking — mounted once in the root layout. */
export function VisitorTracker() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setAllowed(hasAnalyticsConsent()));
    return onConsentChange((v) => setAllowed(v === "all"));
  }, []);

  useEffect(() => {
    if (!allowed) return;

    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("a, button, [data-track]") as HTMLElement | null;
      if (!el) return;
      const href = el.getAttribute("href") || "";
      const label = (el.getAttribute("data-track") || el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 80);
      if (href.includes("wa.me") || href.includes("whatsapp")) track("whatsapp", { label, href: href.slice(0, 200) }, { immediate: true });
      else if (href.startsWith("tel:")) track("call", { label, href }, { immediate: true });
      else if (el.hasAttribute("data-track")) track("click", { label });
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flushOnExit();
    };

    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flushOnExit);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flushOnExit);
    };
  }, [allowed]);

  if (!allowed) return null;
  return (
    <Suspense fallback={null}>
      <PageViews />
    </Suspense>
  );
}
