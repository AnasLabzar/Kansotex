import * as React from "react";
import { Section, Row, Column, Text } from "@react-email/components";
import { C, FONT_SANS, DataTable, formatMoney } from "./kit";

export type OrderEmailItem = {
  name?: string;
  quantity?: number;
  price?: number;
  color?: string;
  isFabric?: boolean;
};

export type OrderEmailData = {
  reference: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  iceNumber?: string | null;
  address?: string | null;
  apartment?: string | null;
  city?: string | null;
  country?: string | null;
  shippingMethod?: string | null;
  paymentMethod: string;
  notes?: string | null;
  items: OrderEmailItem[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  currency?: string;
  createdAt?: string;
};

export const DEMO_ORDER: OrderEmailData = {
  reference: "KTX-2026-481209",
  firstName: "Salma",
  lastName: "Benali",
  email: "salma@studio-atlas.ma",
  phone: "+212 6 61 00 00 00",
  company: "Studio Atlas",
  address: "24 Rue de la Liberté, Guéliz",
  city: "Marrakech",
  country: "Maroc",
  shippingMethod: "Atelier Marrakech",
  paymentMethod: "transfer",
  items: [
    { name: "Parure Satin de Coton 500 Fils", quantity: 2, price: 240, color: "Ivoire" },
    { name: "Lin Lavé Grande Largeur 300 cm", quantity: 8.5, price: 42, color: "Sable", isFabric: true },
  ],
  subtotal: 837,
  discount: 0,
  shippingCost: 0,
  total: 837,
  currency: "EUR",
};

export const PAYMENT_LABELS: Record<string, string> = {
  transfer: "Virement bancaire",
  cod: "Paiement à la livraison",
  pro_invoice: "Facture pro (30 jours)",
  card: "Carte bancaire",
};

export const ORDER_STATUS_COPY: Record<
  string,
  { label: string; title: string; text: string; color: string }
> = {
  NEW: {
    label: "Reçue",
    title: "COMMANDE ENREGISTRÉE",
    text: "Votre commande est enregistrée et va être vérifiée par notre équipe.",
    color: "#c5a059",
  },
  CONFIRMED: {
    label: "Confirmée",
    title: "COMMANDE CONFIRMÉE",
    text: "Bonne nouvelle : votre commande est confirmée et passe en préparation dans notre atelier.",
    color: "#3d6b8c",
  },
  PAID: {
    label: "Payée",
    title: "PAIEMENT REÇU",
    text: "Nous avons bien reçu votre paiement. Merci ! Votre commande est en préparation.",
    color: "#2f7a45",
  },
  SHIPPED: {
    label: "Expédiée",
    title: "COMMANDE EXPÉDIÉE",
    text: "Votre colis vient de quitter notre atelier de Marrakech. Notre équipe reste joignable pour tout suivi.",
    color: "#6d5aa8",
  },
  DELIVERED: {
    label: "Livrée",
    title: "COMMANDE LIVRÉE",
    text: "Votre commande a été livrée. Nous espérons que nos matières vous apporteront entière satisfaction.",
    color: "#161513",
  },
  CANCELLED: {
    label: "Annulée",
    title: "COMMANDE ANNULÉE",
    text: "Votre commande a été annulée suite à votre demande ou après échange avec notre équipe.",
    color: "#b4442a",
  },
};

export function OrderItemsSummary({ order }: { order: OrderEmailData }) {
  const cur = order.currency || "EUR";
  return (
    <Section
      style={{
        backgroundColor: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: "6px",
        padding: "18px 20px",
        margin: "0 0 22px 0",
      }}
    >
      <Text
        style={{
          fontFamily: FONT_SANS,
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: C.ink,
          margin: "0 0 12px 0",
        }}
      >
        Articles ({order.items.length})
      </Text>

      {order.items.map((it, idx) => {
        const qty = it.quantity ?? 1;
        const unit = it.isFabric ? "m" : "×";
        const lineTotal = (it.price || 0) * qty;
        return (
          <Row
            key={(it.name || "item") + idx}
            style={{
              borderTop: idx === 0 ? "none" : `1px solid ${C.borderSoft}`,
              paddingTop: idx === 0 ? "0" : "10px",
              paddingBottom: "10px",
            }}
          >
            <Column style={{ width: "70%", verticalAlign: "top", paddingRight: "10px" }}>
              <Text style={{ fontFamily: FONT_SANS, fontSize: "13px", fontWeight: 600, color: C.ink, margin: "0 0 2px 0" }}>
                {it.name || "Article"}
              </Text>
              <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: 0 }}>
                Quantité : {qty} {unit}
                {it.color ? ` · ${it.color}` : ""}
              </Text>
            </Column>
            <Column style={{ width: "30%", verticalAlign: "top", textAlign: "right" }}>
              <Text style={{ fontFamily: FONT_SANS, fontSize: "13px", fontWeight: 600, color: C.ink, margin: 0 }}>
                {lineTotal > 0 ? formatMoney(lineTotal, cur) : "Sur devis"}
              </Text>
            </Column>
          </Row>
        );
      })}

      <Section style={{ borderTop: `1px solid ${C.border}`, paddingTop: "12px", marginTop: "4px" }}>
        <Row style={{ marginBottom: "5px" }}>
          <Column style={{ width: "60%" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: 0 }}>Sous-total</Text>
          </Column>
          <Column style={{ width: "40%", textAlign: "right" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.ink, margin: 0 }}>
              {formatMoney(order.subtotal, cur)}
            </Text>
          </Column>
        </Row>

        {order.discount > 0 && (
          <Row style={{ marginBottom: "5px" }}>
            <Column style={{ width: "60%" }}>
              <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: 0 }}>Remise</Text>
            </Column>
            <Column style={{ width: "40%", textAlign: "right" }}>
              <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.okText, margin: 0 }}>
                − {formatMoney(order.discount, cur)}
              </Text>
            </Column>
          </Row>
        )}

        <Row style={{ marginBottom: "8px" }}>
          <Column style={{ width: "60%" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: 0 }}>
              Livraison{order.shippingMethod ? ` (${order.shippingMethod})` : ""}
            </Text>
          </Column>
          <Column style={{ width: "40%", textAlign: "right" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.ink, margin: 0 }}>
              {order.shippingCost > 0 ? formatMoney(order.shippingCost, cur) : "Offerte / À confirmer"}
            </Text>
          </Column>
        </Row>

        <Row style={{ borderTop: `1px solid ${C.borderSoft}`, paddingTop: "8px" }}>
          <Column style={{ width: "60%" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "14px", fontWeight: 700, color: C.ink, margin: 0 }}>Total</Text>
          </Column>
          <Column style={{ width: "40%", textAlign: "right" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "15px", fontWeight: 700, color: C.ink, margin: 0 }}>
              {formatMoney(order.total, cur)}
            </Text>
          </Column>
        </Row>
      </Section>
    </Section>
  );
}

export function OrderDeliveryTable({ order }: { order: OrderEmailData }) {
  const fullName = `${order.firstName || ""} ${order.lastName || ""}`.trim() || "Client";
  const address = [order.address, order.apartment, order.city, order.country].filter(Boolean).join(", ");
  return (
    <DataTable
      title="Livraison & règlement"
      rows={[
        { label: "Client", value: fullName },
        { label: "Société", value: order.company ? `${order.company}${order.iceNumber ? ` · ICE ${order.iceNumber}` : ""}` : "" },
        { label: "Téléphone", value: order.phone || "" },
        { label: "Email", value: order.email || "" },
        { label: "Adresse", value: address },
        { label: "Livraison", value: order.shippingMethod || "" },
        { label: "Règlement", value: PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod },
        { label: "Remarques", value: order.notes || "" },
      ]}
    />
  );
}
