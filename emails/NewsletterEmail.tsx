import * as React from "react";
import { BaseTemplate } from "./BaseTemplate";
import { SITE_URL, Eyebrow, Title, Paragraph, CTA, Note, HelpBlock } from "./kit";

export interface NewsletterEmailProps {
  email: string;
}

/** Welcome email sent when a visitor subscribes to the Kansotex newsletter. */
export const NewsletterEmail = ({ email = "john@example.com" }: NewsletterEmailProps) => {
  return (
    <BaseTemplate previewText="Bienvenue dans le cercle privé de la Maison Kansotex">
      <Eyebrow center>Cercle privilégié</Eyebrow>
      <Title display center>
        BIENVENUE CHEZ KANSOTEX
      </Title>
      <Paragraph center>
        Merci de rejoindre notre cercle privilégié. Vous faites désormais partie des premiers à recevoir nos nouvelles collections, nos inspirations architecturales et nos réalisations In &amp; Outdoor à Marrakech.
      </Paragraph>
      <Paragraph center>
        Notre vocation est de sublimer vos espaces en alliant matières nobles, finitions sur mesure et savoir-faire textile d&apos;excellence.
      </Paragraph>

      <CTA href={`${SITE_URL}/fr/univers`} secondary={{ href: `${SITE_URL}/fr/catalogues`, label: "Consulter nos catalogues" }}>
        Découvrir nos univers
      </CTA>

      <Note tone="neutral">
        Inscription enregistrée pour <strong>{email}</strong>. Pour toute demande sur mesure, répondez simplement à cet email.
      </Note>

      <HelpBlock />
    </BaseTemplate>
  );
};

export default NewsletterEmail;
