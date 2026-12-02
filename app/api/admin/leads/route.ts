import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/adminGuard";
import { listLeads, toLeadRow } from "@/lib/adminData";
import { LEAD_STATUSES, type LeadStatusValue } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const p = new URL(req.url).searchParams;
    const data = await listLeads({
      status: p.get("status") || undefined,
      type: p.get("type") || undefined,
      q: p.get("q") || undefined,
      limit: Number(p.get("limit") || 500),
    });
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    console.error("[admin/leads]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}

/** Update status and/or internal notes of a lead. */
export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id, status, notes } = await req.json();
    if (typeof id !== "string") return NextResponse.json({ success: false, error: "ID requis." }, { status: 400 });
    const update: { status?: LeadStatusValue; notes?: string | null } = {};
    if (status !== undefined) {
      if (!LEAD_STATUSES.includes(status)) return NextResponse.json({ success: false, error: "Statut invalide." }, { status: 400 });
      update.status = status;
    }
    if (notes !== undefined) update.notes = notes ? String(notes).slice(0, 4000) : null;
    if (!Object.keys(update).length) return NextResponse.json({ success: false, error: "Rien à modifier." }, { status: 400 });
    const rows = await db.orm.public.Lead.where({ id }).update(update);
    const row = Array.isArray(rows) ? rows[0] : rows;
    return NextResponse.json({ success: true, lead: row ? toLeadRow(row) : null });
  } catch (err) {
    console.error("[admin/leads PATCH]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}
