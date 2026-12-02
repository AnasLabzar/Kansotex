import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getOverview } from "@/lib/adminData";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const days = Number(new URL(req.url).searchParams.get("days") || 30);
    return NextResponse.json({ success: true, ...(await getOverview(days)) });
  } catch (err) {
    console.error("[admin/overview]", err);
    return NextResponse.json({ success: false, error: "Données indisponibles. Les tables de suivi sont-elles créées ?" }, { status: 500 });
  }
}
