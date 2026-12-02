// =============================================================================
// FIRST-PARTY TRACKER (client side)
// Sends batched events to /api/track — only after cookie consent.
// =============================================================================

import { hasAnalyticsConsent } from "./consent";

const VID_COOKIE = "ktx_vid";
const SESSION_KEY = "ktx_sid";
const LAST_KEY = "ktx_last";
const LANDING_KEY = "ktx_landing";
const SESSION_TIMEOUT = 30 * 60 * 1000;
const THIRTEEN_MONTHS = 60 * 60 * 24 * 395;

type QueuedEvent = { type: string; path: string; title?: string; referrer?: string; data?: Record<string, unknown>; at: number };

let queue: QueuedEvent[] = [];
let envCache: Record<string, unknown> | null = null;
let envPromise: Promise<void> | null = null;
const ENV_SENT_KEY = "ktx_env_sent";

type NavigatorExtras = Navigator & {
  connection?: { effectiveType?: string };
  userAgentData?: { getHighEntropyValues: (hints: string[]) => Promise<Record<string, unknown>> };
};

/** Device details gathered once per session: screen, timezone, network and Client Hints. */
function collectEnv(): Promise<void> {
  if (envPromise) return envPromise;
  envPromise = (async () => {
    const nav = navigator as NavigatorExtras;
    const env: Record<string, unknown> = {
      screen: `${screen.width}×${screen.height}@${Math.round((window.devicePixelRatio || 1) * 10) / 10}x`,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      connection: nav.connection?.effectiveType,
    };
    try {
      if (nav.userAgentData) {
        env.uaData = await Promise.race([
          nav.userAgentData.getHighEntropyValues(["model", "platform", "platformVersion", "fullVersionList"]),
          new Promise((r) => setTimeout(() => r(undefined), 800)),
        ]);
      }
    } catch {
      // Client Hints unavailable (Safari, Firefox)
    }
    envCache = env;
  })();
  return envPromise;
}
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let newSessionPending = false;

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function getVisitorId(): string {
  const m = document.cookie.match(/(?:^|;\s*)ktx_vid=([a-zA-Z0-9-]{8,64})/);
  if (m) return m[1];
  const id = uuid();
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${VID_COOKIE}=${id}; Path=/; Max-Age=${THIRTEEN_MONTHS}; SameSite=Lax${secure}`;
  return id;
}

function getSession(): { id: string; isNew: boolean } {
  const now = Date.now();
  let id: string | null = null;
  let last = 0;
  try {
    id = localStorage.getItem(SESSION_KEY);
    last = Number(localStorage.getItem(LAST_KEY) || 0);
  } catch {
    // storage blocked
  }
  const expired = !id || now - last > SESSION_TIMEOUT;
  if (expired) id = uuid();
  try {
    localStorage.setItem(SESSION_KEY, id as string);
    localStorage.setItem(LAST_KEY, String(now));
  } catch {
    // storage blocked
  }
  return { id: id as string, isNew: expired };
}

function landingInfo(): Record<string, string> {
  const p = new URLSearchParams(location.search);
  const out: Record<string, string> = { path: location.pathname };
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"].forEach((k) => {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 200);
  });
  if (document.referrer) out.referrer = document.referrer.slice(0, 300);
  return out;
}

function flush(useBeacon = false) {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0 || !hasAnalyticsConsent()) {
    queue = [];
    return;
  }
  const events = queue.splice(0, 25);
  const session = getSession();
  let landing: Record<string, string> | undefined;
  if (newSessionPending || session.isNew) {
    landing = landingInfo();
    try {
      sessionStorage.setItem(LANDING_KEY, JSON.stringify(landing));
    } catch {
      // ignore
    }
  }
  const payload = JSON.stringify({
    visitorId: getVisitorId(),
    sessionId: session.id,
    newSession: newSessionPending || session.isNew,
    landing,
    language: navigator.language,
    events,
  });
  newSessionPending = false;

  // Attach device details once per session
  let envSent = false;
  try {
    envSent = sessionStorage.getItem(ENV_SENT_KEY) === "1";
  } catch {
    // ignore
  }
  let withEnv = payload;
  if (!envSent && envCache) {
    withEnv = JSON.stringify({ ...JSON.parse(payload), env: envCache });
    try {
      sessionStorage.setItem(ENV_SENT_KEY, "1");
    } catch {
      // ignore
    }
  }

  const blob = new Blob([withEnv], { type: "application/json" });
  if (useBeacon && navigator.sendBeacon) {
    navigator.sendBeacon("/api/track", blob);
  } else {
    fetch("/api/track", { method: "POST", body: withEnv, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(
      () => undefined
    );
  }
  if (queue.length) scheduleFlush();
}

function scheduleFlush() {
  if (!flushTimer) {
    void collectEnv();
    flushTimer = setTimeout(() => flush(), 2500);
  }
}

/** Record an event (no-op without consent). */
export function track(type: string, data?: Record<string, unknown>, opts?: { title?: string; immediate?: boolean }) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (location.pathname.includes("/admin")) return;
  // Detect a new session before queueing so the landing info is attached
  try {
    const last = Number(localStorage.getItem(LAST_KEY) || 0);
    if (!localStorage.getItem(SESSION_KEY) || Date.now() - last > SESSION_TIMEOUT) newSessionPending = true;
  } catch {
    // ignore
  }
  queue.push({
    type,
    path: location.pathname + (location.search ? location.search.slice(0, 200) : ""),
    title: opts?.title ?? document.title,
    referrer: type === "page_view" ? document.referrer || undefined : undefined,
    data,
    at: Date.now(),
  });
  if (opts?.immediate) flush();
  else scheduleFlush();
}

export function flushOnExit() {
  flush(true);
}
