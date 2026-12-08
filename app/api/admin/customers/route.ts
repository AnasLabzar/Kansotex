import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getCustomers } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, ...(await getCustomers()) });
  } catch (err) {
    console.error("[admin/customers]", err);
    return NextResponse.json({ success: false, error: "Clients indisponibles." }, { status: 500 });
  }
}
