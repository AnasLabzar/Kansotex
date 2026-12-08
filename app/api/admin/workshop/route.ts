import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/adminGuard";
import { B2B_STATUSES, getWorkshop, QUOTE_STATUSES } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, ...(await getWorkshop()) });
  } catch (err) {
    console.error("[admin/workshop]", err);
    return NextResponse.json({ success: false, error: "Atelier indisponible." }, { status: 500 });
  }
}

/** PATCH {kind: "order" | "quote", id, status} */
export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { kind, id, status } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || !id) return NextResponse.json({ success: false, error: "ID requis." }, { status: 400 });
    if (kind === "quote") {
      if (!QUOTE_STATUSES.includes(status)) return NextResponse.json({ success: false, error: "Statut invalide." }, { status: 400 });
      await db.orm.public.Quote.where({ id }).update({ status });
    } else {
      if (!B2B_STATUSES.includes(status)) return NextResponse.json({ success: false, error: "Statut invalide." }, { status: 400 });
      await db.orm.public.Order.where({ id }).update({ status });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin/workshop PATCH]", err);
    return NextResponse.json({ success: false, error: "Mise à jour impossible." }, { status: 500 });
  }
}
