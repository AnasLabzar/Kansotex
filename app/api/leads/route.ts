import { NextResponse } from "next/server";
import { clientIp, consentedVisitorId, rateLimited, saveLead, clip } from "@/lib/tracking";

export const dynamic = "force-dynamic";

/**
 * Stores a website form submission (currently: demande de lit).
 * The email notification is still sent by the page itself through FormSubmit.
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

    const details = body.details && typeof body.details === "object" ? body.details : {};
    const reference = await saveLead({
      type: "DEMANDE_LIT",
      reference: clip(body.reference, 40) || undefined,
      name,
      phone,
      email: clip(body.email, 160),
      city: clip(body.city, 80),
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

    return NextResponse.json({ success: !!reference, reference });
  } catch (err) {
    console.error("[leads]", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
