import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/adminGuard";
import { listOrders, toOrderRow } from "@/lib/adminData";

export const dynamic = "force-dynamic";

const STATUSES = ["NEW", "CONFIRMED", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
type OrderStatus = (typeof STATUSES)[number];

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const p = new URL(req.url).searchParams;
    const data = await listOrders({ status: p.get("status") || undefined, q: p.get("q") || undefined });
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    console.error("[admin/orders]", err);
    return NextResponse.json({ success: false, error: "Commandes indisponibles (lancez npx prisma db update)." }, { status: 500 });
  }
}

/** Update status and/or internal notes of a shop order. */
export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id, status, adminNotes } = await req.json();
    if (typeof id !== "string") return NextResponse.json({ success: false, error: "ID requis." }, { status: 400 });
    const update: { status?: OrderStatus; adminNotes?: string | null } = {};
    if (status !== undefined) {
      if (!STATUSES.includes(status)) return NextResponse.json({ success: false, error: "Statut invalide." }, { status: 400 });
      update.status = status;
    }
    if (adminNotes !== undefined) update.adminNotes = adminNotes ? String(adminNotes).slice(0, 4000) : null;
    if (!Object.keys(update).length) return NextResponse.json({ success: false, error: "Rien à modifier." }, { status: 400 });
    const rows = await db.orm.public.ShopOrder.where({ id }).update(update);
    const row = Array.isArray(rows) ? rows[0] : rows;
    return NextResponse.json({ success: true, order: row ? toOrderRow(row) : null });
  } catch (err) {
    console.error("[admin/orders PATCH]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}
