import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getSettings, saveSettings } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ success: true, ...(await getSettings()) });
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => ({}));
    const settings = await saveSettings(body.settings || {});
    return NextResponse.json({ success: true, settings, ready: true });
  } catch (err) {
    console.error("[admin/settings PUT]", err);
    return NextResponse.json({ success: false, error: "Enregistrement impossible : lancez npx prisma db update pour créer la table Setting." }, { status: 500 });
  }
}
