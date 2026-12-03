import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, DataTable, CTA, HelpBlock, firstName } from "./kit";

export interface ContactConfirmationEmailProps {
  name: string;
  subject?: string | null;
  message: string;
}

/** Sent to the visitor after submitting the Contact form. */
export const ContactConfirmationEmail = ({
  name = "Youssef",
  subject = "Projet hôtel",
  message = "Bonjour, nous rénovons un riad de 12 chambres et souhaitons un accompagnement complet.",
}: ContactConfirmationEmailProps) => {
  const fn = firstName(name);

  return (
    <BaseTemplate previewText="Votre message a bien été transmis à la Maison Kansotex">
      <Eyebrow center>Message transmis</Eyebrow>
      <Title display center>
        MERCI DE VOTRE MESSAGE
      </Title>
      <Paragraph center>
        Bonjour{fn ? ` ${fn}` : ""}, votre message a bien été reçu par notre équipe à Marrakech. Un conseiller vous répondra dans les plus brefs délais.
      </Paragraph>

      <DataTable
        title="Votre message"
        rows={[
          { label: "Objet", value: subject || "Prise de contact" },
          { label: "Message", value: <span style={{ whiteSpace: "pre-wrap" }}>{message}</span> },
        ]}
      />

      <CTA href={`${SITE_URL}/fr/catalogues`} secondary={{ href: `${SITE_URL}/fr/savoir-faire`, label: "Découvrir notre atelier" }}>
        Consulter nos catalogues
      </CTA>

      <HelpBlock />
    </BaseTemplate>
  );
};

export default ContactConfirmationEmail;
