import { NextResponse } from "next/server";
import React from "react";
import { requireAdmin, getAdminSession } from "@/lib/adminGuard";
import { sendEmail, smtpConfig } from "@/lib/mailer";
import { rateLimited } from "@/lib/tracking";
import LeadConfirmationEmail from "@/emails/LeadConfirmationEmail";

export const dynamic = "force-dynamic";

/** Admin-only: sends a real branded email and returns the exact SMTP outcome. */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const session = (await getAdminSession()) || { email: "" };
  if (rateLimited(`emailtest:${session.email}`, 6, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: "Trop de tests, réessayez dans 10 minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const to = String(body.to || session.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ success: false, error: "Adresse de test invalide." }, { status: 400 });
  }
  const c = smtpConfig();
  const started = Date.now();
  const res = await sendEmail({
    to,
    subject: "Test Kansotex — l'envoi d'emails fonctionne",
    react: React.createElement(LeadConfirmationEmail, {
      name: "Test",
      reference: "KTX-TEST-0001",
      sizes: ["160 × 200 cm"],
      mattressHeight: "30 cm",
      products: ["Drap housse"],
      beds: 1,
      usage: "Test",
      city: "Marrakech",
      phone: null,
    }),
  });
  return NextResponse.json({
    success: res.success,
    error: res.success ? null : String(res.error || "Erreur"),
    to,
    ms: Date.now() - started,
    config: { host: c.host, port: c.port, secure: c.secure, user: c.user || null, passwordSet: !!c.pass, passwordLength: c.pass.length, from: c.from },
  });
}
