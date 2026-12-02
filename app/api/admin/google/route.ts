import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getGoogleData } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get("days") || 28), 1), 365);
  try {
    return NextResponse.json({ success: true, ...(await getGoogleData(days)) });
  } catch (err) {
    console.error("[admin/google]", err);
    return NextResponse.json({ success: false, error: "Erreur Google API." }, { status: 500 });
  }
}
