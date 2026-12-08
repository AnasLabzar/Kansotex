import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getCommerceSnapshot } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, ...(await getCommerceSnapshot()) });
  } catch (err) {
    console.error("[admin/commerce]", err);
    return NextResponse.json({ success: false, error: "Données commerce indisponibles." }, { status: 500 });
  }
}
