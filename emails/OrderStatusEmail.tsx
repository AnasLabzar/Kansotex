import * as React from "react";
import { Section } from "@react-email/components";
import { BaseTemplate } from "./BaseTemplate";
import { FONT_SANS, SITE_URL, Eyebrow, Title, Paragraph, RefBadge, CTA, HelpBlock, firstName } from "./kit";
import { DEMO_ORDER, ORDER_STATUS_COPY, OrderDeliveryTable, OrderItemsSummary, type OrderEmailData } from "./order-shared";

export interface OrderStatusEmailProps {
  order: OrderEmailData;
  status: string;
}

/** Sent to the client when an admin updates an order status and enables notification. */
export const OrderStatusEmail = ({ order = DEMO_ORDER, status = "CONFIRMED" }: OrderStatusEmailProps) => {
  const o = order || DEMO_ORDER;
  const fn = firstName(o.firstName);
  const copy = ORDER_STATUS_COPY[status] || ORDER_STATUS_COPY.CONFIRMED;

  return (
    <BaseTemplate previewText={`Commande ${o.reference} : ${copy.label}`}>
      <Eyebrow center>Suivi de commande</Eyebrow>
      <Title display center>
        {copy.title}
      </Title>

      <Section style={{ textAlign: "center", margin: "0 0 18px 0" }}>
        <span
          style={{
            display: "inline-block",
            backgroundColor: copy.color,
            color: "#ffffff",
            fontFamily: FONT_SANS,
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            padding: "6px 16px",
            borderRadius: "999px",
          }}
        >
          {copy.label}
        </span>
      </Section>

      <Paragraph center>
        Bonjour{fn ? ` ${fn}` : ""}, {copy.text}
      </Paragraph>

      <RefBadge label="Référence commande" value={o.reference} />

      <OrderItemsSummary order={o} />
      <OrderDeliveryTable order={o} />

      <CTA href={`${SITE_URL}/fr/contact`}>Contacter l&apos;atelier</CTA>

      <HelpBlock />
    </BaseTemplate>
  );
};

export default OrderStatusEmail;
