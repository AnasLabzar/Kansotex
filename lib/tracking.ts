// =============================================================================
// FIRST-PARTY TRACKING & LEADS (server side)
// Visitors are only stored when they accepted cookies (ktx_consent=all).
// Every function here swallows its own errors: tracking must never break a
// page or a form submission.
// =============================================================================

import crypto from "crypto";
import { db } from "@/prisma/db";

export const VISITOR_COOKIE = "ktx_vid";
const ID_RE = /^[a-zA-Z0-9-]{8,64}$/;

export type LeadTypeValue = "DEMANDE_LIT" | "DEVIS" | "CONTACT" | "NEWSLETTER";
export type LeadStatusValue = "NEW" | "CONTACTED" | "QUOTED" | "WON" | "LOST" | "SPAM";
export const LEAD_STATUSES: LeadStatusValue[] = ["NEW", "CONTACTED", "QUOTED", "WON", "LOST", "SPAM"];

// ---------------------------------------------------------------------------
// Request helpers
// ---------------------------------------------------------------------------

export function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie") || "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function hasConsent(req: Request): boolean {
  return readCookie(req, "ktx_consent") === "all";
}

/** Visitor id from the cookie, only when the visitor consented. */
export function consentedVisitorId(req: Request): string | null {
  if (!hasConsent(req)) return null;
  const id = readCookie(req, VISITOR_COOKIE);
  return id && ID_RE.test(id) ? id : null;
}

export function isValidId(id: unknown): id is string {
  return typeof id === "string" && ID_RE.test(id);
}

export function geoFromHeaders(req: Request): { country: string | null; city: string | null } {
  const country = req.headers.get("x-vercel-ip-country");
  const cityRaw = req.headers.get("x-vercel-ip-city");
  let city: string | null = null;
  if (cityRaw) {
    try {
      city = decodeURIComponent(cityRaw);
    } catch {
      city = cityRaw;
    }
  }
  return { country: country || null, city };
}

export function parseUserAgent(ua: string): { device: string; browser: string; os: string; isBot: boolean } {
  const s = ua || "";
  const isBot = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|monitor/i.test(s);
  const device = /iPad|Tablet|(Android(?!.*Mobile))/i.test(s) ? "tablet" : /Mobi|iPhone|Android/i.test(s) ? "mobile" : "desktop";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
    ? "Opera"
    : /SamsungBrowser/.test(s)
    ? "Samsung"
    : /FBAN|FBAV|FB_IAB/.test(s)
    ? "Facebook"
    : /Instagram/.test(s)
    ? "Instagram"
    : /Chrome\//.test(s)
    ? "Chrome"
    : /Firefox\//.test(s)
    ? "Firefox"
    : /Safari\//.test(s)
    ? "Safari"
    : "Autre";
  const os = /iPhone|iPad|iPod/.test(s)
    ? "iOS"
    : /Android/.test(s)
    ? "Android"
    : /Windows/.test(s)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(s)
    ? "macOS"
    : /Linux/.test(s)
    ? "Linux"
    : "Autre";
  return { device, browser, os, isBot };
}

export function clip(v: unknown, max: number): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s.slice(0, max) : null;
}

/** Normalise a referrer / utm source into a readable channel name. */
export function sourceFromReferrer(referrer: string | null, ownHost: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (ownHost && host === ownHost.replace(/^www\./, "")) return null;
    if (/facebook\.com|fb\.com|fb\.me/.test(host)) return "facebook";
    if (/instagram\.com/.test(host)) return "instagram";
    if (/google\./.test(host)) return "google";
    if (/bing\.com/.test(host)) return "bing";
    if (/pinterest\./.test(host)) return "pinterest";
    if (/tiktok\.com/.test(host)) return "tiktok";
    if (/linkedin\.com|lnkd\.in/.test(host)) return "linkedin";
    if (/whatsapp|wa\.me/.test(host)) return "whatsapp";
    return host;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Visitors & events
// ---------------------------------------------------------------------------

export type IncomingEvent = {
  type: string;
  path: string;
  title?: string;
  referrer?: string;
  data?: Record<string, unknown>;
  at?: number;
};

export type TrackContext = {
  visitorId: string;
  sessionId: string;
  newSession: boolean;
  landing?: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_content?: string;
    fbclid?: string;
    gclid?: string;
    referrer?: string;
    path?: string;
  };
  language?: string;
  ua: string;
  country: string | null;
  city: string | null;
  ownHost: string | null;
};

const ALLOWED_EVENT_TYPES = new Set(["page_view", "click", "form_step", "form_start", "lead", "scroll", "whatsapp", "call"]);

export async function recordEvents(ctx: TrackContext, events: IncomingEvent[]) {
  const { device, browser, os } = parseUserAgent(ctx.ua);
  const now = new Date().toISOString();
  const pageViews = events.filter((e) => e.type === "page_view").length;

  const landing = ctx.landing || {};
  const touchSource =
    clip(landing.utm_source, 60) ||
    (landing.fbclid ? "facebook" : landing.gclid ? "google" : null) ||
    sourceFromReferrer(landing.referrer || null, ctx.ownHost);

  const existing = await db.orm.public.Visitor.where({ id: ctx.visitorId }).first();
  if (!existing) {
    await db.orm.public.Visitor.create({
      id: ctx.visitorId,
      lastSeenAt: now,
      sessions: 1,
      pageViews,
      device,
      browser,
      os,
      country: ctx.country,
      city: clip(ctx.city, 80),
      language: clip(ctx.language, 20),
      firstSource: touchSource || "direct",
      firstMedium:
        clip(landing.utm_medium, 60) ||
        (landing.fbclid || landing.gclid ? "paid" : landing.utm_source ? null : touchSource ? "referral" : null),
      firstCampaign: clip(landing.utm_campaign, 120),
      firstContent: clip(landing.utm_content, 120),
      firstReferrer: clip(landing.referrer, 300),
      landingPage: clip(landing.path, 300),
      lastSource: touchSource || "direct",
      lastCampaign: clip(landing.utm_campaign, 120),
      leadCount: 0,
    });
  } else {
    const update: Record<string, unknown> = {
      lastSeenAt: now,
      pageViews: (existing.pageViews ?? 0) + pageViews,
      device,
      browser,
      os,
    };
    if (ctx.newSession) update.sessions = (existing.sessions ?? 0) + 1;
    if (ctx.country) update.country = ctx.country;
    if (ctx.city) update.city = clip(ctx.city, 80);
    if (ctx.newSession && touchSource) {
      update.lastSource = touchSource;
      update.lastCampaign = clip(landing.utm_campaign, 120);
    }
    await db.orm.public.Visitor.where({ id: ctx.visitorId }).update(update);
  }

  for (const e of events.slice(0, 25)) {
    if (!ALLOWED_EVENT_TYPES.has(e.type)) continue;
    const data = e.data && typeof e.data === "object" ? JSON.stringify(e.data).slice(0, 2000) : null;
    await db.orm.public.TrackEvent.create({
      visitorId: ctx.visitorId,
      sessionId: ctx.sessionId,
      type: e.type,
      path: clip(e.path, 300) || "/",
      title: clip(e.title, 200),
      referrer: clip(e.referrer, 300),
      data,
    });
  }
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export function newLeadReference(type: LeadTypeValue): string {
  const prefix = { DEMANDE_LIT: "LIT", DEVIS: "DEV", CONTACT: "CTC", NEWSLETTER: "NWS" }[type];
  return `KTX-${prefix}-${crypto.randomInt(10000, 100000)}`;
}

export type LeadInput = {
  type: LeadTypeValue;
  reference?: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  summary: string;
  details: Record<string, unknown>;
  message?: string | null;
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  adContent?: string | null;
  landingPage?: string | null;
  visitorId?: string | null;
};

/**
 * Stores a lead and links it to the visitor journey when available.
 * Returns the reference, or null if the database is not reachable.
 */
export async function saveLead(input: LeadInput): Promise<string | null> {
  try {
    let reference = clip(input.reference, 40) || newLeadReference(input.type);
    // Avoid a clash on the unique reference
    if (await db.orm.public.Lead.where({ reference }).first()) reference = newLeadReference(input.type);

    let source = clip(input.source, 60);
    let campaign = clip(input.campaign, 120);
    const visitorId = input.visitorId && ID_RE.test(input.visitorId) ? input.visitorId : null;
    const visitor = visitorId ? await db.orm.public.Visitor.where({ id: visitorId }).first() : null;
    if (visitor) {
      source = source || visitor.lastSource || visitor.firstSource;
      campaign = campaign || visitor.lastCampaign || visitor.firstCampaign;
    }

    await db.orm.public.Lead.create({
      reference,
      type: input.type,
      status: "NEW",
      name: clip(input.name, 120) || "Sans nom",
      phone: clip(input.phone, 40),
      email: clip(input.email, 160),
      city: clip(input.city, 80),
      summary: clip(input.summary, 300) || input.type,
      details: JSON.stringify(input.details).slice(0, 8000),
      message: clip(input.message, 2000),
      source,
      medium: clip(input.medium, 60),
      campaign,
      adContent: clip(input.adContent, 120),
      landingPage: clip(input.landingPage, 300),
      visitorId: visitor ? visitorId : null,
    });

    if (visitor && visitorId) {
      await db.orm.public.Visitor.where({ id: visitorId }).update({
        name: clip(input.name, 120) || visitor.name,
        email: clip(input.email, 160) || visitor.email,
        phone: clip(input.phone, 40) || visitor.phone,
        leadCount: (visitor.leadCount ?? 0) + 1,
        lastSeenAt: new Date().toISOString(),
      });
      await db.orm.public.TrackEvent.create({
        visitorId,
        sessionId: "server",
        type: "lead",
        path: clip(input.landingPage, 300) || "/",
        title: `${input.type} · ${reference}`,
        referrer: null,
        data: JSON.stringify({ reference, type: input.type, summary: input.summary }).slice(0, 2000),
      });
    }
    return reference;
  } catch (err) {
    console.error("[leads] saveLead failed:", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Very small in-memory rate limiter (per serverless instance)
// ---------------------------------------------------------------------------

const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 5000) buckets.clear();
    return false;
  }
  b.count += 1;
  return b.count > max;
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}
