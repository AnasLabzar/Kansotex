import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getLive } from "@/lib/adminData";

export const dynamic = "force-dynamic";

/** Polled every ~10 s by the dashboard: online visitors, latest events, new leads. */
export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const since = new URL(req.url).searchParams.get("since");
    return NextResponse.json({ success: true, ...(await getLive(since)) });
  } catch (err) {
    console.error("[admin/live]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}
