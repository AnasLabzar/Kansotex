// =============================================================================
// ADMIN COMMERCE — catalogue, stock, workshop, customers, finance, settings
// Server only. Amounts are stored in EUR (catalogue & orders) unless a row
// carries its own currency (expenses default to MAD). Conversion for display
// happens in the browser with live rates.
// =============================================================================
/* eslint-disable @typescript-eslint/no-explicit-any */

import { db } from "@/prisma/db";
import { toOrderRow, type OrderRow } from "@/lib/adminData";

const orm = db.orm.public as any;

export const iso = (v: unknown): string => {
  if (!v) return "";
  // Postgres text form: "2026-10-03 21:38:00.399+00" → ISO with a full "+00:00" offset
  const s = String(v).trim().replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
};

/** True when the error means "table does not exist" (migration not applied yet). */
export function isMissingTable(err: unknown): boolean {
  const m = String((err as any)?.message || err || "").toLowerCase();
  return m.includes("does not exist") || m.includes("42p01") || m.includes("relation") || m.includes("undefined_table");
}

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Settings (key/value)
// ---------------------------------------------------------------------------

export const DEFAULT_SETTINGS = {
  companyName: "Kansotex",
  legalName: "",
  address: "",
  city: "Marrakech",
  country: "Maroc",
  phone: "",
  email: "",
  website: "www.kansotex.com",
  ice: "",
  identifiantFiscal: "",
  rc: "",
  patente: "",
  cnss: "",
  bank: "",
  rib: "",
  tvaRate: "20",
  invoicePrefix: "FA",
  paymentTermsDays: "30",
  invoiceFooter: "Merci pour votre confiance. Maison Kansotex — Marrakech.",
  lowStockMeters: "50",
  lowStockUnits: "10",
  orderNotifyEmail: "",
};
export type Settings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<{ settings: Settings; ready: boolean }> {
  try {
    const rows: { key: string; value: string }[] = await orm.Setting.all();
    const s: Settings = { ...DEFAULT_SETTINGS };
    for (const r of rows) if (r.key in s) (s as any)[r.key] = r.value;
    return { settings: s, ready: true };
  } catch {
    return { settings: { ...DEFAULT_SETTINGS }, ready: false };
  }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  for (const [key, raw] of Object.entries(patch)) {
    if (!(key in DEFAULT_SETTINGS)) continue;
    const value = String(raw ?? "").slice(0, 600);
    const existing = await orm.Setting.where({ key }).first();
    if (existing) await orm.Setting.where({ key }).update({ value });
    else await orm.Setting.create({ key, value });
  }
  return (await getSettings()).settings;
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export type Lot = { id: string; lotNumber: string; stockLength: number; isExhausted: boolean };
export type Variant = {
  id: string;
  productId: string;
  sku: string;
  colorNameFr: string | null;
  colorHex: string | null;
  size: string | null;
  stockLevel: number;
  lots: Lot[];
};
export type Product = {
  id: string;
  slug: string;
  nameFr: string;
  nameEn: string | null;
  descriptionFr: string | null;
  type: string;
  isActive: boolean;
  basePrice: number;
  image: string | null;
  gallery: string[];
  categoryId: string;
  categoryName: string;
  composition: string | null;
  laize: number | null;
  weight: number | null;
  martindale: number | null;
  minOrderLength: number | null;
  variants: Variant[];
  stock: number;
  unit: "m" | "u";
  createdAt: string;
};
export type Category = { id: string; slug: string; nameFr: string; nameEn: string | null; descriptionFr: string | null; productCount: number };

export async function getCatalog() {
  const [products, categories, variants, metas, lots] = await Promise.all([
    orm.Product.all(),
    orm.Category.all(),
    orm.ProductVariant.all(),
    orm.ProductMetadata.all(),
    safe(orm.DyeLot.all(), [] as any[]),
  ]);
  const catById = new Map<string, any>(categories.map((c: any) => [c.id, c]));
  const list: Product[] = products.map((p: any) => {
    const meta = metas.find((m: any) => m.productId === p.id) || {};
    const vs: Variant[] = variants
      .filter((v: any) => v.productId === p.id)
      .map((v: any) => ({
        id: v.id,
        productId: v.productId,
        sku: v.sku,
        colorNameFr: v.colorNameFr ?? null,
        colorHex: v.colorHex ?? null,
        size: v.size ?? null,
        stockLevel: Number(v.stockLevel) || 0,
        lots: lots
          .filter((l: any) => l.variantId === v.id)
          .map((l: any) => ({ id: l.id, lotNumber: l.lotNumber, stockLength: Number(l.stockLength) || 0, isExhausted: !!l.isExhausted })),
      }))
      .sort((a: Variant, b: Variant) => a.sku.localeCompare(b.sku));
    return {
      id: p.id,
      slug: p.slug,
      nameFr: p.nameFr,
      nameEn: p.nameEn ?? null,
      descriptionFr: p.descriptionFr ?? null,
      type: p.type,
      isActive: p.isActive !== false,
      basePrice: Number(p.basePrice) || 0,
      image: p.image ?? null,
      gallery: p.gallery || [],
      categoryId: p.categoryId,
      categoryName: catById.get(p.categoryId)?.nameFr || "Sans collection",
      composition: meta.composition ?? null,
      laize: meta.laize ?? null,
      weight: meta.weight ?? null,
      martindale: meta.martindale ?? null,
      minOrderLength: meta.minOrderLength ?? null,
      variants: vs,
      stock: vs.reduce((s, v) => s + v.stockLevel, 0),
      unit: p.type === "FABRIC_BY_METER" ? "m" : "u",
      createdAt: iso(p.createdAt),
    };
  });
  list.sort((a, b) => a.categoryName.localeCompare(b.categoryName) || a.nameFr.localeCompare(b.nameFr));
  const cats: Category[] = categories
    .map((c: any) => ({
      id: c.id,
      slug: c.slug,
      nameFr: c.nameFr,
      nameEn: c.nameEn ?? null,
      descriptionFr: c.descriptionFr ?? null,
      productCount: list.filter((p) => p.categoryId === c.id).length,
    }))
    .sort((a: Category, b: Category) => a.nameFr.localeCompare(b.nameFr));
  return { products: list, categories: cats };
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const num = (v: unknown, fallback: number | null = null) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : fallback;
};
const str = (v: unknown, max = 400) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : null;
};

export async function createProduct(body: any) {
  const nameFr = str(body.nameFr, 160);
  if (!nameFr) throw new Error("Le nom est requis.");
  if (!body.categoryId) throw new Error("Choisissez une collection.");
  const slug = slugify(body.slug || nameFr);
  if (await orm.Product.where({ slug }).first()) throw new Error("Ce slug existe déjà.");
  const type = ["FABRIC_BY_METER", "FINISHED_GOOD", "SAMPLE"].includes(body.type) ? body.type : "FINISHED_GOOD";
  const created = await orm.Product.create({
    slug,
    nameFr,
    nameEn: str(body.nameEn, 160),
    descriptionFr: str(body.descriptionFr, 4000),
    type,
    isActive: body.isActive !== false,
    basePrice: num(body.basePrice, 0),
    image: str(body.image, 400),
    categoryId: body.categoryId,
  });
  const product = Array.isArray(created) ? created[0] : created;
  await orm.ProductMetadata.create({
    productId: product.id,
    composition: str(body.composition, 200),
    laize: num(body.laize),
    weight: num(body.weight),
    martindale: num(body.martindale) == null ? null : Math.round(num(body.martindale) as number),
    minOrderLength: type === "FABRIC_BY_METER" ? 1 : null,
    cutIncrement: type === "FABRIC_BY_METER" ? 0.1 : null,
  });
  const sku = str(body.sku, 60) || `KTX-${slug.slice(0, 10).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  await orm.ProductVariant.create({
    productId: product.id,
    sku,
    colorNameFr: str(body.colorNameFr, 60) || "Standard",
    size: str(body.size, 40),
    stockLevel: 0,
  });
  return product.id as string;
}

export async function updateProduct(body: any) {
  const id = String(body.id || "");
  const p = await orm.Product.where({ id }).first();
  if (!p) throw new Error("Produit introuvable.");
  const update: any = {};
  if (body.nameFr !== undefined) update.nameFr = str(body.nameFr, 160) || p.nameFr;
  if (body.nameEn !== undefined) update.nameEn = str(body.nameEn, 160);
  if (body.descriptionFr !== undefined) update.descriptionFr = str(body.descriptionFr, 4000);
  if (body.basePrice !== undefined) update.basePrice = Math.max(0, num(body.basePrice, p.basePrice) as number);
  if (body.categoryId) update.categoryId = String(body.categoryId);
  if (body.image !== undefined) update.image = str(body.image, 400);
  if (body.isActive !== undefined) update.isActive = !!body.isActive;
  if (body.type && ["FABRIC_BY_METER", "FINISHED_GOOD", "SAMPLE"].includes(body.type)) update.type = body.type;
  if (Object.keys(update).length) await orm.Product.where({ id }).update(update);

  const metaKeys = ["composition", "laize", "weight", "martindale"];
  if (metaKeys.some((k) => body[k] !== undefined)) {
    const m: any = {};
    if (body.composition !== undefined) m.composition = str(body.composition, 200);
    if (body.laize !== undefined) m.laize = num(body.laize);
    if (body.weight !== undefined) m.weight = num(body.weight);
    if (body.martindale !== undefined) m.martindale = num(body.martindale) == null ? null : Math.round(num(body.martindale) as number);
    const meta = await orm.ProductMetadata.where({ productId: id }).first();
    if (meta) await orm.ProductMetadata.where({ productId: id }).update(m);
    else await orm.ProductMetadata.create({ productId: id, ...m });
  }
}

export async function createVariant(body: any) {
  const productId = String(body.productId || "");
  if (!(await orm.Product.where({ id: productId }).first())) throw new Error("Produit introuvable.");
  const sku = str(body.sku, 60);
  if (!sku) throw new Error("Le SKU est requis.");
  if (await orm.ProductVariant.where({ sku }).first()) throw new Error("Ce SKU existe déjà.");
  await orm.ProductVariant.create({
    productId,
    sku,
    colorNameFr: str(body.colorNameFr, 60),
    colorHex: str(body.colorHex, 9),
    size: str(body.size, 40),
    stockLevel: 0,
  });
}

export async function saveCategory(body: any) {
  const nameFr = str(body.nameFr, 120);
  if (!nameFr) throw new Error("Le nom est requis.");
  const data = { nameFr, nameEn: str(body.nameEn, 120), descriptionFr: str(body.descriptionFr, 1000) };
  if (body.id) {
    await orm.Category.where({ id: String(body.id) }).update(data);
    return;
  }
  const slug = slugify(body.slug || nameFr);
  if (await orm.Category.where({ slug }).first()) throw new Error("Ce slug existe déjà.");
  await orm.Category.create({ slug, ...data });
}

// ---------------------------------------------------------------------------
// Stock
// ---------------------------------------------------------------------------

export type Movement = {
  id: string;
  productId: string;
  variantId: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  lotNumber: string | null;
  location: string | null;
  reference: string | null;
  note: string | null;
  author: string | null;
  createdAt: string;
};

export async function listMovements(limit = 300): Promise<{ movements: Movement[]; ready: boolean }> {
  try {
    const rows = await orm.StockMovement.orderBy((m: any) => m.createdAt.desc()).limit(limit).all();
    return {
      ready: true,
      movements: rows.map((m: any) => ({
        id: m.id,
        productId: m.productId,
        variantId: m.variantId,
        type: m.type,
        quantity: Number(m.quantity) || 0,
        balanceAfter: Number(m.balanceAfter) || 0,
        lotNumber: m.lotNumber ?? null,
        location: m.location ?? null,
        reference: m.reference ?? null,
        note: m.note ?? null,
        author: m.author ?? null,
        createdAt: iso(m.createdAt),
      })),
    };
  } catch {
    return { movements: [], ready: false };
  }
}

const MOVE_TYPES = ["RECEIPT", "ADJUSTMENT", "SALE", "RETURN", "LOSS"] as const;

/**
 * Applies a stock change to a variant and logs it.
 * mode "delta": quantity is added (signed). mode "set": stock becomes quantity (inventory count).
 */
export async function moveStock(body: any, author: string | null) {
  const variantId = String(body.variantId || "");
  const v = await orm.ProductVariant.where({ id: variantId }).first();
  if (!v) throw new Error("Variante introuvable.");
  const q = num(body.quantity);
  if (q == null) throw new Error("Quantité invalide.");
  const type = MOVE_TYPES.includes(body.type) ? body.type : "ADJUSTMENT";
  const current = Number(v.stockLevel) || 0;
  let delta = body.mode === "set" ? q - current : q;
  if (type === "SALE" || type === "LOSS") delta = -Math.abs(delta);
  if (type === "RECEIPT" || type === "RETURN") delta = Math.abs(delta);
  if (!delta) throw new Error("Aucun changement de stock.");
  const balance = Math.max(0, Math.round((current + delta) * 100) / 100);
  await orm.ProductVariant.where({ id: variantId }).update({ stockLevel: balance });

  const lotNumber = str(body.lotNumber, 60);
  if (type === "RECEIPT" && lotNumber) {
    await safe(orm.DyeLot.create({ variantId, lotNumber, stockLength: Math.abs(delta), isExhausted: false }), null);
  }
  let logged = true;
  try {
    await orm.StockMovement.create({
      productId: v.productId,
      variantId,
      type,
      quantity: Math.round(delta * 100) / 100,
      balanceAfter: balance,
      lotNumber,
      location: str(body.location, 60),
      reference: str(body.reference, 80),
      note: str(body.note, 500),
      author,
    });
  } catch {
    logged = false;
  }
  return { balance, logged };
}

export async function setLotExhausted(id: string, isExhausted: boolean) {
  await orm.DyeLot.where({ id }).update({ isExhausted });
}

// ---------------------------------------------------------------------------
// Workshop: B2B orders (Order) & quotes (Quote)
// ---------------------------------------------------------------------------

export type B2BOrder = {
  id: string;
  reference: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  userId: string | null;
  customer: { name: string; company: string | null; email: string | null; role: string | null; ice: string | null; discount: number } | null;
  lines: { variantId: string; quantity: number; unitPrice: number; label: string }[];
  segment: "B2B" | "B2C";
  test: boolean;
};

const PRO_ROLES = ["ARCHITECT", "DECORATOR", "HOTEL"];

/**
 * Demo / test data guard: an order with no line, no customer, or placed by the
 * team itself is not a real sale and must never feed revenue or KPIs.
 */
function isTestB2B(u: any, lineCount: number) {
  return lineCount === 0 || !u || u.role === "ADMIN";
}
function isTestShop(o: any, adminEmails: Set<string>) {
  return (Number(o.itemsCount) || 0) === 0 || (!!o.email && adminEmails.has(String(o.email).toLowerCase()));
}
/** B2B vs B2C is read from the order itself (pro account, company, ICE), not from the table it lives in. */
function segmentOfShop(o: any): "B2B" | "B2C" {
  return o.customerType === "pro" || o.company || o.iceNumber ? "B2B" : "B2C";
}
function segmentOfUser(u: any): "B2B" | "B2C" {
  return u && (PRO_ROLES.includes(u.role) || u.companyName || u.siret) ? "B2B" : "B2C";
}
function countBy<T>(rows: T[], key: (r: T) => string) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) || 0) + 1);
  return m;
}

function userName(u: any) {
  return u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email : "";
}

export async function getWorkshop() {
  const [orders, users, lines, quotes, variants, products] = await Promise.all([
    orm.Order.orderBy((o: any) => o.createdAt.desc()).all(),
    orm.User.all(),
    safe(orm.OrderLine.all(), [] as any[]),
    safe(orm.Quote.orderBy((o: any) => o.createdAt.desc()).all(), [] as any[]),
    orm.ProductVariant.all(),
    orm.Product.all(),
  ]);
  const uById = new Map<string, any>(users.map((u: any) => [u.id, u]));
  const vById = new Map<string, any>(variants.map((v: any) => [v.id, v]));
  const pById = new Map<string, any>(products.map((p: any) => [p.id, p]));
  const customer = (id: string | null) => {
    const u = id ? uById.get(id) : null;
    return u
      ? { name: userName(u), company: u.companyName ?? null, email: u.email, role: u.role, ice: u.siret ?? null, discount: Number(u.tradeDiscount) || 0 }
      : null;
  };
  const b2b: B2BOrder[] = orders.map((o: any) => ({
    id: o.id,
    reference: String(o.id).toUpperCase(),
    status: o.status,
    totalAmount: Number(o.totalAmount) || 0,
    createdAt: iso(o.createdAt),
    updatedAt: iso(o.updatedAt),
    userId: o.userId ?? null,
    customer: customer(o.userId),
    segment: segmentOfUser(o.userId ? uById.get(o.userId) : null),
    test: isTestB2B(o.userId ? uById.get(o.userId) : null, lines.filter((l: any) => l.orderId === o.id).length),
    lines: lines
      .filter((l: any) => l.orderId === o.id)
      .map((l: any) => {
        const v = vById.get(l.variantId);
        const p = v ? pById.get(v.productId) : null;
        return {
          variantId: l.variantId,
          quantity: Number(l.quantity) || 0,
          unitPrice: Number(l.unitPrice) || 0,
          label: [p?.nameFr, v?.colorNameFr, v?.size].filter(Boolean).join(" · ") || l.variantId,
        };
      }),
  }));
  const qs = quotes.map((q: any) => ({
    id: q.id,
    reference: `DEV-${String(q.id).slice(-6).toUpperCase()}`,
    status: q.status,
    pdfUrl: q.pdfUrl ?? null,
    createdAt: iso(q.createdAt),
    customer: customer(q.userId),
  }));
  return { orders: b2b, quotes: qs };
}

export const B2B_STATUSES = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
export const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "REJECTED"];

// ---------------------------------------------------------------------------
// Customers (CRM view across accounts, shop orders, B2B orders and leads)
// ---------------------------------------------------------------------------

export async function getCustomers() {
  const [users, shop, orders, leads] = await Promise.all([
    orm.User.all(),
    safe(orm.ShopOrder.all(), [] as any[]),
    orm.Order.all(),
    safe(orm.Lead.all(), [] as any[]),
  ]);
  {
    const lineCount = countBy(await safe(orm.OrderLine.all(), [] as any[]), (l: any) => l.orderId);
    const uMap = new Map<string, any>(users.map((u: any) => [u.id, u]));
    const admins = new Set<string>(users.filter((u: any) => u.role === "ADMIN" && u.email).map((u: any) => String(u.email).toLowerCase()));
    const realOrders = orders.filter((o: any) => !isTestB2B(o.userId ? uMap.get(o.userId) : null, lineCount.get(o.id) || 0));
    const realShop = shop.filter((o: any) => !isTestShop(o, admins));
    orders.splice(0, orders.length, ...realOrders);
    shop.splice(0, shop.length, ...realShop);
  }
  type C = {
    key: string;
    name: string;
    email: string | null;
    phone: string | null;
    company: string | null;
    city: string | null;
    role: string;
    isPro: boolean;
    verified: boolean;
    discount: number;
    userId: string | null;
    orders: number;
    spent: number;
    leads: number;
    firstSeen: string;
    lastActivity: string;
  };
  const map = new Map<string, C>();
  const keyOf = (email?: string | null, phone?: string | null, name?: string) =>
    (email && email.toLowerCase().trim()) || (phone && phone.replace(/\D/g, "")) || `name:${(name || "").toLowerCase()}`;
  const touch = (k: string, init: () => C, at: string) => {
    let c = map.get(k);
    if (!c) {
      c = init();
      map.set(k, c);
    }
    if (at) {
      if (!c.firstSeen || at < c.firstSeen) c.firstSeen = at;
      if (!c.lastActivity || at > c.lastActivity) c.lastActivity = at;
    }
    return c;
  };
  const blank = (k: string, name: string): C => ({
    key: k,
    name,
    email: null,
    phone: null,
    company: null,
    city: null,
    role: "CUSTOMER",
    isPro: false,
    verified: false,
    discount: 0,
    userId: null,
    orders: 0,
    spent: 0,
    leads: 0,
    firstSeen: "",
    lastActivity: "",
  });

  const userById = new Map<string, any>();
  const buyers = new Set(orders.map((o: any) => o.userId).filter(Boolean));
  for (const u of users) {
    // Team accounts only appear when they placed orders (e.g. on behalf of a client)
    if (u.role === "ADMIN" && !buyers.has(u.id)) continue;
    userById.set(u.id, u);
    const k = keyOf(u.email);
    const c = touch(k, () => blank(k, userName(u)), iso(u.createdAt));
    Object.assign(c, {
      name: userName(u) || c.name,
      email: u.email,
      company: u.companyName ?? c.company,
      role: u.role,
      isPro: ["ARCHITECT", "DECORATOR", "HOTEL"].includes(u.role),
      verified: !!u.isVerifiedPro,
      discount: Number(u.tradeDiscount) || 0,
      userId: u.id,
    });
  }
  for (const o of shop) {
    const k = keyOf(o.email, o.phone, `${o.firstName} ${o.lastName}`);
    const c = touch(k, () => blank(k, `${o.firstName} ${o.lastName}`.trim()), iso(o.createdAt));
    c.email = c.email || o.email || null;
    c.phone = c.phone || o.phone || null;
    c.company = c.company || o.company || null;
    c.city = c.city || o.city || null;
    if (o.customerType === "pro") c.isPro = true;
    if (o.status !== "CANCELLED") {
      c.orders += 1;
      c.spent += Number(o.total) || 0;
    }
  }
  for (const o of orders) {
    const u = o.userId ? userById.get(o.userId) : null;
    if (!u) continue;
    const c = map.get(keyOf(u.email));
    if (!c) continue;
    touch(c.key, () => c, iso(o.createdAt));
    if (o.status !== "CANCELLED") {
      c.orders += 1;
      c.spent += Number(o.totalAmount) || 0;
    }
  }
  for (const l of leads) {
    if (l.status === "SPAM") continue;
    const k = keyOf(l.email, l.phone, l.name);
    const c = touch(k, () => blank(k, l.name), iso(l.createdAt));
    c.phone = c.phone || l.phone || null;
    c.email = c.email || l.email || null;
    c.city = c.city || l.city || null;
    c.leads += 1;
  }
  const customers = [...map.values()].sort((a, b) => b.spent - a.spent || b.lastActivity.localeCompare(a.lastActivity));
  return { customers };
}

// ---------------------------------------------------------------------------
// Finance: invoices, payments, expenses
// ---------------------------------------------------------------------------

export type InvoiceLine = { label: string; quantity: number; unitPrice: number; total: number };
export type Invoice = {
  id: string;
  number: string;
  source: "SHOP" | "B2B";
  orderId: string;
  orderRef: string;
  customerName: string;
  customerCompany: string | null;
  customerIce: string | null;
  customerEmail: string | null;
  customerAddress: string | null;
  lines: InvoiceLine[];
  totalHt: number;
  tva: number;
  totalTtc: number;
  tvaRate: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
};

export function toInvoice(r: any): Invoice {
  let lines: InvoiceLine[] = [];
  try {
    lines = JSON.parse(r.lines || "[]");
  } catch {
    lines = [];
  }
  return {
    id: r.id,
    number: r.number,
    source: r.source,
    orderId: r.orderId,
    orderRef: r.orderRef,
    customerName: r.customerName,
    customerCompany: r.customerCompany ?? null,
    customerIce: r.customerIce ?? null,
    customerEmail: r.customerEmail ?? null,
    customerAddress: r.customerAddress ?? null,
    lines,
    totalHt: Number(r.totalHt) || 0,
    tva: Number(r.tva) || 0,
    totalTtc: Number(r.totalTtc) || 0,
    tvaRate: Number(r.tvaRate) || 0,
    currency: r.currency || "EUR",
    status: r.status,
    paymentMethod: r.paymentMethod ?? null,
    paidAt: r.paidAt ?? null,
    notes: r.notes ?? null,
    createdAt: iso(r.createdAt),
  };
}

export type Expense = {
  id: string;
  date: string;
  category: string;
  label: string;
  supplier: string | null;
  amount: number;
  currency: string;
  note: string | null;
  author: string | null;
  createdAt: string;
};

/** Normalised sales line used by revenue & payments views (both channels). */
export type Sale = {
  id: string;
  source: "SHOP" | "B2B";
  reference: string;
  customer: string;
  company: string | null;
  status: string;
  paid: boolean;
  cancelled: boolean;
  paymentMethod: string | null;
  total: number;
  currency: string;
  createdAt: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  /** Read from the order content: pro account / company / ICE → B2B */
  segment: "B2B" | "B2C";
  /** Where it was placed */
  channel: "Site" | "Espace pro";
  itemsCount: number;
  test: boolean;
};

const SHOP_PAID = ["PAID", "SHIPPED", "DELIVERED"];
const B2B_PAID = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

export async function getFinance() {
  const [shopRows, b2bRows, users] = await Promise.all([
    safe(orm.ShopOrder.orderBy((o: any) => o.createdAt.desc()).all(), [] as any[]),
    orm.Order.orderBy((o: any) => o.createdAt.desc()).all(),
    orm.User.all(),
  ]);
  const lineCount = countBy(await safe(orm.OrderLine.all(), [] as any[]), (l: any) => l.orderId);
  const adminEmails = new Set<string>(users.filter((u: any) => u.role === "ADMIN" && u.email).map((u: any) => String(u.email).toLowerCase()));
  let invoicesReady = true;
  let invoices: Invoice[] = [];
  let expenses: Expense[] = [];
  try {
    invoices = (await orm.Invoice.orderBy((i: any) => i.createdAt.desc()).all()).map(toInvoice);
  } catch {
    invoicesReady = false;
  }
  try {
    expenses = (await orm.Expense.orderBy((e: any) => e.date.desc()).all()).map((e: any) => ({
      id: e.id,
      date: e.date,
      category: e.category,
      label: e.label,
      supplier: e.supplier ?? null,
      amount: Number(e.amount) || 0,
      currency: e.currency || "MAD",
      note: e.note ?? null,
      author: e.author ?? null,
      createdAt: iso(e.createdAt),
    }));
  } catch {
    invoicesReady = false;
  }
  const invByOrder = new Map<string, Invoice>();
  for (const i of invoices) if (i.status !== "CANCELLED") invByOrder.set(`${i.source}:${i.orderId}`, i);
  const uById = new Map<string, any>(users.map((u: any) => [u.id, u]));

  const all: Sale[] = [
    ...shopRows.map((o: any) => {
      const inv = invByOrder.get(`SHOP:${o.id}`);
      return {
        id: o.id,
        source: "SHOP" as const,
        reference: o.reference,
        customer: `${o.firstName} ${o.lastName}`.trim(),
        company: o.company ?? null,
        status: o.status,
        paid: SHOP_PAID.includes(o.status) || inv?.status === "PAID",
        cancelled: o.status === "CANCELLED",
        paymentMethod: o.paymentMethod ?? null,
        total: Number(o.total) || 0,
        currency: o.currency || "EUR",
        createdAt: iso(o.createdAt),
        invoiceId: inv?.id ?? null,
        invoiceNumber: inv?.number ?? null,
        segment: segmentOfShop(o),
        channel: "Site" as const,
        itemsCount: Number(o.itemsCount) || 0,
        test: isTestShop(o, adminEmails),
      };
    }),
    ...b2bRows.map((o: any) => {
      const u = o.userId ? uById.get(o.userId) : null;
      const inv = invByOrder.get(`B2B:${o.id}`);
      return {
        id: o.id,
        source: "B2B" as const,
        reference: String(o.id).toUpperCase(),
        customer: userName(u) || "Client",
        company: u?.companyName ?? null,
        status: o.status,
        paid: B2B_PAID.includes(o.status) || inv?.status === "PAID",
        cancelled: o.status === "CANCELLED",
        paymentMethod: inv?.paymentMethod ?? (u && u.role !== "CUSTOMER" ? "pro_invoice" : null),
        total: Number(o.totalAmount) || 0,
        currency: "EUR",
        createdAt: iso(o.createdAt),
        invoiceId: inv?.id ?? null,
        invoiceNumber: inv?.number ?? null,
        segment: segmentOfUser(u),
        channel: "Espace pro" as const,
        itemsCount: lineCount.get(o.id) || 0,
        test: isTestB2B(u, lineCount.get(o.id) || 0),
      };
    }),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Only real orders feed revenue, payments and invoices; demo rows are reported apart
  return { sales: all.filter((x) => !x.test), testSales: all.filter((x) => x.test), invoices, expenses, ready: invoicesReady };
}

async function nextInvoiceNumber(prefix: string) {
  const year = new Date().getFullYear();
  const stem = `${prefix}-${year}-`;
  const all: { number: string }[] = await orm.Invoice.all();
  const max = all
    .map((i) => (i.number.startsWith(stem) ? parseInt(i.number.slice(stem.length), 10) : 0))
    .reduce((m, n) => (Number.isFinite(n) && n > m ? n : m), 0);
  return `${stem}${String(max + 1).padStart(4, "0")}`;
}

export async function createInvoice(body: any) {
  const source = body.source === "B2B" ? "B2B" : "SHOP";
  const orderId = String(body.orderId || "");
  const { settings } = await getSettings();
  const rate = (num(settings.tvaRate, 20) as number) / 100;

  const existing = (await orm.Invoice.where({ orderId }).all()).filter((i: any) => i.source === source && i.status !== "CANCELLED");
  if (existing.length) throw new Error(`Facture déjà émise : ${existing[0].number}.`);

  let draft: Omit<Invoice, "id" | "number" | "createdAt" | "status" | "paidAt" | "paymentMethod" | "notes"> & { paid: boolean; paymentMethod: string | null };
  if (source === "SHOP") {
    const o = await orm.ShopOrder.where({ id: orderId }).first();
    if (!o) throw new Error("Commande introuvable.");
    const r: OrderRow = toOrderRow(o);
    const lines: InvoiceLine[] = r.items.map((it) => {
      const q = Number(it.quantity) || 1;
      const p = Number(it.price) || 0;
      return { label: [it.name, it.color].filter(Boolean).join(" — ") || "Article", quantity: q, unitPrice: p, total: Math.round(q * p * 100) / 100 };
    });
    if (r.discount) lines.push({ label: "Remise", quantity: 1, unitPrice: -r.discount, total: -r.discount });
    if (r.shippingCost) lines.push({ label: "Livraison", quantity: 1, unitPrice: r.shippingCost, total: r.shippingCost });
    const ttc = r.total;
    draft = {
      source,
      orderId,
      orderRef: r.reference,
      customerName: `${r.firstName} ${r.lastName}`.trim(),
      customerCompany: r.company,
      customerIce: r.iceNumber,
      customerEmail: r.email,
      customerAddress: [r.address, r.apartment, r.city, r.country].filter(Boolean).join(", ") || null,
      lines,
      totalTtc: ttc,
      totalHt: Math.round((ttc / (1 + rate)) * 100) / 100,
      tva: Math.round((ttc - ttc / (1 + rate)) * 100) / 100,
      tvaRate: rate,
      currency: r.currency,
      paid: SHOP_PAID.includes(r.status),
      paymentMethod: r.paymentMethod,
    };
  } else {
    const o = await orm.Order.where({ id: orderId }).first();
    if (!o) throw new Error("Commande introuvable.");
    const u = o.userId ? await orm.User.where({ id: o.userId }).first() : null;
    const ws = await getWorkshop();
    const full = ws.orders.find((x) => x.id === orderId);
    const ttc = Number(o.totalAmount) || 0;
    const lines: InvoiceLine[] = full?.lines.length
      ? full.lines.map((l) => ({ label: l.label, quantity: l.quantity, unitPrice: l.unitPrice, total: Math.round(l.quantity * l.unitPrice * 100) / 100 }))
      : [{ label: `Commande atelier ${String(o.id).toUpperCase()} — fournitures & confection`, quantity: 1, unitPrice: ttc, total: ttc }];
    draft = {
      source,
      orderId,
      orderRef: String(o.id).toUpperCase(),
      customerName: userName(u) || "Client",
      customerCompany: u?.companyName ?? null,
      customerIce: u?.siret ?? null,
      customerEmail: u?.email ?? null,
      customerAddress: null,
      lines,
      totalTtc: ttc,
      totalHt: Math.round((ttc / (1 + rate)) * 100) / 100,
      tva: Math.round((ttc - ttc / (1 + rate)) * 100) / 100,
      tvaRate: rate,
      currency: "EUR",
      paid: B2B_PAID.includes(o.status),
      paymentMethod: u && u.role !== "CUSTOMER" ? "pro_invoice" : null,
    };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const number = await nextInvoiceNumber(settings.invoicePrefix || "FA");
    try {
      const { paid, lines, ...rest } = draft;
      const created = await orm.Invoice.create({
        ...rest,
        number,
        lines: JSON.stringify(lines),
        status: paid ? "PAID" : "ISSUED",
        paidAt: paid ? new Date().toISOString() : null,
      });
      return toInvoice(Array.isArray(created) ? created[0] : created);
    } catch (err) {
      if (!String((err as any)?.message || "").toLowerCase().includes("unique")) throw err;
    }
  }
  throw new Error("Numérotation indisponible, réessayez.");
}

export async function updateInvoice(body: any) {
  const id = String(body.id || "");
  const inv = await orm.Invoice.where({ id }).first();
  if (!inv) throw new Error("Facture introuvable.");
  const update: any = {};
  if (body.status && ["ISSUED", "PAID", "CANCELLED"].includes(body.status)) {
    update.status = body.status;
    update.paidAt = body.status === "PAID" ? inv.paidAt || new Date().toISOString() : null;
  }
  if (body.paymentMethod !== undefined) update.paymentMethod = str(body.paymentMethod, 40);
  if (body.notes !== undefined) update.notes = str(body.notes, 1000);
  await orm.Invoice.where({ id }).update(update);
  return toInvoice(await orm.Invoice.where({ id }).first());
}

export async function getInvoice(id: string) {
  const r = await orm.Invoice.where({ id }).first();
  return r ? toInvoice(r) : null;
}

export const EXPENSE_CATEGORIES = ["FOURNISSEUR", "ATELIER", "MARKETING", "SALAIRES", "LOGISTIQUE", "LOYER", "AUTRE"];

export async function addExpense(body: any, author: string | null) {
  const label = str(body.label, 200);
  const amount = num(body.amount);
  if (!label) throw new Error("Libellé requis.");
  if (amount == null || amount <= 0) throw new Error("Montant invalide.");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date)) ? String(body.date) : new Date().toISOString().slice(0, 10);
  await orm.Expense.create({
    date,
    category: EXPENSE_CATEGORIES.includes(body.category) ? body.category : "AUTRE",
    label,
    supplier: str(body.supplier, 120),
    amount: Math.round(amount * 100) / 100,
    currency: ["MAD", "EUR", "USD"].includes(body.currency) ? body.currency : "MAD",
    note: str(body.note, 500),
    author,
  });
}

export async function deleteExpense(id: string) {
  await orm.Expense.where({ id }).delete();
}

// ---------------------------------------------------------------------------
// Commerce snapshot for the dashboard (both order channels + stock alerts)
// ---------------------------------------------------------------------------

export async function getCommerceSnapshot() {
  const [{ products }, finance, { settings }] = await Promise.all([getCatalog(), getFinance(), getSettings()]);
  const lowM = num(settings.lowStockMeters, 50) as number;
  const lowU = num(settings.lowStockUnits, 10) as number;
  const low = products
    .filter((p) => p.isActive)
    .flatMap((p) => p.variants.map((v) => ({ p, v })))
    .filter(({ p, v }) => v.stockLevel < (p.unit === "m" ? lowM : lowU));
  const live = finance.sales.filter((s) => !s.cancelled);
  const pendingShop = finance.sales.filter((s) => s.source === "SHOP" && ["NEW", "CONFIRMED"].includes(s.status)).length;
  const pendingB2B = finance.sales.filter((s) => s.source === "B2B" && ["PENDING", "PAID", "PROCESSING"].includes(s.status)).length;
  const users = await orm.User.all();
  return {
    // Totals kept per currency: the client converts them to the display currency
    revenueByCurrency: live.reduce<Record<string, number>>((m, x) => ((m[x.currency] = (m[x.currency] || 0) + x.total), m), {}),
    ordersCount: live.length,
    b2bCount: live.filter((x) => x.segment === "B2B").length,
    b2cCount: live.filter((x) => x.segment === "B2C").length,
    testCount: finance.testSales.length,
    pendingShop,
    pendingB2B,
    meters: products.filter((p) => p.unit === "m").reduce((s, p) => s + p.stock, 0),
    units: products.filter((p) => p.unit === "u").reduce((s, p) => s + p.stock, 0),
    activeProducts: products.filter((p) => p.isActive).length,
    proPartners: users.filter((u: any) => PRO_ROLES.includes(u.role)).length,
    lowStock: low.slice(0, 8).map(({ p, v }) => ({
      productId: p.id,
      variantId: v.id,
      name: p.nameFr,
      variant: [v.colorNameFr, v.size].filter(Boolean).join(" · "),
      sku: v.sku,
      stock: v.stockLevel,
      unit: p.unit,
    })),
    lowStockCount: low.length,
    recent: finance.sales.slice(0, 20),
  };
}

// ---------------------------------------------------------------------------
// Global search (⌘K)
// ---------------------------------------------------------------------------

export async function searchAll(q: string) {
  const needle = q.toLowerCase().trim();
  if (needle.length < 2) return { results: [] };
  const has = (...f: (string | null | undefined)[]) => f.some((x) => x && x.toLowerCase().includes(needle));
  const [leads, shop, orders, products, variants, users] = await Promise.all([
    safe(orm.Lead.orderBy((l: any) => l.createdAt.desc()).limit(2000).all(), [] as any[]),
    safe(orm.ShopOrder.orderBy((o: any) => o.createdAt.desc()).limit(2000).all(), [] as any[]),
    orm.Order.all(),
    orm.Product.all(),
    orm.ProductVariant.all(),
    orm.User.all(),
  ]);
  type R = { kind: string; id: string; title: string; subtitle: string; section: string };
  const out: R[] = [];
  for (const l of leads)
    if (has(l.name, l.reference, l.phone, l.email, l.city, l.summary))
      out.push({ kind: "lead", id: l.id, title: l.name, subtitle: `${l.reference} · ${l.summary}`, section: "leads" });
  for (const o of shop)
    if (has(o.reference, o.firstName, o.lastName, o.email, o.phone, o.company))
      out.push({ kind: "order", id: o.id, title: `${o.firstName} ${o.lastName}`, subtitle: `${o.reference} · ${o.status}`, section: "orders" });
  const uById = new Map<string, any>(users.map((u: any) => [u.id, u]));
  for (const o of orders) {
    const u = o.userId ? uById.get(o.userId) : null;
    if (has(o.id, userName(u), u?.companyName))
      out.push({ kind: "b2b", id: o.id, title: String(o.id).toUpperCase(), subtitle: `${userName(u) || "Client"} · ${o.status}`, section: "workshop" });
  }
  for (const p of products) {
    const skus = variants.filter((v: any) => v.productId === p.id).map((v: any) => v.sku);
    if (has(p.nameFr, p.nameEn, p.slug, ...skus))
      out.push({ kind: "product", id: p.id, title: p.nameFr, subtitle: skus.slice(0, 2).join(" · ") || p.slug, section: "catalog" });
  }
  for (const u of users)
    if (has(u.email, userName(u), u.companyName))
      out.push({ kind: "user", id: u.id, title: userName(u) || u.email, subtitle: `${u.email}${u.companyName ? ` · ${u.companyName}` : ""}`, section: "users" });
  return { results: out.slice(0, 40) };
}
