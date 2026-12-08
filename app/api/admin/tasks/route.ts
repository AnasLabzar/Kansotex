import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/adminGuard";
import { addTask, deleteTask, listTasks, updateTask } from "@/lib/adminInsights";

export const dynamic = "force-dynamic";

const fail = (err: unknown) => {
  console.error("[admin/tasks]", err);
  const msg = err instanceof Error && err.message === "Titre requis" ? err.message : "Enregistrement impossible.";
  return NextResponse.json({ success: false, error: msg }, { status: 400 });
};

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ success: true, tasks: await listTasks() });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const s = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({ success: true, tasks: await addTask(body, s?.name || s?.email || null) });
  } catch (err) {
    return fail(err);
  }
}

export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({ success: true, tasks: await updateTask(String(body.id || ""), body) });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = new URL(req.url).searchParams.get("id") || "";
    return NextResponse.json({ success: true, tasks: await deleteTask(id) });
  } catch (err) {
    return fail(err);
  }
}
