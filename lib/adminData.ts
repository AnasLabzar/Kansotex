// =============================================================================
// ADMIN DATA — aggregations for the Kansotex command center (server only)
// Volumes are small (a few thousand events a day), so rows are fetched for the
// period and aggregated in memory. Move to SQL GROUP BY when traffic grows.
// =============================================================================

import { db } from "@/prisma/db";

export type Range = { days: number; from: string; to: string; prevFrom: string };

export function rangeFor(days: number): Range {
  const d = Math.min(Math.max(Math.round(days) || 30, 1), 365);
  const now = new Date();
  const from = new Date(now.getTime() - d * 86400_000);
  const prevFrom = new Date(from.getTime() - d * 86400_000);
  return { days: d, from: from.toISOString(), to: now.toISOString(), prevFrom: prevFrom.toISOString() };
}

const MAX_EVENTS = 60_000;

export type LeadRow = {
  id: string;
  reference: string;
  type: string;
  status: string;
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  summary: string;
  details: Record<string, unknown>;
  message: string | null;
  notes: string | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  adContent: string | null;
  landingPage: string | null;
  visitorId: string | null;
  createdAt: string;
  updatedAt: string;
};

function iso(v: unknown): string {
  if (typeof v === "string") return v;
  if (v && typeof (v as { toString: () => string }).toString === "function") return String(v);
  return "";
}

function parseJson(text: string | null | undefined): Record<string, unknown> {
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toLeadRow(l: any): LeadRow {
  return {
    id: l.id,
    reference: l.reference,
    type: l.type,
    status: l.status,
    name: l.name,
    phone: l.phone ?? null,
    email: l.email ?? null,
    city: l.city ?? null,
    summary: l.summary,
    details: parseJson(l.details),
    message: l.message ?? null,
    notes: l.notes ?? null,
    source: l.source ?? null,
    medium: l.medium ?? null,
    campaign: l.campaign ?? null,
    adContent: l.adContent ?? null,
    landingPage: l.landingPage ?? null,
    visitorId: l.visitorId ?? null,
    createdAt: iso(l.createdAt),
    updatedAt: iso(l.updatedAt),
  };
}

/** True when the tracking tables exist (i.e. `prisma db update` was run). */
export async function trackingReady(): Promise<boolean> {
  try {
    await db.orm.public.Lead.limit(1).all();
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

type Count = { name: string; value: number; secondary?: number };

function topCounts(map: Map<string, { v: number; s?: number }>, limit = 8): Count[] {
  return [...map.entries()]
    .map(([name, x]) => ({ name, value: x.v, secondary: x.s }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function bump(map: Map<string, { v: number; s?: number }>, key: string, v = 1, s = 0) {
  const cur = map.get(key) || { v: 0, s: 0 };
  cur.v += v;
  cur.s = (cur.s || 0) + s;
  map.set(key, cur);
}

function dayKey(isoString: string): string {
  // Group by Morocco calendar day
  return new Date(isoString).toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
}

export async function getOverview(days: number) {
  const r = rangeFor(days);

  const [events, prevEvents, leads, prevLeads] = await Promise.all([
    db.orm.public.TrackEvent.where((e) => e.createdAt.gte(r.from)).orderBy((e) => e.createdAt.desc()).limit(MAX_EVENTS).all(),
    db.orm.public.TrackEvent
      .where((e) => e.createdAt.gte(r.prevFrom))
      .where((e) => e.createdAt.lt(r.from))
      .select("visitorId", "type")
      .limit(MAX_EVENTS)
      .all(),
    db.orm.public.Lead.where((l) => l.createdAt.gte(r.from)).orderBy((l) => l.createdAt.desc()).all(),
    db.orm.public.Lead.where((l) => l.createdAt.gte(r.prevFrom)).where((l) => l.createdAt.lt(r.from)).select("id", "status").all(),
  ]);
  const orders = await db.orm.public.ShopOrder.where((o) => o.createdAt.gte(r.from)).orderBy((o) => o.createdAt.desc()).all().then(
    (rows) => rows,
    () => [] as Awaited<ReturnType<typeof db.orm.public.ShopOrder.all>>
  );

  const visitorIds = new Set(events.map((e) => e.visitorId));
  const visitors = visitorIds.size
    ? await db.orm.public.Visitor.where((v) => v.id.in([...visitorIds])).all()
    : [];
  const visitorById = new Map(visitors.map((v) => [v.id, v]));

  // KPIs
  const pageViews = events.filter((e) => e.type === "page_view");
  const sessions = new Set(events.filter((e) => e.sessionId !== "server").map((e) => e.sessionId));
  const realLeads = leads.filter((l) => l.status !== "SPAM");
  const prevVisitors = new Set(prevEvents.map((e) => e.visitorId)).size;
  const prevPageViews = prevEvents.filter((e) => e.type === "page_view").length;
  const prevRealLeads = prevLeads.filter((l) => l.status !== "SPAM").length;
  const won = realLeads.filter((l) => l.status === "WON").length;
  const conversion = visitorIds.size ? (new Set(realLeads.map((l) => l.visitorId).filter(Boolean)).size / visitorIds.size) * 100 : 0;
  const prevConversion = prevVisitors ? (prevRealLeads / prevVisitors) * 100 : 0;

  // Time series (one point per day, zero-filled)
  const series: { date: string; visitors: number; leads: number; pageViews: number }[] = [];
  const perDayVisitors = new Map<string, Set<string>>();
  const perDayViews = new Map<string, number>();
  for (const e of events) {
    const k = dayKey(iso(e.createdAt));
    if (!perDayVisitors.has(k)) perDayVisitors.set(k, new Set());
    perDayVisitors.get(k)!.add(e.visitorId);
    if (e.type === "page_view") perDayViews.set(k, (perDayViews.get(k) || 0) + 1);
  }
  const perDayLeads = new Map<string, number>();
  for (const l of realLeads) {
    const k = dayKey(iso(l.createdAt));
    perDayLeads.set(k, (perDayLeads.get(k) || 0) + 1);
  }
  for (let i = r.days - 1; i >= 0; i--) {
    const k = dayKey(new Date(Date.now() - i * 86400_000).toISOString());
    series.push({ date: k, visitors: perDayVisitors.get(k)?.size || 0, leads: perDayLeads.get(k) || 0, pageViews: perDayViews.get(k) || 0 });
  }

  // Sources (visitors by last source, leads by lead source)
  const sources = new Map<string, { v: number; s?: number }>();
  for (const id of visitorIds) {
    const v = visitorById.get(id);
    bump(sources, (v?.lastSource || v?.firstSource || "direct").toLowerCase());
  }
  for (const l of realLeads) bump(sources, (l.source || "direct").toLowerCase(), 0, 1);

  const campaigns = new Map<string, { v: number; s?: number }>();
  for (const id of visitorIds) {
    const c = visitorById.get(id)?.lastCampaign || visitorById.get(id)?.firstCampaign;
    if (c) bump(campaigns, c);
  }
  for (const l of realLeads) if (l.campaign) bump(campaigns, l.campaign, 0, 1);

  const pages = new Map<string, { v: number; s?: number }>();
  for (const e of pageViews) bump(pages, e.path.split("?")[0]);

  const browsers = new Map<string, { v: number; s?: number }>();
  const systems = new Map<string, { v: number; s?: number }>();
  const models = new Map<string, { v: number; s?: number }>();
  for (const v of visitors) {
    bump(browsers, [v.browser, v.browserVersion?.split(".")[0]].filter(Boolean).join(" ") || "Inconnu");
    bump(systems, [v.os, v.osVersion].filter(Boolean).join(" ") || "Inconnu");
    if (v.deviceModel) bump(models, v.deviceModel);
  }
  const devices = new Map<string, { v: number; s?: number }>();
  const countries = new Map<string, { v: number; s?: number }>();
  const cities = new Map<string, { v: number; s?: number }>();
  for (const v of visitors) {
    bump(devices, v.device || "inconnu");
    bump(countries, v.country || "??");
    if (v.city) bump(cities, v.city);
  }

  // Bed sizes requested — "160x200", "160 X 200cm" and "160 × 200 cm" are one size
  const normalizeSize = (raw: string) => {
    const m = raw.match(/(\d{2,3})\s*[x×*]\s*(\d{2,3})/i);
    return m ? `${m[1]} × ${m[2]} cm` : raw.trim();
  };
  const sizes = new Map<string, { v: number; s?: number }>();
  for (const l of realLeads) {
    const d = parseJson(l.details);
    const list = Array.isArray(d.sizes) ? (d.sizes as string[]) : [];
    for (const s of list) bump(sizes, normalizeSize(String(s)));
  }

  // Funnel for the bed-request landing page
  const lpVisitors = new Set(pageViews.filter((e) => e.path.includes("/demande-lit")).map((e) => e.visitorId));
  const stepVisitors = (step: number | string) =>
    new Set(
      events
        .filter((e) => e.type === "form_step" && e.path.includes("/demande-lit"))
        .filter((e) => {
          const d = parseJson(e.data);
          return d.step === step;
        })
        .map((e) => e.visitorId)
    ).size;
  const lpLeads = realLeads.filter((l) => l.type === "DEMANDE_LIT");
  const funnel = [
    { name: "Visite de la page", value: lpVisitors.size },
    { name: "Dimension choisie", value: stepVisitors(2) },
    { name: "Articles choisis", value: stepVisitors(3) },
    { name: "Demande envoyée", value: lpLeads.length },
  ];

  const leadsByType = new Map<string, { v: number; s?: number }>();
  for (const l of realLeads) bump(leadsByType, l.type);
  const leadsByStatus = new Map<string, { v: number; s?: number }>();
  for (const l of leads) bump(leadsByStatus, l.status);

  // Engagement
  const whatsapp = events.filter((e) => e.type === "whatsapp").length;
  const calls = events.filter((e) => e.type === "call").length;

  return {
    range: r,
    kpis: {
      visitors: visitorIds.size,
      prevVisitors,
      sessions: sessions.size,
      pageViews: pageViews.length,
      prevPageViews,
      leads: realLeads.length,
      prevLeads: prevRealLeads,
      newLeads: leads.filter((l) => l.status === "NEW").length,
      won,
      conversion,
      prevConversion,
      whatsapp,
      calls,
      pagesPerVisitor: visitorIds.size ? pageViews.length / visitorIds.size : 0,
    },
    series,
    sources: topCounts(sources),
    campaigns: topCounts(campaigns, 6),
    pages: topCounts(pages, 8),
    devices: topCounts(devices, 4),
    browsers: topCounts(browsers, 6),
    systems: topCounts(systems, 6),
    models: topCounts(models, 6),
    orders: {
      count: orders.filter((o) => o.status !== "CANCELLED").length,
      revenue: orders.filter((o) => o.status !== "CANCELLED").reduce((sum, o) => sum + (o.total || 0), 0),
      pending: orders.filter((o) => o.status === "NEW").length,
      latest: orders.slice(0, 5).map(toOrderRow),
    },
    countries: topCounts(countries, 6),
    cities: topCounts(cities, 6),
    sizes: topCounts(sizes, 14),
    funnel,
    leadsByType: topCounts(leadsByType),
    leadsByStatus: topCounts(leadsByStatus),
    latestLeads: leads.slice(0, 6).map(toLeadRow),
    truncated: events.length >= MAX_EVENTS,
  };
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export async function listLeads(opts: { status?: string; type?: string; q?: string; limit?: number }) {
  let q = db.orm.public.Lead.orderBy((l) => l.createdAt.desc());
  if (opts.status && opts.status !== "ALL") q = q.where({ status: opts.status as never });
  if (opts.type && opts.type !== "ALL") q = q.where({ type: opts.type as never });
  const rows = await q.limit(Math.min(opts.limit || 500, 2000)).all();
  let list = rows.map(toLeadRow);
  if (opts.q) {
    const needle = opts.q.toLowerCase();
    list = list.filter((l) =>
      [l.name, l.phone, l.email, l.city, l.reference, l.summary, l.campaign].some((f) => f && f.toLowerCase().includes(needle))
    );
  }
  const counts = await db.orm.public.Lead.groupBy("status").aggregate((a) => ({ n: a.count() }));
  return { leads: list, counts };
}

// ---------------------------------------------------------------------------
// Visitors
// ---------------------------------------------------------------------------

export async function listVisitors(opts: { q?: string; identified?: boolean; limit?: number }) {
  let q = db.orm.public.Visitor.orderBy((v) => v.lastSeenAt.desc());
  if (opts.identified) q = q.where((v) => v.leadCount.gt(0));
  const rows = await q.limit(Math.min(opts.limit || 300, 2000)).all();
  let list = rows.map((v) => ({ ...v, createdAt: iso(v.createdAt) }));
  if (opts.q) {
    const needle = opts.q.toLowerCase();
    list = list.filter((v) =>
      [v.id, v.name, v.phone, v.email, v.city, v.country, v.lastSource, v.firstSource, v.lastCampaign].some(
        (f) => f && String(f).toLowerCase().includes(needle)
      )
    );
  }
  return list;
}

export async function getVisitorJourney(id: string) {
  const visitor = await db.orm.public.Visitor.where({ id }).first();
  if (!visitor) return null;
  const [events, leads] = await Promise.all([
    db.orm.public.TrackEvent.where({ visitorId: id }).orderBy((e) => e.createdAt.desc()).limit(500).all(),
    db.orm.public.Lead.where({ visitorId: id }).orderBy((l) => l.createdAt.desc()).all(),
  ]);
  return {
    visitor: { ...visitor, createdAt: iso(visitor.createdAt) },
    events: events.map((e) => ({ ...e, createdAt: iso(e.createdAt), data: parseJson(e.data) })),
    leads: leads.map(toLeadRow),
  };
}

// ---------------------------------------------------------------------------
// Live
// ---------------------------------------------------------------------------

export async function getLive(since: string | null) {
  const now = new Date();
  const fiveMin = new Date(now.getTime() - 5 * 60_000).toISOString();
  const sinceIso = since && !Number.isNaN(Date.parse(since)) ? new Date(since).toISOString() : new Date(now.getTime() - 60 * 60_000).toISOString();

  const [online, recent, newLeads, newCount] = await Promise.all([
    db.orm.public.Visitor.where((v) => v.lastSeenAt.gte(fiveMin)).orderBy((v) => v.lastSeenAt.desc()).limit(100).all(),
    db.orm.public.TrackEvent.where((e) => e.createdAt.gte(new Date(now.getTime() - 30 * 60_000).toISOString()))
      .orderBy((e) => e.createdAt.desc())
      .limit(40)
      .all(),
    db.orm.public.Lead.where((l) => l.createdAt.gt(sinceIso)).orderBy((l) => l.createdAt.desc()).limit(20).all(),
    db.orm.public.Lead.where({ status: "NEW" }).aggregate((a) => ({ n: a.count() })),
  ]);
  let newOrders: OrderRow[] = [];
  let newOrderCount = 0;
  try {
    const [o, c] = await Promise.all([
      db.orm.public.ShopOrder.where((x) => x.createdAt.gt(sinceIso)).orderBy((x) => x.createdAt.desc()).limit(20).all(),
      db.orm.public.ShopOrder.where({ status: "NEW" }).aggregate((a) => ({ n: a.count() })),
    ]);
    newOrders = o.map(toOrderRow);
    newOrderCount = c.n;
  } catch {
    // orders table not created yet
  }

  // Current page of each online visitor = their latest event
  const lastByVisitor = new Map<string, { path: string; at: string; type: string }>();
  for (const e of recent) {
    if (!lastByVisitor.has(e.visitorId)) lastByVisitor.set(e.visitorId, { path: e.path, at: iso(e.createdAt), type: e.type });
  }

  return {
    now: now.toISOString(),
    online: online.map((v) => ({
      id: v.id,
      name: v.name,
      city: v.city,
      country: v.country,
      device: v.device,
      source: v.lastSource || v.firstSource,
      campaign: v.lastCampaign,
      lastSeenAt: v.lastSeenAt,
      current: lastByVisitor.get(v.id) || null,
      leadCount: v.leadCount,
      model: v.deviceModel,
      os: [v.os, v.osVersion].filter(Boolean).join(" "),
      browser: [v.browser, v.browserVersion].filter(Boolean).join(" "),
      timezone: v.timezone,
    })),
    recent: recent.map((e) => ({
      id: e.id,
      visitorId: e.visitorId,
      type: e.type,
      path: e.path,
      title: e.title,
      createdAt: iso(e.createdAt),
      data: parseJson(e.data),
    })),
    newLeads: newLeads.map(toLeadRow),
    newLeadCount: newCount.n,
    newOrders,
    newOrderCount,
  };
}

// ---------------------------------------------------------------------------
// Shop orders
// ---------------------------------------------------------------------------

export type OrderItem = { id?: string; name?: string; quantity?: number; price?: number; color?: string; isFabric?: boolean };

export type OrderRow = {
  id: string;
  reference: string;
  status: string;
  customerType: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  iceNumber: string | null;
  address: string | null;
  apartment: string | null;
  city: string | null;
  country: string | null;
  shippingMethod: string | null;
  notes: string | null;
  paymentMethod: string;
  items: OrderItem[];
  itemsCount: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  currency: string;
  adminNotes: string | null;
  visitorId: string | null;
  source: string | null;
  campaign: string | null;
  createdAt: string;
  updatedAt: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toOrderRow(o: any): OrderRow {
  let items: OrderItem[] = [];
  try {
    const v = JSON.parse(o.items || "[]");
    items = Array.isArray(v) ? v : [];
  } catch {
    items = [];
  }
  return {
    id: o.id,
    reference: o.reference,
    status: o.status,
    customerType: o.customerType,
    firstName: o.firstName,
    lastName: o.lastName,
    email: o.email ?? null,
    phone: o.phone ?? null,
    company: o.company ?? null,
    iceNumber: o.iceNumber ?? null,
    address: o.address ?? null,
    apartment: o.apartment ?? null,
    city: o.city ?? null,
    country: o.country ?? null,
    shippingMethod: o.shippingMethod ?? null,
    notes: o.notes ?? null,
    paymentMethod: o.paymentMethod,
    items,
    itemsCount: o.itemsCount ?? items.length,
    subtotal: o.subtotal ?? 0,
    discount: o.discount ?? 0,
    shippingCost: o.shippingCost ?? 0,
    total: o.total ?? 0,
    currency: o.currency || "EUR",
    adminNotes: o.adminNotes ?? null,
    visitorId: o.visitorId ?? null,
    source: o.source ?? null,
    campaign: o.campaign ?? null,
    createdAt: iso(o.createdAt),
    updatedAt: iso(o.updatedAt),
  };
}

export async function listOrders(opts: { status?: string; q?: string; limit?: number }) {
  let q = db.orm.public.ShopOrder.orderBy((o) => o.createdAt.desc());
  if (opts.status && opts.status !== "ALL") q = q.where({ status: opts.status as never });
  const rows = await q.limit(Math.min(opts.limit || 500, 2000)).all();
  let list = rows.map(toOrderRow);
  if (opts.q) {
    const needle = opts.q.toLowerCase();
    list = list.filter((o) =>
      [o.reference, o.firstName, o.lastName, o.email, o.phone, o.city, o.company].some((f) => f && f.toLowerCase().includes(needle))
    );
  }
  const counts = await db.orm.public.ShopOrder.groupBy("status").aggregate((a) => ({ n: a.count() }));
  return { orders: list, counts };
}
