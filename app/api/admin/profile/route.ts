import { NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/adminGuard";
import { getProfile, PROFILES, setProfile, type Profile } from "@/lib/adminInsights";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const s = await getAdminSession();
  return NextResponse.json({ success: true, profile: await getProfile(s?.email), profiles: PROFILES });
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const s = await getAdminSession();
  if (!s?.email) return NextResponse.json({ success: false, error: "Session sans email." }, { status: 400 });
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({ success: true, profile: await setProfile(s.email, body.profile as Profile) });
  } catch (err) {
    console.error("[admin/profile]", err);
    return NextResponse.json({ success: false, error: "Profil inconnu." }, { status: 400 });
  }
}
