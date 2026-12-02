import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/mailer";
import DevisEmail, { type CartItem } from "@/emails/DevisEmail";
import DevisConfirmationEmail from "@/emails/DevisConfirmationEmail";
import { verifyAntiBotProtection } from "@/lib/antispam";
import React from "react";
import { saveLead, consentedVisitorId } from "@/lib/tracking";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      phone,
      company,
      clientProfile,
      services,
      meterage,
      timeline,
      samples,
      city,
      message,
      items,
      captchaToken,
      _hp_website,
      _hp_confirm,
      _hp_timestamp,
    } = body;

    // Anti-Bot & Spam Verification (Honeypot + HMAC Challenge + Timing + Rate Limit)
    const botCheck = await verifyAntiBotProtection(
      { captchaToken, _hp_website, _hp_confirm, _hp_timestamp },
      req
    );

    if (!botCheck.success) {
      return NextResponse.json(
        { error: botCheck.error || "Échec de la validation anti-robot." },
        { status: 403 }
      );
    }

    // Validation: name and email are mandatory
    if (!name || !email) {
      return NextResponse.json(
        { error: "Le nom et l'adresse email sont requis pour établir votre devis." },
        { status: 400 }
      );
    }

    // Must have either cart items OR a project message/services
    const hasItems = items && Array.isArray(items) && items.length > 0;
    const hasProjectInfo = (services && services.length > 0) || message || phone || clientProfile;

    if (!hasItems && !hasProjectInfo) {
      return NextResponse.json(
        { error: "Veuillez préciser votre demande ou sélectionner des étoffes pour le devis." },
        { status: 400 }
      );
    }

    const destination = process.env.EMAIL_DEVIS_DEST || "devis@kansotex.com";
    const subjectTitle = company ? `${company} (${name})` : name;
    const subjectPrefix = clientProfile ? `[Devis ${clientProfile}]` : "[Demande de Devis]";

    // Send the email to the devis address
    // Keep a copy in the admin dashboard (never blocks the email)
    await saveLead({
      type: "DEVIS",
      name,
      email,
      phone: phone || null,
      city: city || null,
      summary: [
        clientProfile ? `Devis ${clientProfile}` : "Demande de devis",
        hasItems ? `${items.length} article(s)` : null,
        Array.isArray(services) && services.length ? services.join(", ") : null,
      ]
        .filter(Boolean)
        .join(" · "),
      details: { company: company || null, clientProfile, services, meterage, timeline, samples, items: hasItems ? items : [] },
      message: message || null,
      landingPage: req.headers.get("referer"),
      visitorId: consentedVisitorId(req),
    });

    const resolvedItems: CartItem[] = hasItems
      ? items.map((i: CartItem) => ({
          ...i,
          image:
            typeof i.image === "string" && /^(https?:)?\//.test(i.image)
              ? i.image.startsWith("/") && !i.image.startsWith("//")
                ? `https://www.kansotex.com${i.image}`
                : i.image
              : undefined,
        }))
      : [];

    const teamMailPromise = sendEmail({
      to: destination,
      replyTo: email,
      subject: `${subjectPrefix} ${subjectTitle} - Kansotex`,
      react: React.createElement(DevisEmail, {
        name,
        email,
        phone,
        company,
        clientProfile,
        services,
        meterage,
        timeline,
        samples,
        city,
        message,
        items: resolvedItems,
      }),
    });

    const clientMailPromise = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))
      ? sendEmail({
          to: email,
          subject: "Kansotex — Votre demande de devis est bien enregistrée",
          react: React.createElement(DevisConfirmationEmail, {
            name,
            company,
            clientProfile,
            services,
            meterage,
            timeline,
            city,
            items: resolvedItems,
          }),
        }).catch((err) => console.error("[devis] client confirmation failed:", err))
      : Promise.resolve();

    const [result] = await Promise.all([teamMailPromise, clientMailPromise]);

    if (!result.success) {
      return NextResponse.json(
        { error: "Erreur lors de l'envoi de l'email." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Devis API error:", error);
    return NextResponse.json(
      { error: "Erreur serveur lors de la transmission du devis." },
      { status: 500 }
    );
  }
}
