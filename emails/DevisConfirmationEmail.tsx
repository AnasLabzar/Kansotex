import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, DataTable, Steps, CTA, HelpBlock, firstName } from "./kit";
import type { CartItem } from "./DevisEmail";

export interface DevisConfirmationEmailProps {
  name: string;
  company?: string | null;
  clientProfile?: string | null;
  services?: string[];
  meterage?: string | null;
  timeline?: string | null;
  city?: string | null;
  items?: CartItem[];
}

/** Sent to the client after submitting a quote request on /devis. */
export const DevisConfirmationEmail = ({
  name = "Leïla Amrani",
  company = "Studio Atlas",
  clientProfile = "Architecte",
  services = ["Rideaux", "Linge de lit"],
  meterage = "120 m",
  timeline = "Sous 1 mois",
  city = "Marrakech",
  items = [],
}: DevisConfirmationEmailProps) => {
  const fn = firstName(name);
  const itemsText =
    items && items.length
      ? items.map((i) => `${i.quantity} × ${i.name}${i.colorName ? ` (${i.colorName})` : ""}`).join(" · ")
      : "";

  return (
    <BaseTemplate previewText="Votre demande de devis Kansotex est bien enregistrée">
      <Eyebrow center>Demande de devis</Eyebrow>
      <Title display center>
        VOTRE PROJET EST À L&apos;ÉTUDE
      </Title>
      <Paragraph center>
        Bonjour{fn ? ` ${fn}` : ""}, merci pour votre confiance. Notre bureau d&apos;étude textile à Marrakech examine votre cahier des charges et vous transmettra un devis détaillé sous 24 à 48h ouvrées.
      </Paragraph>

      <DataTable
        title="Récapitulatif de votre demande"
        rows={[
          { label: "Société / agence", value: company || "" },
          { label: "Profil", value: clientProfile || "" },
          { label: "Prestations", value: services?.length ? services.join(" · ") : "" },
          { label: "Métrage estimé", value: meterage || "" },
          { label: "Échéance", value: timeline || "" },
          { label: "Ville", value: city || "" },
          { label: "Sélection", value: itemsText },
        ]}
      />

      <Steps
        title="Déroulement"
        items={[
          { title: "Analyse technique", detail: "Sélection des étoffes, métrages et finitions adaptés à votre projet." },
          { title: "Envoi d'échantillons (si demandé)", detail: "Expédition de nos nuanciers physiques depuis notre showroom." },
          { title: "Devis détaillé", detail: "Chiffrage complet avec délais de confection et livraison." },
        ]}
      />

      <CTA href={`${SITE_URL}/fr/pro`} secondary={{ href: `${SITE_URL}/fr/catalogues`, label: "Parcourir nos catalogues" }}>
        Découvrir l&apos;Espace Pro
      </CTA>

      <HelpBlock />
    </BaseTemplate>
  );
};

export default DevisConfirmationEmail;
