import React from "react";
import { NextResponse } from "next/server";
import { clientIp, consentedVisitorId, rateLimited, saveLead, clip } from "@/lib/tracking";
import { sendEmail } from "@/lib/mailer";
import LeadConfirmationEmail from "@/emails/LeadConfirmationEmail";

export const dynamic = "force-dynamic";

const strList = (v: unknown) =>
  Array.isArray(v) ? v.map((x) => clip(x, 80)).filter((x): x is string => !!x).slice(0, 20) : [];

/**
 * Stores a website form submission (currently: demande de lit).
 * The team notification is sent by the page itself through FormSubmit;
 * the client receives a branded confirmation here when an email was given.
 */
export async function POST(req: Request) {
  try {
    if (rateLimited(`lead:${clientIp(req)}`, 8, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Trop de demandes." }, { status: 429 });
    }
    const body = await req.json();
    if (body._honey) return NextResponse.json({ success: true, reference: null });

    const name = clip(body.name, 120);
    const phone = clip(body.phone, 40);
    if (!name || !phone || phone.replace(/\D/g, "").length < 9) {
      return NextResponse.json({ success: false, error: "Nom et téléphone requis." }, { status: 400 });
    }

    const details = body.details && typeof body.details === "object" ? (body.details as Record<string, unknown>) : {};
    const email = clip(body.email, 160);
    const city = clip(body.city, 80);

    const reference = await saveLead({
      type: "DEMANDE_LIT",
      reference: clip(body.reference, 40) || undefined,
      name,
      phone,
      email,
      city,
      summary: clip(body.summary, 300) || "Demande de lit",
      details,
      message: clip(body.message, 2000),
      source: clip(body.source, 60),
      medium: clip(body.medium, 60),
      campaign: clip(body.campaign, 120),
      adContent: clip(body.adContent, 120),
      landingPage: clip(body.page, 300),
      visitorId: consentedVisitorId(req),
    });

    if (reference && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const lang = details.language === "en" ? "en" : "fr";
      const mail = sendEmail({
        to: email,
        subject:
          lang === "en"
            ? `Kansotex — request ${reference} received`
            : `Kansotex — votre demande ${reference} est bien reçue`,
        react: React.createElement(LeadConfirmationEmail, {
          name,
          reference,
          sizes: strList(details.sizes),
          mattressHeight: clip(details.mattressHeight, 20),
          products: strList(details.products),
          beds: typeof details.beds === "number" || typeof details.beds === "string" ? details.beds : null,
          usage: clip(details.usage, 80),
          city,
          phone,
          locale: lang,
        }),
      }).catch((err) => console.error("[leads] confirmation mail failed:", err));
      await Promise.race([mail, new Promise((r) => setTimeout(r, 5000))]);
    }

    return NextResponse.json({ success: !!reference, reference });
  } catch (err) {
    console.error("[leads]", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
