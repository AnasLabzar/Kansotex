// =============================================================================
// GOOGLE ANALYTICS 4 + SEARCH CONSOLE (server only, no SDK)
// -----------------------------------------------------------------------------
// Environment (Vercel → Settings → Environment Variables):
//   GOOGLE_SERVICE_ACCOUNT_JSON  the service-account key JSON (raw or base64)
//   GA4_PROPERTY_ID              numeric property id, e.g. 512345678
//   GSC_SITE_URL                 "sc-domain:kansotex.com" or "https://www.kansotex.com/"
// The service-account email must be added as a Viewer in GA4 (Property access
// management) and as a user in Search Console (Settings → Users).
// =============================================================================

import crypto from "crypto";

type ServiceAccount = { client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const text = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const json = JSON.parse(text);
    if (!json.client_email || !json.private_key) return null;
    return { client_email: json.client_email, private_key: String(json.private_key).replace(/\\n/g, "\n") };
  } catch {
    return null;
  }
}

export function googleConfig() {
  const sa = serviceAccount();
  return {
    serviceAccountEmail: sa?.client_email || null,
    ga4: !!sa && !!process.env.GA4_PROPERTY_ID,
    gsc: !!sa && !!process.env.GSC_SITE_URL,
    propertyId: process.env.GA4_PROPERTY_ID || null,
    siteUrl: process.env.GSC_SITE_URL || null,
  };
}

let tokenCache: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 60_000) return tokenCache.token;
  const sa = serviceAccount();
  if (!sa) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON manquant ou invalide.");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claims = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  ).toString("base64url");
  const signature = crypto.createSign("RSA-SHA256").update(`${header}.${claims}`).sign(sa.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Google OAuth: ${json.error_description || json.error || res.status}`);
  tokenCache = { token: json.access_token, exp: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function googlePost<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || `Google API ${res.status}`);
  return json as T;
}

// ---------------------------------------------------------------------------
// GA4
// ---------------------------------------------------------------------------

type GaRow = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
type GaReport = { rows?: GaRow[]; totals?: GaRow[] };

const num = (v?: string) => (v ? Number(v) : 0);

async function ga4Report(body: Record<string, unknown>): Promise<GaReport> {
  return googlePost<GaReport>(`https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA4_PROPERTY_ID}:runReport`, body);
}

export async function getGa4(days: number) {
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "today" }];
  const [daily, sources, pages, countries, realtime] = await Promise.all([
    ga4Report({
      dateRanges,
      dimensions: [{ name: "date" }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }, { name: "engagementRate" }, { name: "averageSessionDuration" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
      metricAggregations: ["TOTAL"],
    }),
    ga4Report({
      dateRanges,
      dimensions: [{ name: "sessionSourceMedium" }],
      metrics: [{ name: "sessions" }, { name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 8,
    }),
    ga4Report({
      dateRanges,
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: 8,
    }),
    ga4Report({
      dateRanges,
      dimensions: [{ name: "country" }],
      metrics: [{ name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      limit: 6,
    }),
    googlePost<GaReport>(`https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA4_PROPERTY_ID}:runRealtimeReport`, {
      metrics: [{ name: "activeUsers" }],
    }).catch(() => ({ rows: [] }) as GaReport),
  ]);

  const t = daily.totals?.[0]?.metricValues || [];
  return {
    totals: {
      users: num(t[0]?.value),
      sessions: num(t[1]?.value),
      pageViews: num(t[2]?.value),
      engagementRate: num(t[3]?.value) * 100,
      avgSessionSeconds: num(t[4]?.value),
    },
    realtimeUsers: num(realtime.rows?.[0]?.metricValues?.[0]?.value),
    series: (daily.rows || []).map((r) => {
      const d = r.dimensionValues?.[0]?.value || "";
      return { date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, users: num(r.metricValues?.[0]?.value), sessions: num(r.metricValues?.[1]?.value) };
    }),
    sources: (sources.rows || []).map((r) => ({ name: r.dimensionValues?.[0]?.value || "", value: num(r.metricValues?.[0]?.value), secondary: num(r.metricValues?.[1]?.value) })),
    pages: (pages.rows || []).map((r) => ({ name: r.dimensionValues?.[0]?.value || "", value: num(r.metricValues?.[0]?.value), secondary: num(r.metricValues?.[1]?.value) })),
    countries: (countries.rows || []).map((r) => ({ name: r.dimensionValues?.[0]?.value || "", value: num(r.metricValues?.[0]?.value) })),
  };
}

// ---------------------------------------------------------------------------
// Search Console
// ---------------------------------------------------------------------------

type GscRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

function isoDay(offsetDays: number) {
  return new Date(Date.now() - offsetDays * 86400_000).toISOString().slice(0, 10);
}

export async function getSearchConsole(days: number) {
  const site = encodeURIComponent(process.env.GSC_SITE_URL || "");
  const url = `https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`;
  // Search Console data lags ~2 days
  const base = { startDate: isoDay(days + 2), endDate: isoDay(2) };
  const [byDate, queries, pages] = await Promise.all([
    googlePost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ["date"], rowLimit: 500 }),
    googlePost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ["query"], rowLimit: 12 }),
    googlePost<{ rows?: GscRow[] }>(url, { ...base, dimensions: ["page"], rowLimit: 8 }),
  ]);
  const series = (byDate.rows || []).map((r) => ({ date: r.keys?.[0] || "", clicks: r.clicks, impressions: r.impressions }));
  const clicks = series.reduce((s, r) => s + r.clicks, 0);
  const impressions = series.reduce((s, r) => s + r.impressions, 0);
  const posW = (byDate.rows || []).reduce((s, r) => s + r.position * r.impressions, 0);
  const row = (r: GscRow) => ({ name: r.keys?.[0] || "", clicks: r.clicks, impressions: r.impressions, ctr: r.ctr * 100, position: r.position });
  return {
    totals: { clicks, impressions, ctr: impressions ? (clicks / impressions) * 100 : 0, position: impressions ? posW / impressions : 0 },
    series,
    queries: (queries.rows || []).map(row),
    pages: (pages.rows || []).map(row),
  };
}

// ---------------------------------------------------------------------------
// Cached entry point for the dashboard
// ---------------------------------------------------------------------------

const cache = new Map<string, { at: number; data: unknown }>();

export async function getGoogleData(days: number) {
  const cfg = googleConfig();
  const key = `g:${days}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.data as ReturnType<typeof build> extends Promise<infer T> ? T : never;

  async function build() {
    const [ga4, gsc] = await Promise.all([
      cfg.ga4 ? getGa4(days).then((d) => ({ ok: true as const, data: d })).catch((e: Error) => ({ ok: false as const, error: e.message })) : null,
      cfg.gsc ? getSearchConsole(days).then((d) => ({ ok: true as const, data: d })).catch((e: Error) => ({ ok: false as const, error: e.message })) : null,
    ]);
    return { config: cfg, ga4, gsc };
  }
  const data = await build();
  cache.set(key, { at: Date.now(), data });
  return data;
}
