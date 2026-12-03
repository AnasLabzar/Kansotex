import * as React from "react";
import { Link } from "@react-email/components";
import { BaseTemplate } from "./BaseTemplate";
import { C, Eyebrow, Title, Paragraph, DataTable, Note } from "./kit";

export interface ContactEmailProps {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message?: string;
  projectDescription?: string;
}

/** Internal notification sent to the Kansotex team when a visitor submits the contact form. */
export const ContactEmail = ({
  name = "Client Kansotex",
  email = "client@example.com",
  phone = "",
  subject = "Prise de contact générale",
  message = "",
  projectDescription = "",
}: ContactEmailProps) => {
  const finalMessage = message || projectDescription || "Aucun message précisé.";

  return (
    <BaseTemplate previewText={`Nouveau message de contact : ${name}${subject ? ` (${subject})` : ""}`}>
      <Eyebrow center>Formulaire de contact</Eyebrow>
      <Title display center>
        NOUVEAU MESSAGE REÇU
      </Title>
      <Paragraph>
        Bonjour l&apos;équipe Kansotex, un visiteur vient de vous écrire depuis le site kansotex.com :
      </Paragraph>

      <DataTable
        title="Coordonnées & objet"
        rows={[
          { label: "Expéditeur", value: name },
          {
            label: "Email",
            value: (
              <Link href={`mailto:${email}`} style={{ color: C.goldDark, textDecoration: "none", fontWeight: 600 }}>
                {email}
              </Link>
            ),
          },
          {
            label: "Téléphone",
            value: phone ? (
              <Link href={`tel:${phone.replace(/\s/g, "")}`} style={{ color: C.ink, textDecoration: "none" }}>
                {phone}
              </Link>
            ) : (
              ""
            ),
          },
          { label: "Objet", value: subject || "" },
        ]}
      />

      <DataTable
        title="Message"
        rows={[{ label: "Contenu", value: <span style={{ whiteSpace: "pre-wrap" }}>{finalMessage}</span> }]}
      />

      <Note tone="neutral">
        Répondez directement à cet email : le champ Reply-To est configuré sur {email}.
      </Note>
    </BaseTemplate>
  );
};

export default ContactEmail;
