import { NextResponse } from "next/server";
import React from "react";
import crypto from "crypto";
import { db } from "@/prisma/db";
import { sendEmail } from "@/lib/mailer";
import { clientIp, clip, consentedVisitorId, rateLimited } from "@/lib/tracking";

export const dynamic = "force-dynamic";

type Item = { id?: string; name?: string; quantity?: number; price?: number; color?: string; isFabric?: boolean };

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : 0);

function orderEmail(o: {
  reference: string;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  address: string | null;
  payment: string;
  shipping: string | null;
  items: Item[];
  total: number;
}) {
  const h = React.createElement;
  const cell = { padding: "6px 10px", borderBottom: "1px solid #eee", fontSize: "14px" };
  return h(
    "div",
    { style: { fontFamily: "Arial, sans-serif", color: "#161513" } },
    h("h2", null, `Nouvelle commande ${o.reference}`),
    h(
      "p",
      null,
      `${o.name} · ${o.phone || "—"} · ${o.email || "—"}`,
      h("br"),
      `${o.address || ""} ${o.city || ""} ${o.country || ""}`,
      h("br"),
      `Paiement : ${o.payment} · Livraison : ${o.shipping || "—"}`
    ),
    h(
      "table",
      { style: { borderCollapse: "collapse", width: "100%" } },
      h(
        "tbody",
        null,
        ...o.items.map((it, i) =>
          h("tr", { key: i }, h("td", { style: cell }, `${it.quantity ?? 1} × ${it.name ?? "Article"}${it.color ? ` (${it.color})` : ""}`), h("td", { style: { ...cell, textAlign: "right" } }, `${num(it.price)} €`))
        ),
        h("tr", null, h("td", { style: { ...cell, fontWeight: "bold" } }, "Total"), h("td", { style: { ...cell, textAlign: "right", fontWeight: "bold" } }, `${o.total} €`))
      )
    ),
    h("p", { style: { color: "#888", fontSize: "12px" } }, "Montants déclarés par le panier du site — à vérifier avant confirmation.")
  );
}

export async function POST(req: Request) {
  try {
    if (rateLimited(`order:${clientIp(req)}`, 6, 10 * 60_000)) {
      return NextResponse.json({ success: false, error: "Trop de commandes, réessayez plus tard." }, { status: 429 });
    }
    const body = await req.json();
    const { customer = {}, shipping = {}, payment = {}, items = [], totals = {} } = body || {};

    const cleanItems: Item[] = (Array.isArray(items) ? items : []).slice(0, 100).map((i: Item) => ({
      id: clip(i.id, 80) || undefined,
      name: clip(i.name, 200) || "Article",
      quantity: num(i.quantity) || 1,
      price: num(i.price),
      color: clip(i.color, 80) || undefined,
      isFabric: !!i.isFabric,
    }));
    if (!cleanItems.length) return NextResponse.json({ success: false, error: "Panier vide." }, { status: 400 });
    if (!clip(customer.firstName, 80) && !clip(customer.lastName, 80)) {
      return NextResponse.json({ success: false, error: "Nom requis." }, { status: 400 });
    }

    const reference = `KTX-${new Date().getFullYear()}-${crypto.randomInt(100000, 1000000)}`;
    const visitorId = consentedVisitorId(req);
    let source: string | null = null;
    let campaign: string | null = null;
    if (visitorId) {
      try {
        const v = await db.orm.public.Visitor.where({ id: visitorId }).first();
        source = v?.lastSource || v?.firstSource || null;
        campaign = v?.lastCampaign || v?.firstCampaign || null;
      } catch {
        // ignore
      }
    }

    const record = {
      reference,
      status: "NEW" as const,
      customerType: customer.type === "pro" ? "pro" : "individual",
      firstName: clip(customer.firstName, 80) || "",
      lastName: clip(customer.lastName, 80) || "",
      email: clip(customer.email, 160),
      phone: clip(customer.phone, 40),
      company: clip(customer.company, 160),
      iceNumber: clip(customer.iceNumber, 40),
      address: clip(shipping.address, 300),
      apartment: clip(shipping.apartment, 120),
      city: clip(shipping.city, 80),
      country: clip(shipping.country, 80),
      shippingMethod: clip(shipping.method, 40),
      notes: clip(shipping.notes, 2000),
      paymentMethod: clip(payment.method, 40) || "inconnu",
      items: JSON.stringify(cleanItems),
      itemsCount: cleanItems.reduce((n, i) => n + (i.quantity || 1), 0),
      subtotal: num(totals.subtotal),
      discount: num(totals.discount),
      shippingCost: num(totals.shipping),
      total: num(totals.finalTotal),
      currency: "EUR",
      visitorId,
      source,
      campaign,
    };

    let saved = false;
    try {
      await db.orm.public.ShopOrder.create(record);
      saved = true;
      if (visitorId) {
        await db.orm.public.TrackEvent.create({
          visitorId,
          sessionId: "server",
          type: "order",
          path: "/checkout",
          title: `Commande ${reference}`,
          referrer: null,
          data: JSON.stringify({ reference, total: record.total, items: record.itemsCount }),
        });
        const v = await db.orm.public.Visitor.where({ id: visitorId }).first();
        if (v) {
          await db.orm.public.Visitor.where({ id: visitorId }).update({
            name: `${record.firstName} ${record.lastName}`.trim() || v.name,
            email: record.email || v.email,
            phone: record.phone || v.phone,
          });
        }
      }
    } catch (err) {
      console.error("[orders] DB save failed — order kept in logs:", err);
    }
    // Always keep a trace in the logs (recovery if the database is unreachable)
    console.log("New Kansotex Order Placed:", JSON.stringify({ ...record, saved }));

    // Notify the shop (never blocks the customer)
    const dest = process.env.EMAIL_ORDERS_DEST || process.env.EMAIL_DEVIS_DEST || "m.anaslabzar@gmail.com";
    // Awaited (with a cap) so the serverless function does not stop before the email leaves
    const mail = sendEmail({
      to: dest,
      replyTo: record.email || undefined,
      subject: `[Commande ${reference}] ${record.firstName} ${record.lastName} — ${record.total} €`,
      react: orderEmail({
        reference,
        name: `${record.firstName} ${record.lastName}`.trim(),
        email: record.email,
        phone: record.phone,
        city: record.city,
        country: record.country,
        address: record.address,
        payment: record.paymentMethod,
        shipping: record.shippingMethod,
        items: cleanItems,
        total: record.total,
      }),
    }).catch((e) => console.error("[orders] email failed:", e));
    await Promise.race([mail, new Promise((r) => setTimeout(r, 5000))]);

    return NextResponse.json({
      success: true,
      orderId: reference,
      createdAt: new Date().toISOString(),
      customer,
      items: cleanItems,
      totals,
    });
  } catch (error) {
    console.error("Order processing error:", error);
    return NextResponse.json({ success: false, error: "Erreur lors du traitement de la commande." }, { status: 500 });
  }
}
