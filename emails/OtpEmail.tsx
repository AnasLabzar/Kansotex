import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { Eyebrow, Title, Paragraph, RefBadge, DataTable, Note } from "./kit";

export interface OtpEmailProps {
  email?: string;
  code?: string;
  requestedAt?: string;
  expiresInMinutes?: number;
}

/** One-time login code for the Pro space. */
export const OtpEmail = ({
  email = "architecte@studio.com",
  code = "384920",
  requestedAt = "2 décembre 2026 à 10:42 (Marrakech)",
  expiresInMinutes = 15,
}: OtpEmailProps) => {
  const formatted = code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
  return (
    <BaseTemplate
      previewText={`Votre code de connexion Kansotex : ${code} (valable ${expiresInMinutes} min)`}
      tagline="Espace professionnel"
    >
      <Eyebrow center>Connexion sécurisée</Eyebrow>
      <Title display center>
        VOTRE CODE DE CONNEXION
      </Title>
      <Paragraph center>
        Saisissez ce code pour accéder à votre Espace Pro Kansotex : tarifs professionnels, nuanciers et suivi direct avec l&apos;atelier.
      </Paragraph>
      <RefBadge big label="Code à usage unique" value={formatted} hint={`Valable ${expiresInMinutes} minutes`} />
      <DataTable
        title="Détails"
        rows={[
          { label: "Compte", value: email },
          { label: "Demandé le", value: requestedAt },
        ]}
      />
      <Note tone="neutral">
        Si vous n&apos;êtes pas à l&apos;origine de cette demande, ignorez simplement ce message : personne ne peut accéder à votre compte sans ce code.
      </Note>
    </BaseTemplate>
  );
};

export default OtpEmail;
