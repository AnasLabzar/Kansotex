import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, RefBadge, Steps, CTA, HelpBlock, firstName } from "./kit";
import { DEMO_ORDER, OrderDeliveryTable, OrderItemsSummary, type OrderEmailData } from "./order-shared";

export interface OrderConfirmationEmailProps {
  order: OrderEmailData;
}

/** Sent to the client immediately after placing a shop order on /checkout. */
export const OrderConfirmationEmail = ({ order = DEMO_ORDER }: OrderConfirmationEmailProps) => {
  const o = order || DEMO_ORDER;
  const fn = firstName(o.firstName);

  return (
    <BaseTemplate previewText={`Commande ${o.reference} enregistrée — Maison Kansotex`}>
      <Eyebrow center>Confirmation de commande</Eyebrow>
      <Title display center>
        MERCI POUR VOTRE COMMANDE
      </Title>
      <Paragraph center>
        Bonjour{fn ? ` ${fn}` : ""}, nous avons bien enregistré votre commande. Notre équipe à Marrakech la vérifie et vous confirmera sa mise en préparation très rapidement.
      </Paragraph>

      <RefBadge
        label="Référence commande"
        value={o.reference}
        hint="Conservez cette référence pour suivre votre commande"
      />

      <OrderItemsSummary order={o} />
      <OrderDeliveryTable order={o} />

      <Steps
        title="Prochaines étapes"
        items={[
          { title: "Vérification par notre équipe", detail: "Contrôle des quantités, métrages et disponibilité." },
          { title: "Confirmation & règlement", detail: "Un conseiller valide avec vous les modalités de paiement et livraison." },
          { title: "Préparation & expédition", detail: "Emballage soigné depuis notre atelier à Marrakech." },
        ]}
      />

      <CTA href={`${SITE_URL}/fr/products`}>Continuer votre visite</CTA>

      <HelpBlock />
    </BaseTemplate>
  );
};

export default OrderConfirmationEmail;
