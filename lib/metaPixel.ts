// =============================================================================
// META PIXEL (Facebook / Instagram Ads) — KansotexWeb
// =============================================================================

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "995457506521890";

type Fbq = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

function fbq(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq(...args);
  }
}

/** Unique ID per conversion, reusable later for Conversions API deduplication. */
export function newEventId(prefix = "ev") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const metaPageview = () => fbq("track", "PageView");

/** Standard `Lead` event — form validated (devis, contact, demande de lit…). */
export function trackMetaLead(params: {
  content_name: string;
  content_category?: string;
  value?: number;
  currency?: string;
  eventId?: string;
}) {
  const { eventId, ...data } = params;
  fbq("track", "Lead", data, { eventID: eventId || newEventId("lead") });
}

/** Standard `Subscribe` event — newsletter sign-up (kept separate from Lead). */
export function trackMetaSubscribe() {
  fbq("track", "Subscribe", { content_name: "Newsletter" }, { eventID: newEventId("sub") });
}
