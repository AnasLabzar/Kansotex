import React from "react";
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { verifyPassword, hashPassword, needsRehash, passwordProblem } from "@/lib/crypto-auth";
import { getSession, loginAsAdmin, clearSession } from "@/lib/session";
import { sendEmail } from "@/lib/mailer";
import { requestContext } from "@/lib/passwordReset";
import PasswordChangedEmail from "@/emails/PasswordChangedEmail";

const slowDown = () => new Promise((r) => setTimeout(r, 700));

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ authenticated: false });
    }
    return NextResponse.json({ authenticated: true, user: session });
  } catch (error) {
    console.error("Admin auth check error:", error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, email, password } = body;

    if (action === "logout") {
      await clearSession();
      return NextResponse.json({ success: true, message: "Déconnexion réussie." });
    }

    if (action === "change_password") {
      const session = await getSession();
      if (!session || session.role !== "ADMIN" || !session.email) {
        return NextResponse.json({ success: false, error: "Non autorisé." }, { status: 401 });
      }
      const { currentPassword, newPassword } = body;
      const admin = await db.orm.public.User.where({ email: session.email }).first();
      if (!admin || !verifyPassword(String(currentPassword || ""), admin.passwordHash)) {
        await slowDown();
        return NextResponse.json({ success: false, error: "Mot de passe actuel incorrect." }, { status: 401 });
      }
      const problem = passwordProblem(String(newPassword || ""));
      if (problem) return NextResponse.json({ success: false, error: problem }, { status: 400 });
      await db.orm.public.User.where({ email: session.email }).update({ passwordHash: hashPassword(String(newPassword)) });
      const ctx = requestContext(req);
      const mail = sendEmail({
        to: session.email,
        subject: "Votre mot de passe Kansotex a été modifié",
        react: React.createElement(PasswordChangedEmail, {
          name: admin.firstName || null,
          changedAt: ctx.at,
          ip: ctx.ip,
          location: ctx.location,
          device: ctx.device,
        }),
      }).catch(() => undefined);
      await Promise.race([mail, new Promise((r) => setTimeout(r, 4000))]);
      return NextResponse.json({ success: true, message: "Mot de passe mis à jour." });
    }

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Veuillez renseigner votre email et mot de passe." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await db.orm.public.User.where({ email: cleanEmail }).first();

    if (!user) {
      await slowDown();
      return NextResponse.json(
        { success: false, error: "Identifiants incorrects ou compte introuvable." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès refusé. Ce compte ne possède pas les privilèges ADMINISTRATEUR." },
        { status: 403 }
      );
    }

    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      await slowDown();
      return NextResponse.json(
        { success: false, error: "Mot de passe incorrect." },
        { status: 401 }
      );
    }

    // Upgrade legacy password hashes transparently
    if (needsRehash(user.passwordHash)) {
      try {
        await db.orm.public.User.where({ email: cleanEmail }).update({ passwordHash: hashPassword(password) });
      } catch {
        // Non-blocking
      }
    }

    // Set Admin session cookie
    await loginAsAdmin({
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || "Direction Kansotex",
      companyName: user.companyName || "Kansotex Marrakech — Siège",
      email: user.email,
    });

    return NextResponse.json({
      success: true,
      message: "Connexion administrateur réussie.",
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isVerifiedPro: user.isVerifiedPro,
      },
    });
  } catch (error) {
    console.error("Admin auth error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ success: true, message: "Session terminée." });
}
