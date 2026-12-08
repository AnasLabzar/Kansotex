import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { searchAll } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const q = new URL(req.url).searchParams.get("q") || "";
    return NextResponse.json({ success: true, ...(await searchAll(q.slice(0, 80))) });
  } catch (err) {
    console.error("[admin/search]", err);
    return NextResponse.json({ success: false, error: "Recherche indisponible." }, { status: 500 });
  }
}
