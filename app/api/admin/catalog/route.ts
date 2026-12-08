import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { createProduct, createVariant, getCatalog, saveCategory, updateProduct } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, ...(await getCatalog()) });
  } catch (err) {
    console.error("[admin/catalog]", err);
    return NextResponse.json({ success: false, error: "Catalogue indisponible." }, { status: 500 });
  }
}

/** POST {action: create_product | update_product | create_variant | save_category, ...fields} */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => ({}));
    switch (body.action) {
      case "create_product":
        return NextResponse.json({ success: true, id: await createProduct(body) });
      case "update_product":
        await updateProduct(body);
        return NextResponse.json({ success: true });
      case "create_variant":
        await createVariant(body);
        return NextResponse.json({ success: true });
      case "save_category":
        await saveCategory(body);
        return NextResponse.json({ success: true });
      default:
        return NextResponse.json({ success: false, error: "Action inconnue." }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message || "Erreur serveur." }, { status: 400 });
  }
}
