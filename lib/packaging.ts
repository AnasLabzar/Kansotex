// =============================================================================
// PACKAGING STUDIO — server store (designs + approval workflow + tariffs)
// =============================================================================
/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from "@/prisma/db";
import { iso, isMissingTable } from "@/lib/adminCommerce";

const orm = db.orm.public as any;

export const PKG_KINDS = ["box", "sticker", "label", "ticket", "card"] as const;
export const PKG_CATEGORIES = ["premium", "ecommerce", "hospitality", "gift", "samples", "accessories"] as const;
export const PKG_STATUSES = ["DRAFT", "REVIEW", "APPROVED", "REJECTED", "ARCHIVED"] as const;
const TARIFF_KEY = "packaging.tariffs";

export type PackagingRow = {
  id: string;
  name: string;
  kind: string;
  category: string;
  status: string;
  position: number;
  data: unknown;
  note: string | null;
  author: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

function toRow(r: any): PackagingRow {
  let data: unknown = null;
  try {
    data = JSON.parse(r.data || "null");
  } catch {
    data = null;
  }
  return {
    id: r.id,
    name: r.name,
    kind: r.kind,
    category: r.category,
    status: r.status,
    position: Number(r.position) || 0,
    data,
    note: r.note ?? null,
    author: r.author ?? null,
    approvedBy: r.approvedBy ?? null,
    approvedAt: r.approvedAt ?? null,
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
  };
}

export async function listDesigns(): Promise<{ designs: PackagingRow[]; ready: boolean }> {
  try {
    const rows: any[] = await orm.PackagingDesign.all();
    const designs = rows.map(toRow).sort((a, b) => a.category.localeCompare(b.category) || a.position - b.position || b.updatedAt.localeCompare(a.updatedAt));
    return { designs, ready: true };
  } catch (err) {
    if (isMissingTable(err)) return { designs: [], ready: false };
    throw err;
  }
}

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const pick = <T extends readonly string[]>(v: unknown, list: T, fallback: T[number]): T[number] => (list.includes(v as string) ? (v as T[number]) : fallback);

function serialise(data: unknown): string {
  const s = JSON.stringify(data ?? {});
  if (s.length > 200_000) throw new Error("Design trop volumineux.");
  return s;
}

export async function createDesign(body: any, author: string | null): Promise<PackagingRow> {
  const category = pick(body.category, PKG_CATEGORIES, "premium");
  const rows: any[] = await orm.PackagingDesign.where({ category }).all();
  const position = rows.reduce((m, r) => Math.max(m, Number(r.position) || 0), 0) + 1;
  const status = body.status === "REVIEW" ? "REVIEW" : "DRAFT";
  const created = await orm.PackagingDesign.create({
    id: crypto.randomUUID(),
    name: clip(body.name, 120) || "Design sans titre",
    kind: pick(body.kind, PKG_KINDS, "box"),
    category,
    status,
    position,
    data: serialise(body.data),
    note: body.note ? clip(body.note, 1000) : null,
    author,
  });
  return toRow(created);
}

/**
 * Update fields and/or move through the workflow.
 * Editing the artwork of an approved design sends it back to validation.
 */
export async function updateDesign(body: any, actor: string | null): Promise<PackagingRow> {
  const id = clip(body.id, 64);
  const cur = await orm.PackagingDesign.where({ id }).first();
  if (!cur) throw new Error("Design introuvable.");
  const update: Record<string, unknown> = {};
  if (body.name !== undefined) update.name = clip(body.name, 120) || cur.name;
  if (body.category !== undefined) update.category = pick(body.category, PKG_CATEGORIES, cur.category);
  if (body.kind !== undefined) update.kind = pick(body.kind, PKG_KINDS, cur.kind);
  if (body.note !== undefined) update.note = body.note ? clip(body.note, 1000) : null;
  if (body.position !== undefined) update.position = Math.max(0, Math.round(Number(body.position) || 0));
  if (body.data !== undefined) {
    const next = serialise(body.data);
    if (next !== cur.data) {
      update.data = next;
      if (cur.status === "APPROVED" && body.status === undefined) {
        update.status = "REVIEW";
        update.approvedBy = null;
        update.approvedAt = null;
      }
    }
  }
  if (body.status !== undefined) {
    const status = pick(body.status, PKG_STATUSES, cur.status);
    update.status = status;
    if (status === "APPROVED") {
      update.approvedBy = actor;
      update.approvedAt = new Date().toISOString();
    } else if (status !== cur.status) {
      update.approvedBy = null;
      update.approvedAt = null;
    }
  }
  if (Object.keys(update).length) await orm.PackagingDesign.where({ id }).update(update);
  return toRow(await orm.PackagingDesign.where({ id }).first());
}

/** Persist a new order inside one category. */
export async function reorderDesigns(ids: string[]): Promise<void> {
  let i = 1;
  for (const id of ids.slice(0, 500)) {
    await orm.PackagingDesign.where({ id: clip(id, 64) }).update({ position: i++ });
  }
}

export async function deleteDesign(id: string): Promise<void> {
  await orm.PackagingDesign.where({ id: clip(id, 64) }).delete();
}

export async function getTariffs(): Promise<Record<string, unknown> | null> {
  try {
    const row = await orm.Setting.where({ key: TARIFF_KEY }).first();
    return row ? JSON.parse(row.value) : null;
  } catch {
    return null;
  }
}

export async function saveTariffs(t: unknown): Promise<void> {
  const value = JSON.stringify(t ?? {}).slice(0, 20_000);
  const existing = await orm.Setting.where({ key: TARIFF_KEY }).first();
  if (existing) await orm.Setting.where({ key: TARIFF_KEY }).update({ value });
  else await orm.Setting.create({ key: TARIFF_KEY, value });
}
