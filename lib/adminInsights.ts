/* eslint-disable @typescript-eslint/no-explicit-any */
// =============================================================================
// ADMIN INSIGHTS — statistics, progress, diagnosis, tasks & work profiles
// Everything is computed from live data; tasks and profiles live in the Setting
// table (JSON values) so no migration is needed.
// =============================================================================

import { db } from "@/prisma/db";
import { getCatalog, getFinance, getSettings, iso } from "@/lib/adminCommerce";

const orm = db.orm.public as any;

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
const DAY = 86_400_000;

// ---------------------------------------------------------------------------
// Work profiles (one per team member) — decide which tools each person sees
// ---------------------------------------------------------------------------

export const PROFILES = {
  direction: { label: "Direction", hint: "Vue complète, pilotage et objectifs" },
  commercial: { label: "Commercial", hint: "Demandes de devis, clients, relances" },
  atelier: { label: "Atelier & stock", hint: "Chantiers, stocks, catalogue" },
  finance: { label: "Comptabilité", hint: "Factures, paiements, charges" },
  marketing: { label: "Marketing & site", hint: "Visiteurs, SEO, contenu, campagnes" },
} as const;
export type Profile = keyof typeof PROFILES;

const profileKey = (email: string) => `admin_profile:${email.toLowerCase()}`;

export async function getProfile(email: string | undefined): Promise<Profile> {
  if (!email) return "direction";
  const row = await safe(orm.Setting.where({ key: profileKey(email) }).first(), null);
  const v = (row as { value?: string } | null)?.value;
  return v && v in PROFILES ? (v as Profile) : "direction";
}

export async function setProfile(email: string, profile: Profile) {
  if (!(profile in PROFILES)) throw new Error("Profil inconnu");
  const key = profileKey(email);
  const existing = await orm.Setting.where({ key }).first();
  if (existing) await orm.Setting.where({ key }).update({ value: profile });
  else await orm.Setting.create({ key, value: profile });
  return profile;
}

// ---------------------------------------------------------------------------
// Tasks (todo list of the team)
// ---------------------------------------------------------------------------

export type Task = {
  id: string;
  title: string;
  note: string | null;
  profile: Profile | "all";
  priority: "high" | "normal" | "low";
  due: string | null; // YYYY-MM-DD
  section: string | null; // admin section to open
  done: boolean;
  source: "manual" | "copilot";
  author: string | null;
  createdAt: string;
  doneAt: string | null;
};

const TASKS_KEY = "admin_tasks";

export async function listTasks(): Promise<Task[]> {
  const row = await safe(orm.Setting.where({ key: TASKS_KEY }).first(), null);
  try {
    const v = JSON.parse((row as { value?: string } | null)?.value || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

async function writeTasks(tasks: Task[]) {
  const value = JSON.stringify(tasks.slice(0, 500));
  const existing = await orm.Setting.where({ key: TASKS_KEY }).first();
  if (existing) await orm.Setting.where({ key: TASKS_KEY }).update({ value });
  else await orm.Setting.create({ key: TASKS_KEY, value });
}

const clip = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

export async function addTask(input: Partial<Task>, author: string | null): Promise<Task[]> {
  const title = clip(input.title, 200);
  if (!title) throw new Error("Titre requis");
  const tasks = await listTasks();
  const task: Task = {
    id: `t_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title,
    note: clip(input.note, 1000),
    profile: input.profile && (input.profile === "all" || input.profile in PROFILES) ? input.profile : "all",
    priority: input.priority === "high" || input.priority === "low" ? input.priority : "normal",
    due: typeof input.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.due) ? input.due : null,
    section: clip(input.section, 40),
    done: false,
    source: input.source === "copilot" ? "copilot" : "manual",
    author,
    createdAt: new Date().toISOString(),
    doneAt: null,
  };
  await writeTasks([task, ...tasks]);
  return [task, ...tasks];
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task[]> {
  const tasks = await listTasks();
  const next = tasks.map((t) => {
    if (t.id !== id) return t;
    const done = typeof patch.done === "boolean" ? patch.done : t.done;
    return {
      ...t,
      title: clip(patch.title, 200) ?? t.title,
      note: patch.note !== undefined ? clip(patch.note, 1000) : t.note,
      priority: patch.priority === "high" || patch.priority === "low" || patch.priority === "normal" ? patch.priority : t.priority,
      due: patch.due !== undefined ? (typeof patch.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(patch.due) ? patch.due : null) : t.due,
      profile: patch.profile && (patch.profile === "all" || patch.profile in PROFILES) ? patch.profile : t.profile,
      done,
      doneAt: done ? t.doneAt || new Date().toISOString() : null,
    };
  });
  await writeTasks(next);
  return next;
}

export async function deleteTask(id: string): Promise<Task[]> {
  const next = (await listTasks()).filter((t) => t.id !== id);
  await writeTasks(next);
  return next;
}

// ---------------------------------------------------------------------------
// Insights — one snapshot of every area of the business
// ---------------------------------------------------------------------------

type Bar = { name: string; value: number };

const LEGAL_FIELDS = ["legalName", "address", "city", "phone", "email", "ice", "identifiantFiscal", "rc", "patente", "bank", "rib"] as const;

export async function getInsights() {
  const now = Date.now();
  const [leadsRaw, finance, catalog, { settings }, users, events, tasks] = await Promise.all([
    safe(orm.Lead.all(), [] as any[]),
    getFinance(),
    getCatalog(),
    getSettings(),
    safe(orm.User.all(), [] as any[]),
    safe(orm.TrackEvent.where((e: any) => e.createdAt.gte(new Date(now - 30 * DAY).toISOString())).select("visitorId", "createdAt").limit(60000).all(), [] as any[]),
    listTasks(),
  ]);

  // ---- Phase devis ---------------------------------------------------------
  const leads = leadsRaw.filter((l: any) => l.status !== "SPAM").map((l: any) => ({ ...l, at: iso(l.createdAt) }));
  const byStatus = (s: string) => leads.filter((l: any) => l.status === s).length;
  const newLeads = byStatus("NEW");
  const overdue = leads.filter((l: any) => l.status === "NEW" && now - new Date(l.at).getTime() > DAY);
  const handled = leads.length - newLeads;
  const won = byStatus("WON");
  const quoted = byStatus("QUOTED") + won + byStatus("LOST");
  const series: { date: string; leads: number; visitors: number }[] = [];
  const visitorsByDay = new Map<string, Set<string>>();
  for (const e of events) {
    const k = iso(e.createdAt).slice(0, 10);
    if (!visitorsByDay.has(k)) visitorsByDay.set(k, new Set());
    if (e.visitorId) visitorsByDay.get(k)!.add(e.visitorId);
  }
  for (let i = 29; i >= 0; i--) {
    const k = new Date(now - i * DAY).toISOString().slice(0, 10);
    series.push({ date: k, leads: leads.filter((l: any) => l.at.startsWith(k)).length, visitors: visitorsByDay.get(k)?.size || 0 });
  }
  const tally = (vals: string[]) => {
    const m = new Map<string, number>();
    for (const v of vals) if (v) m.set(v, (m.get(v) || 0) + 1);
    return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8) as Bar[];
  };
  const details = leads.map((l: any) => {
    try {
      return JSON.parse(l.details || "{}");
    } catch {
      return {};
    }
  });
  const productsWanted = tally(details.flatMap((d: any) => (Array.isArray(d.products) ? d.products.map((p: string) => String(p).replace(/\s×\d+$/, "")) : [])));
  const sizesWanted = tally(details.flatMap((d: any) => (Array.isArray(d.sizes) ? d.sizes : [])));
  const cities = tally(leads.map((l: any) => (l.city || "").trim()));
  const usages = tally(details.map((d: any) => d.usage || ""));
  const sources = tally(leads.map((l: any) => (l.source || "direct").toLowerCase()));
  const bedsTotal = details.reduce((t: number, d: any) => t + (Number(d.beds) || 0), 0);
  const visitors30 = new Set(events.map((e: any) => e.visitorId).filter(Boolean)).size;

  // ---- Phase e-commerce ---------------------------------------------------
  const sales = finance.sales.filter((s) => !s.cancelled);
  const revenueByCurrency = sales.reduce<Record<string, number>>((m, s) => ((m[s.currency] = (m[s.currency] || 0) + s.total), m), {});
  const paid = sales.filter((s) => s.paid).length;
  const invoiced = sales.filter((s) => s.invoiceId).length;

  // ---- Catalogue & stock --------------------------------------------------
  const active = catalog.products.filter((p) => p.isActive);
  const complete = active.filter((p) => p.image && p.descriptionFr && p.basePrice > 0 && p.variants.length > 0);
  const lowM = Number(settings.lowStockMeters) || 50;
  const lowU = Number(settings.lowStockUnits) || 10;
  const variants = active.flatMap((p) => p.variants.map((v) => ({ p, v })));
  const healthy = variants.filter(({ p, v }) => v.stockLevel >= (p.unit === "m" ? lowM : lowU));
  const out = variants.filter(({ v }) => v.stockLevel <= 0);
  const missing = {
    image: active.filter((p) => !p.image).length,
    description: active.filter((p) => !p.descriptionFr).length,
    price: active.filter((p) => !(p.basePrice > 0)).length,
    variants: active.filter((p) => p.variants.length === 0).length,
  };

  // ---- Administration -----------------------------------------------------
  const legalFilled = LEGAL_FIELDS.filter((k) => String((settings as Record<string, string>)[k] || "").trim()).length;
  const monthKey = new Date().toISOString().slice(0, 7);
  const expensesMonth = finance.expenses.filter((e) => e.date.startsWith(monthKey));
  const openTasks = tasks.filter((t) => !t.done);
  const lateTasks = openTasks.filter((t) => t.due && t.due < new Date().toISOString().slice(0, 10));

  const progress = {
    leadsHandled: { value: pct(handled, leads.length), label: "Demandes traitées", detail: `${handled} / ${leads.length}` },
    quoteRate: { value: pct(quoted, leads.length), label: "Devis envoyés", detail: `${quoted} / ${leads.length}` },
    winRate: { value: pct(won, quoted), label: "Devis gagnés", detail: `${won} / ${quoted}` },
    catalog: { value: pct(complete.length, active.length), label: "Fiches produit complètes", detail: `${complete.length} / ${active.length}` },
    stock: { value: pct(healthy.length, variants.length), label: "Références au-dessus du seuil", detail: `${healthy.length} / ${variants.length}` },
    invoiced: { value: pct(invoiced, sales.length), label: "Commandes facturées", detail: `${invoiced} / ${sales.length}` },
    cashed: { value: pct(paid, sales.length), label: "Commandes encaissées", detail: `${paid} / ${sales.length}` },
    legal: { value: pct(legalFilled, LEGAL_FIELDS.length), label: "Identité légale (factures)", detail: `${legalFilled} / ${LEGAL_FIELDS.length}` },
    tasks: { value: pct(tasks.filter((t) => t.done).length, tasks.length), label: "Tâches terminées", detail: `${tasks.filter((t) => t.done).length} / ${tasks.length}` },
  };
  // Health score: weighted mean of what matters most right now
  const weights: [keyof typeof progress, number][] = [
    ["leadsHandled", 3],
    ["legal", 2],
    ["catalog", 2],
    ["stock", 2],
    ["invoiced", 1],
  ];
  const usable = weights.filter(([k]) => !(k === "invoiced" && sales.length === 0) && !(k === "leadsHandled" && leads.length === 0));
  const health = usable.length ? Math.round(usable.reduce((t, [k, w]) => t + progress[k].value * w, 0) / usable.reduce((t, [, w]) => t + w, 0)) : 0;

  return {
    generatedAt: new Date(now).toISOString(),
    health,
    progress,
    devis: {
      total: leads.length,
      new: newLeads,
      overdue: overdue.length,
      overdueNames: overdue.slice(0, 5).map((l: any) => `${l.name} (${l.reference})`),
      byStatus: ["NEW", "CONTACTED", "QUOTED", "WON", "LOST"].map((s) => ({ name: s, value: byStatus(s) })),
      // Visitors (tracked, consented) who sent a request ÷ visitors over 30 days
      conversion: visitors30
        ? Math.min(100, Math.round((new Set(leads.filter((l: any) => l.visitorId && now - new Date(l.at).getTime() < 30 * DAY).map((l: any) => l.visitorId)).size / visitors30) * 1000) / 10)
        : 0,
      visitors30,
      bedsTotal,
      productsWanted,
      sizesWanted,
      cities,
      usages,
      sources,
      series,
    },
    ecommerce: {
      orders: sales.length,
      b2b: sales.filter((s) => s.segment === "B2B").length,
      b2c: sales.filter((s) => s.segment === "B2C").length,
      revenueByCurrency,
      pending: sales.filter((s) => (s.source === "SHOP" ? ["NEW", "CONFIRMED"] : ["PENDING", "PAID", "PROCESSING"]).includes(s.status)).length,
      toInvoice: sales.filter((s) => !s.invoiceId).length,
      testHidden: finance.testSales.length,
    },
    catalog: {
      active: active.length,
      total: catalog.products.length,
      categories: catalog.categories.length,
      missing,
      variants: variants.length,
      low: variants.length - healthy.length,
      out: out.length,
      meters: active.filter((p) => p.unit === "m").reduce((t, p) => t + p.stock, 0),
      units: active.filter((p) => p.unit === "u").reduce((t, p) => t + p.stock, 0),
      lowList: variants
        .filter(({ p, v }) => v.stockLevel < (p.unit === "m" ? lowM : lowU))
        .slice(0, 6)
        .map(({ p, v }) => ({ name: p.nameFr, sku: v.sku, stock: v.stockLevel, unit: p.unit })),
    },
    finance: {
      invoices: finance.invoices.length,
      unpaidInvoices: finance.invoices.filter((i) => i.status === "ISSUED").length,
      expensesMonth: expensesMonth.length,
      expensesReady: finance.ready,
    },
    team: {
      admins: users.filter((u: any) => u.role === "ADMIN").length,
      pros: users.filter((u: any) => ["ARCHITECT", "DECORATOR", "HOTEL"].includes(u.role)).length,
      customers: users.filter((u: any) => u.role === "CUSTOMER").length,
      openTasks: openTasks.length,
      lateTasks: lateTasks.length,
    },
    legalMissing: LEGAL_FIELDS.filter((k) => !String((settings as Record<string, string>)[k] || "").trim()),
  };
}
export type Insights = Awaited<ReturnType<typeof getInsights>>;

// ---------------------------------------------------------------------------
// Copilot diagnosis — what we have, what is missing, what to do and when
// ---------------------------------------------------------------------------

export type Recommendation = {
  id: string;
  area: "devis" | "ecommerce" | "stock" | "catalogue" | "finance" | "administration" | "marketing";
  severity: "critical" | "high" | "normal";
  horizon: "today" | "week" | "month";
  profile: Profile;
  title: string;
  why: string;
  section: string;
};

const LEGAL_LABEL: Record<string, string> = {
  legalName: "raison sociale",
  address: "adresse",
  city: "ville",
  phone: "téléphone",
  email: "email",
  ice: "ICE",
  identifiantFiscal: "IF",
  rc: "RC",
  patente: "patente",
  bank: "banque",
  rib: "RIB",
};

export function diagnose(i: Insights) {
  const r: Recommendation[] = [];
  const add = (x: Recommendation) => r.push(x);

  if (i.devis.overdue > 0)
    add({
      id: "leads-overdue",
      area: "devis",
      severity: "critical",
      horizon: "today",
      profile: "commercial",
      title: `Rappeler ${i.devis.overdue} demande(s) de devis en attente depuis plus de 24 h`,
      why: `Une demande non rappelée sous 24 h perd la plupart de ses chances. En attente : ${i.devis.overdueNames.join(", ")}.`,
      section: "leads",
    });
  else if (i.devis.new > 0)
    add({ id: "leads-new", area: "devis", severity: "high", horizon: "today", profile: "commercial", title: `Contacter les ${i.devis.new} nouvelle(s) demande(s)`, why: "Répondre vite, par WhatsApp de préférence, avec une proposition chiffrée.", section: "leads" });

  const contacted = i.devis.byStatus.find((s) => s.name === "CONTACTED")?.value || 0;
  if (contacted > 0)
    add({ id: "leads-quote", area: "devis", severity: "high", horizon: "week", profile: "commercial", title: `Envoyer un devis aux ${contacted} demande(s) déjà contactée(s)`, why: "Ces clients attendent un prix : passez-les au statut « Devis envoyé » une fois le devis transmis.", section: "leads" });

  const quoted = i.devis.byStatus.find((s) => s.name === "QUOTED")?.value || 0;
  if (quoted > 0)
    add({ id: "leads-follow", area: "devis", severity: "normal", horizon: "week", profile: "commercial", title: `Relancer ${quoted} devis envoyé(s) sans réponse`, why: "Une relance 3 à 5 jours après l'envoi augmente nettement le taux de signature.", section: "leads" });

  if (i.legalMissing.length)
    add({
      id: "legal",
      area: "administration",
      severity: i.legalMissing.includes("ice") || i.legalMissing.includes("identifiantFiscal") ? "critical" : "high",
      horizon: "today",
      profile: "finance",
      title: "Compléter l'identité légale de l'entreprise",
      why: `Manquant : ${i.legalMissing.map((k) => LEGAL_LABEL[k] || k).join(", ")}. Obligatoire pour des factures conformes DGI.`,
      section: "settings",
    });

  if (i.catalog.out > 0)
    add({ id: "stock-out", area: "stock", severity: "critical", horizon: "today", profile: "atelier", title: `${i.catalog.out} référence(s) en rupture`, why: "Réapprovisionner ou masquer ces références pour éviter des commandes impossibles.", section: "stock" });
  if (i.catalog.low > i.catalog.out)
    add({
      id: "stock-low",
      area: "stock",
      severity: "high",
      horizon: "week",
      profile: "atelier",
      title: `Réapprovisionner ${i.catalog.low - i.catalog.out} référence(s) sous le seuil`,
      why: i.catalog.lowList.map((l) => `${l.name} (${l.stock} ${l.unit === "m" ? "m" : "u."})`).join(", "),
      section: "stock",
    });

  const miss = i.catalog.missing;
  if (miss.image || miss.description || miss.price || miss.variants)
    add({
      id: "catalog-complete",
      area: "catalogue",
      severity: "normal",
      horizon: "month",
      profile: "atelier",
      title: "Compléter les fiches produit",
      why: [miss.image && `${miss.image} sans photo`, miss.description && `${miss.description} sans description`, miss.price && `${miss.price} sans prix`, miss.variants && `${miss.variants} sans variante`].filter(Boolean).join(" · "),
      section: "catalog",
    });

  if (i.ecommerce.toInvoice > 0)
    add({ id: "invoice", area: "finance", severity: "high", horizon: "week", profile: "finance", title: `Facturer ${i.ecommerce.toInvoice} commande(s)`, why: "Chaque vente doit avoir sa facture numérotée.", section: "finance-invoices" });
  if (i.finance.unpaidInvoices > 0)
    add({ id: "unpaid", area: "finance", severity: "high", horizon: "week", profile: "finance", title: `Encaisser ${i.finance.unpaidInvoices} facture(s) émise(s)`, why: "Suivre les paiements et marquer les factures payées.", section: "finance-payments" });
  if (i.finance.expensesReady && i.finance.expensesMonth === 0)
    add({ id: "expenses", area: "finance", severity: "normal", horizon: "month", profile: "finance", title: "Saisir les charges du mois", why: "Sans charges, le résultat affiché est faux.", section: "finance-expenses" });
  if (i.ecommerce.testHidden > 0)
    add({ id: "demo-orders", area: "ecommerce", severity: "normal", horizon: "month", profile: "direction", title: `Nettoyer ${i.ecommerce.testHidden} commande(s) de démo`, why: "Elles sont exclues des chiffres mais encombrent l'atelier.", section: "workshop" });
  if (i.ecommerce.orders === 0)
    add({ id: "first-sale", area: "ecommerce", severity: "normal", horizon: "month", profile: "marketing", title: "Lancer la boutique : première commande en ligne", why: "Aucune commande réelle : mettre en avant 3 produits phares et un code de bienvenue.", section: "promos" });

  if (i.devis.visitors30 > 0 && i.devis.conversion < 2)
    add({ id: "conversion", area: "marketing", severity: "normal", horizon: "month", profile: "marketing", title: `Améliorer la conversion (${i.devis.conversion} %)`, why: "Moins de 2 % des visiteurs demandent un devis : tester un nouveau visuel ou une accroche sur demande-lit.", section: "visitors" });
  if (i.team.lateTasks > 0)
    add({ id: "late-tasks", area: "administration", severity: "high", horizon: "today", profile: "direction", title: `${i.team.lateTasks} tâche(s) en retard`, why: "Réassigner ou replanifier.", section: "overview" });

  const have = [
    `${i.devis.total} demande(s) de devis, ${i.devis.bedsTotal} lit(s) demandés`,
    `${i.catalog.active} produit(s) actif(s), ${Math.round(i.catalog.meters)} m de tissu, ${i.catalog.units} pièce(s)`,
    `${i.ecommerce.orders} commande(s) réelle(s) (${i.ecommerce.b2b} B2B · ${i.ecommerce.b2c} B2C)`,
    `${i.team.pros} partenaire(s) pro, ${i.team.customers} client(s) inscrit(s)`,
    `${i.finance.invoices} facture(s) émise(s)`,
  ];
  const order = { critical: 0, high: 1, normal: 2 };
  r.sort((a, b) => order[a.severity] - order[b.severity]);
  return { have, recommendations: r };
}
