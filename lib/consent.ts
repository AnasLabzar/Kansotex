// =============================================================================
// COOKIE CONSENT (client side)
// "all"        → analytics + marketing (GA4, Meta Pixel, first-party journey)
// "essential"  → nothing is tracked
// null         → not decided yet: behaves like "essential"
// =============================================================================

export type ConsentValue = "all" | "essential";

export const CONSENT_COOKIE = "ktx_consent";
const CONSENT_EVENT = "ktx-consent";
const SIX_MONTHS = 60 * 60 * 24 * 182;

export function readConsent(): ConsentValue | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|;\s*)ktx_consent=(all|essential)/);
  return m ? (m[1] as ConsentValue) : null;
}

export function hasAnalyticsConsent(): boolean {
  return readConsent() === "all";
}

export function writeConsent(value: ConsentValue) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${SIX_MONTHS}; SameSite=Lax${secure}`;
  try {
    // keep the legacy flag so older code paths stop showing the banner
    localStorage.setItem("cookies_accepted", "true");
  } catch {
    // storage may be blocked
  }
  window.dispatchEvent(new CustomEvent<ConsentValue>(CONSENT_EVENT, { detail: value }));
}

export function onConsentChange(cb: (value: ConsentValue) => void): () => void {
  const handler = (e: Event) => cb((e as CustomEvent<ConsentValue>).detail);
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}

/** Lets visitors reopen the banner (e.g. from the footer). */
export function openConsentBanner() {
  window.dispatchEvent(new Event("ktx-consent-open"));
}
