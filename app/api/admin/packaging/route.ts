import { NextResponse } from "next/server";
import { requireAdmin, getAdminSession } from "@/lib/adminGuard";
import { createDesign, deleteDesign, getTariffs, listDesigns, reorderDesigns, saveTariffs, updateDesign } from "@/lib/packaging";
import { isMissingTable } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

const SETUP = "Table PackagingDesign absente : lancez npx prisma db update.";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const [{ designs, ready }, tariffs] = await Promise.all([listDesigns(), getTariffs()]);
    return NextResponse.json({ success: true, designs, ready, tariffs });
  } catch (err) {
    console.error("[admin/packaging GET]", err);
    return NextResponse.json({ success: false, error: "Studio indisponible." }, { status: 500 });
  }
}

/** POST {name, kind, category, data, status?} → create */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    const design = await createDesign(body, session?.email || null);
    return NextResponse.json({ success: true, design });
  } catch (err) {
    console.error("[admin/packaging POST]", err);
    return NextResponse.json({ success: false, error: isMissingTable(err) ? SETUP : (err as Error).message || "Création impossible." }, { status: isMissingTable(err) ? 503 : 400 });
  }
}

/** PATCH {id, ...fields, status?} | {reorder: string[]} | {tariffs: {...}} */
export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    if (Array.isArray(body.reorder)) {
      await reorderDesigns(body.reorder.map(String));
      return NextResponse.json({ success: true });
    }
    if (body.tariffs && typeof body.tariffs === "object") {
      await saveTariffs(body.tariffs);
      return NextResponse.json({ success: true });
    }
    const design = await updateDesign(body, session?.email || null);
    return NextResponse.json({ success: true, design });
  } catch (err) {
    console.error("[admin/packaging PATCH]", err);
    return NextResponse.json({ success: false, error: isMissingTable(err) ? SETUP : (err as Error).message || "Mise à jour impossible." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = new URL(req.url).searchParams.get("id") || "";
    await deleteDesign(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin/packaging DELETE]", err);
    return NextResponse.json({ success: false, error: "Suppression impossible." }, { status: 400 });
  }
}
