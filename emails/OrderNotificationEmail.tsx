import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, RefBadge, DataTable, Note, CTA, formatMoney } from "./kit";
import { DEMO_ORDER, OrderDeliveryTable, OrderItemsSummary, type OrderEmailData } from "./order-shared";

export interface OrderNotificationEmailProps {
  order: OrderEmailData;
  source?: string | null;
}

/** Internal notification sent to the Kansotex shop team when a new order is placed. */
export const OrderNotificationEmail = ({ order = DEMO_ORDER, source = null }: OrderNotificationEmailProps) => {
  const o = order || DEMO_ORDER;
  const fullName = `${o.firstName || ""} ${o.lastName || ""}`.trim() || "Client";

  return (
    <BaseTemplate
      previewText={`Nouvelle commande ${o.reference} — ${fullName} (${formatMoney(o.total, o.currency)})`}
      tagline="Boutique Kansotex · Nouvelle commande"
    >
      <Eyebrow center>Nouvelle commande boutique</Eyebrow>
      <Title display center>
        COMMANDE {o.reference}
      </Title>
      <Paragraph center>
        Une nouvelle commande vient d&apos;être passée sur kansotex.com par <strong>{fullName}</strong> pour un montant de{" "}
        <strong>{formatMoney(o.total, o.currency)}</strong>.
      </Paragraph>

      <RefBadge label="Référence" value={o.reference} hint={`Total déclaré : ${formatMoney(o.total, o.currency)}`} />

      <OrderItemsSummary order={o} />
      <OrderDeliveryTable order={o} />

      {source && <DataTable title="Acquisition" rows={[{ label: "Source", value: source }]} />}

      <Note tone="warn">
        Montants déclarés par le panier du navigateur : pensez à vérifier le stock, les métrages et les frais de livraison avant confirmation au client.
      </Note>

      <CTA href={`${SITE_URL}/fr/admin`}>Ouvrir le Command Center</CTA>
    </BaseTemplate>
  );
};

export default OrderNotificationEmail;
