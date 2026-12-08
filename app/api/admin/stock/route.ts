import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/adminGuard";
import { getCatalog, getSettings, listMovements, moveStock, setLotExhausted } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const [{ products }, mv, { settings }] = await Promise.all([getCatalog(), listMovements(400), getSettings()]);
    return NextResponse.json({
      success: true,
      products,
      movements: mv.movements,
      movementsReady: mv.ready,
      thresholds: { m: Number(settings.lowStockMeters) || 50, u: Number(settings.lowStockUnits) || 10 },
    });
  } catch (err) {
    console.error("[admin/stock]", err);
    return NextResponse.json({ success: false, error: "Stock indisponible." }, { status: 500 });
  }
}

/** POST {action: "move", variantId, type, quantity, mode?, lotNumber?, location?, reference?, note?} | {action: "lot", id, isExhausted} */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    if (body.action === "move") {
      const r = await moveStock(body, session?.name || session?.email || null);
      return NextResponse.json({ success: true, ...r });
    }
    if (body.action === "lot") {
      await setLotExhausted(String(body.id || ""), !!body.isExhausted);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ success: false, error: "Action inconnue." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message || "Erreur serveur." }, { status: 400 });
  }
}
