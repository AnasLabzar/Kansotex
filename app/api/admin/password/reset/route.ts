import React from "react";
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { hashPassword, passwordProblem } from "@/lib/crypto-auth";
import { sendEmail } from "@/lib/mailer";
import { clientIp, rateLimited } from "@/lib/tracking";
import { requestContext, verifyResetToken } from "@/lib/passwordReset";
import PasswordChangedEmail from "@/emails/PasswordChangedEmail";

export const dynamic = "force-dynamic";

const INVALID_MSG = "Ce lien est invalide ou a expiré. Demandez un nouveau lien.";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const shown = local.slice(0, Math.min(2, local.length));
  return `${shown}${"•".repeat(Math.max(2, local.length - shown.length))}@${domain}`;
}

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get("token");
    const user = await verifyResetToken(token);
    if (!user) {
      return NextResponse.json({ success: false, error: INVALID_MSG }, { status: 400 });
    }
    return NextResponse.json({ success: true, email: maskEmail(user.email) });
  } catch (err) {
    console.error("[admin/password/reset GET]", err);
    return NextResponse.json({ success: false, error: INVALID_MSG }, { status: 400 });
  }
}

export async function POST(req: Request) {
  try {
    if (rateLimited(`pwreset:${clientIp(req)}`, 8, 15 * 60_000)) {
      return NextResponse.json(
        { success: false, error: "Trop de tentatives. Patientez quelques minutes." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";

    const user = await verifyResetToken(token);
    if (!user) {
      return NextResponse.json({ success: false, error: INVALID_MSG }, { status: 400 });
    }

    const problem = passwordProblem(password);
    if (problem) {
      return NextResponse.json({ success: false, error: problem }, { status: 400 });
    }

    await db.orm.public.User.where({ id: user.id }).update({
      passwordHash: hashPassword(password),
    });

    const ctx = requestContext(req);
    const mail = sendEmail({
      to: user.email,
      subject: "Votre mot de passe Kansotex a été modifié",
      react: React.createElement(PasswordChangedEmail, {
        name: user.firstName || null,
        changedAt: ctx.at,
        ip: ctx.ip,
        location: ctx.location,
        device: ctx.device,
      }),
    }).catch((err) => console.error("[admin/password/reset] mail failed:", err));
    await Promise.race([mail, new Promise((r) => setTimeout(r, 5000))]);

    return NextResponse.json({ success: true, message: "Mot de passe mis à jour." });
  } catch (err) {
    console.error("[admin/password/reset POST]", err);
    return NextResponse.json({ success: false, error: "Erreur serveur." }, { status: 500 });
  }
}
