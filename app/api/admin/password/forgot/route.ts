import React from "react";
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { sendEmail } from "@/lib/mailer";
import { clientIp, rateLimited } from "@/lib/tracking";
import { RESET_TTL_MINUTES, createResetToken, requestContext, resetBaseUrl } from "@/lib/passwordReset";
import PasswordResetEmail from "@/emails/PasswordResetEmail";

export const dynamic = "force-dynamic";

const GENERIC_MSG =
  "Si un compte administrateur correspond à cet email, un lien de réinitialisation vient d'être envoyé.";

export async function POST(req: Request) {
  try {
    if (rateLimited(`pwforgot:${clientIp(req)}`, 5, 15 * 60_000)) {
      return NextResponse.json(
        { success: false, error: "Trop de demandes. Patientez quelques minutes." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const locale = body.locale === "en" ? "en" : "fr";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: true, message: GENERIC_MSG });
    }

    const user = await db.orm.public.User.where({ email }).first().catch(() => null);
    if (user && user.role === "ADMIN") {
      const token = createResetToken(user.email, user.passwordHash);
      const resetUrl = `${resetBaseUrl(req)}/${locale}/admin/reset?token=${encodeURIComponent(token)}`;
      const ctx = requestContext(req);
      const mail = sendEmail({
        to: user.email,
        subject: "Réinitialisation de votre mot de passe Kansotex",
        react: React.createElement(PasswordResetEmail, {
          resetUrl,
          name: user.firstName || null,
          expiresInMinutes: RESET_TTL_MINUTES,
          requestedAt: ctx.at,
          ip: ctx.ip,
          location: ctx.location,
          device: ctx.device,
        }),
      }).catch((err) => console.error("[admin/password/forgot] mail failed:", err));
      await Promise.race([mail, new Promise((r) => setTimeout(r, 6000))]);
    }

    return NextResponse.json({ success: true, message: GENERIC_MSG });
  } catch (err) {
    console.error("[admin/password/forgot]", err);
    return NextResponse.json({ success: true, message: GENERIC_MSG });
  }
}
