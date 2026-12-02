import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/prisma/db";
import { hashPassword, passwordProblem } from "@/lib/crypto-auth";

export const dynamic = "force-dynamic";

/**
 * Emergency admin password reset.
 * Disabled unless ADMIN_RESET_TOKEN (32+ chars) is set in the environment.
 *
 *   POST /api/admin/setup
 *   { "token": "<ADMIN_RESET_TOKEN>", "email": "admin@kansotex.com", "newPassword": "..." }
 *
 * Remove ADMIN_RESET_TOKEN from Vercel once the reset is done.
 */
export async function POST(req: Request) {
  const expected = process.env.ADMIN_RESET_TOKEN;
  if (!expected || expected.length < 32) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  try {
    const { token, email, newPassword } = await req.json();
    const a = Buffer.from(String(token || ""));
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      await new Promise((r) => setTimeout(r, 1000));
      return NextResponse.json({ success: false, error: "Non autorisé." }, { status: 401 });
    }

    const cleanEmail = String(email || "").trim().toLowerCase();
    const problem = passwordProblem(String(newPassword || ""));
    if (!cleanEmail || problem) {
      return NextResponse.json({ success: false, error: problem || "Email requis." }, { status: 400 });
    }

    const user = await db.orm.public.User.where({ email: cleanEmail }).first();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Compte administrateur introuvable." }, { status: 404 });
    }

    await db.orm.public.User.where({ email: cleanEmail }).update({ passwordHash: hashPassword(String(newPassword)) });
    return NextResponse.json({ success: true, message: "Mot de passe administrateur réinitialisé." });
  } catch (error) {
    console.error("Admin reset error:", error);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
}
