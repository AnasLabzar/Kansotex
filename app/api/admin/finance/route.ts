import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/adminGuard";
import { addExpense, createInvoice, deleteExpense, getFinance, getSettings, updateInvoice } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const [finance, { settings }] = await Promise.all([getFinance(), getSettings()]);
    return NextResponse.json({ success: true, ...finance, tvaRate: Number(settings.tvaRate) || 20 });
  } catch (err) {
    console.error("[admin/finance]", err);
    return NextResponse.json({ success: false, error: "Finances indisponibles." }, { status: 500 });
  }
}

/** POST {action: create_invoice | update_invoice | add_expense | delete_expense, ...} */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    switch (body.action) {
      case "create_invoice":
        return NextResponse.json({ success: true, invoice: await createInvoice(body) });
      case "update_invoice":
        return NextResponse.json({ success: true, invoice: await updateInvoice(body) });
      case "add_expense":
        await addExpense(body, session?.name || session?.email || null);
        return NextResponse.json({ success: true });
      case "delete_expense":
        await deleteExpense(String(body.id || ""));
        return NextResponse.json({ success: true });
      default:
        return NextResponse.json({ success: false, error: "Action inconnue." }, { status: 400 });
    }
  } catch (err) {
    const msg = (err as Error).message || "";
    const missing = /does not exist|relation/i.test(msg);
    return NextResponse.json(
      { success: false, error: missing ? "Tables financières absentes : lancez npx prisma db update." : msg || "Erreur serveur." },
      { status: 400 }
    );
  }
}
