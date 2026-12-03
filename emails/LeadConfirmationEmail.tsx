import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, RefBadge, DataTable, Steps, CTA, HelpBlock, firstName } from "./kit";

export interface LeadConfirmationEmailProps {
  name: string;
  reference: string;
  sizes?: string[];
  mattressHeight?: string | null;
  products?: string[];
  beds?: number | string | null;
  usage?: string | null;
  city?: string | null;
  phone?: string | null;
  locale?: "fr" | "en";
}

/** Sent to the client after the "demande de lit" form (only when an email was given). */
export const LeadConfirmationEmail = ({
  name = "Salma Benali",
  reference = "KTX-LIT-48213",
  sizes = ["160 × 200 cm"],
  mattressHeight = "30 cm",
  products = ["Drap housse", "Taies d'oreiller"],
  beds = 2,
  usage = "Maison / Riad",
  city = "Marrakech",
  phone = "+212 6 00 00 00 00",
  locale = "fr",
}: LeadConfirmationEmailProps) => {
  const en = locale === "en";
  const fn = firstName(name);

  return (
    <BaseTemplate
      previewText={
        en
          ? `Request ${reference} received — we'll call you back shortly.`
          : `Demande ${reference} bien reçue — un conseiller vous rappelle très vite.`
      }
      tagline={en ? "Bespoke Bedding · Marrakech Atelier" : "Linge de Lit Sur Mesure · Atelier Marrakech"}
    >
      <Eyebrow center>{en ? "Request confirmed" : "Demande enregistrée"}</Eyebrow>
      <Title display center>
        {en ? "THANK YOU FOR YOUR REQUEST" : "NOUS AVONS BIEN REÇU VOTRE DEMANDE"}
      </Title>
      <Paragraph center>
        {en
          ? `Hello${fn ? ` ${fn}` : ""}, our bedding team in Marrakech has received your measurements and will get back to you within 24 business hours.`
          : `Bonjour${fn ? ` ${fn}` : ""}, notre équipe atelier à Marrakech a bien enregistré vos dimensions et vous recontactera sous 24 heures ouvrées.`}
      </Paragraph>

      <RefBadge
        label={en ? "Request reference" : "Référence de votre demande"}
        value={reference}
        hint={en ? "Keep this reference for your advisor" : "Conservez cette référence lors de nos échanges"}
      />

      <DataTable
        title={en ? "Your summary" : "Récapitulatif"}
        rows={[
          { label: en ? "Dimensions" : "Dimension(s)", value: sizes?.length ? sizes.join(" · ") : "" },
          { label: en ? "Mattress height" : "Hauteur matelas", value: mattressHeight || "" },
          { label: en ? "Items" : "Articles souhaités", value: products?.length ? products.join(" · ") : "" },
          { label: en ? "Number of beds" : "Nombre de lits", value: beds ? String(beds) : "" },
          { label: en ? "Usage" : "Usage", value: usage || "" },
          { label: en ? "City" : "Ville", value: city || "" },
          { label: en ? "Phone / WhatsApp" : "Téléphone / WhatsApp", value: phone || "" },
        ]}
      />

      <Steps
        title={en ? "What happens next" : "Les prochaines étapes"}
        items={
          en
            ? [
                { title: "Atelier review", detail: "We verify fabric availability and exact bonnet/hem dimensions." },
                { title: "Tailored proposal within 24h", detail: "An advisor calls or messages you on WhatsApp with pricing and samples." },
                { title: "Bespoke tailoring in Marrakech", detail: "Cut and sewn to your bed dimensions in our workshop." },
              ]
            : [
                { title: "Étude par notre atelier", detail: "Vérification des dimensions, bonnets et disponibilité des étoffes." },
                { title: "Proposition sur mesure sous 24h", detail: "Un conseiller vous contacte par téléphone ou WhatsApp avec votre devis." },
                { title: "Confection à Marrakech", detail: "Coupe et finitions réalisées aux mesures exactes de votre literie." },
              ]
        }
      />

      <CTA href={`${SITE_URL}/${locale}/univers/linge-de-lit`}>
        {en ? "Explore our bed linen" : "Découvrir notre linge de lit"}
      </CTA>

      <HelpBlock en={en} />
    </BaseTemplate>
  );
};

export default LeadConfirmationEmail;
