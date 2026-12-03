import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { Eyebrow, Title, Paragraph, DataTable, CTA, Note, casablancaDate } from "./kit";

export interface PasswordResetEmailProps {
  resetUrl: string;
  name?: string | null;
  expiresInMinutes?: number;
  requestedAt?: string;
  ip?: string | null;
  location?: string | null;
  device?: string | null;
}

/** Sent to an admin when they request a password reset link. */
export const PasswordResetEmail = ({
  resetUrl = "https://www.kansotex.com/fr/admin/reset?token=demo",
  name = "Anas",
  expiresInMinutes = 30,
  requestedAt = casablancaDate(),
  ip = "197.230.x.x",
  location = "Marrakech, MA",
  device = "Chrome · Windows",
}: PasswordResetEmailProps) => {
  return (
    <BaseTemplate previewText="Réinitialisation de votre mot de passe administrateur Kansotex" tagline="Sécurité Administration">
      <Eyebrow center>Accès administrateur</Eyebrow>
      <Title display center>
        RÉINITIALISER VOTRE MOT DE PASSE
      </Title>
      <Paragraph>
        Bonjour{name ? ` ${name}` : ""}, nous avons reçu une demande de réinitialisation du mot de passe pour votre compte administrateur Kansotex.
      </Paragraph>

      <CTA href={resetUrl}>Définir un nouveau mot de passe</CTA>

      <DataTable
        title="Détails de la demande"
        rows={[
          { label: "Date", value: requestedAt },
          { label: "Validité", value: `${expiresInMinutes} minutes (lien à usage unique)` },
          { label: "Appareil", value: device || "" },
          { label: "Localisation", value: location || "" },
          { label: "Adresse IP", value: ip || "" },
        ]}
      />

      <Note tone="warn">
        Si vous n&apos;êtes pas à l&apos;origine de cette demande, ignorez cet email : votre mot de passe actuel reste inchangé et ce lien expirera automatiquement.
      </Note>
    </BaseTemplate>
  );
};

export default PasswordResetEmail;
