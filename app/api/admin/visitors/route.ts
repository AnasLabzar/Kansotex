import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getVisitorJourney, listVisitors } from "@/lib/adminData";

export const dynamic = "force-dynamic";

/** GET ?id=<visitorId> → full journey; otherwise the visitor list. */
export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const p = new URL(req.url).searchParams;
    const id = p.get("id");
    if (id) {
      const journey = await getVisitorJourney(id);
      if (!journey) return NextResponse.json({ success: false, error: "Visiteur introuvable." }, { status: 404 });
      return NextResponse.json({ success: true, ...journey });
    }
    const visitors = await listVisitors({
      q: p.get("q") || undefined,
      identified: p.get("identified") === "1",
      limit: Number(p.get("limit") || 300),
    });
    return NextResponse.json({ success: true, visitors });
  } catch (err) {
    console.error("[admin/visitors]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}
