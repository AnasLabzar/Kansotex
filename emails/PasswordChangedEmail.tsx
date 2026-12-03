import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, DataTable, CTA, Note, casablancaDate } from "./kit";

export interface PasswordChangedEmailProps {
  name?: string | null;
  changedAt?: string;
  ip?: string | null;
  location?: string | null;
  device?: string | null;
}

/** Security alert sent after an admin password is changed or reset. */
export const PasswordChangedEmail = ({
  name = "Anas",
  changedAt = casablancaDate(),
  ip = "197.230.x.x",
  location = "Marrakech, MA",
  device = "Chrome · Windows",
}: PasswordChangedEmailProps) => {
  return (
    <BaseTemplate previewText="Votre mot de passe administrateur Kansotex a été modifié" tagline="Sécurité Administration">
      <Eyebrow center>Alerte de sécurité</Eyebrow>
      <Title display center>
        MOT DE PASSE MODIFIÉ
      </Title>
      <Paragraph>
        Bonjour{name ? ` ${name}` : ""}, le mot de passe de votre compte administrateur Kansotex vient d&apos;être mis à jour avec succès.
      </Paragraph>

      <DataTable
        title="Activité enregistrée"
        rows={[
          { label: "Date", value: changedAt },
          { label: "Appareil", value: device || "" },
          { label: "Localisation", value: location || "" },
          { label: "Adresse IP", value: ip || "" },
        ]}
      />

      <Note tone="ok">
        Tout lien de réinitialisation précédemment demandé est automatiquement invalidé.
      </Note>

      <CTA href={`${SITE_URL}/fr/admin`}>Accéder à l&apos;administration</CTA>
    </BaseTemplate>
  );
};

export default PasswordChangedEmail;
