import * as React from "react";
import { Section, Row, Column, Img, Text, Link } from "@react-email/components";
import { BaseTemplate } from "./BaseTemplate";
import { C, FONT_SANS, Eyebrow, Title, Paragraph, DataTable, Note } from "./kit";

export interface CartItem {
  id: string;
  name: string;
  quantity: number;
  image?: string;
  price?: number;
  colorName?: string;
}

export interface DevisEmailProps {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  clientProfile?: string;
  services?: string[];
  meterage?: string;
  timeline?: string;
  samples?: string;
  city?: string;
  message?: string;
  items?: CartItem[];
}

/** Internal notification sent to the Kansotex team when a quote request is submitted. */
export const DevisEmail = ({
  name = "Client Kansotex",
  email = "client@example.com",
  phone = "",
  company = "",
  clientProfile = "Projet Sur-Mesure",
  services = [],
  meterage = "",
  timeline = "",
  samples = "",
  city = "",
  message = "",
  items = [],
}: DevisEmailProps) => {
  const isCartQuote = items && items.length > 0;

  return (
    <BaseTemplate previewText={`Demande de devis : ${name} (${company || clientProfile})`}>
      <Eyebrow center>{isCartQuote ? "Devis Sélection B2B" : "Demande de devis sur mesure"}</Eyebrow>
      <Title display center>
        {isCartQuote ? "DEVIS PANIER B2B" : "NOUVELLE DEMANDE DE DEVIS"}
      </Title>
      <Paragraph>
        Bonjour l&apos;équipe Kansotex, une nouvelle demande de devis vient d&apos;être soumise sur kansotex.com :
      </Paragraph>

      <DataTable
        title="Coordonnées du client"
        rows={[
          { label: "Nom & prénom", value: name },
          { label: "Société / agence", value: company || "Particulier" },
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
              "Non renseigné"
            ),
          },
          { label: "Profil", value: clientProfile || "" },
          { label: "Ville / région", value: city || "" },
        ]}
      />

      {(!isCartQuote || (services && services.length > 0) || meterage || timeline || samples || message) && (
        <DataTable
          title="Spécifications du projet"
          rows={[
            { label: "Prestations", value: services && services.length ? services.join(" · ") : "" },
            { label: "Métrage estimé", value: meterage || "" },
            { label: "Échéance", value: timeline || "" },
            { label: "Échantillons", value: samples || "" },
            {
              label: "Cahier des charges",
              value: message ? <span style={{ whiteSpace: "pre-wrap" }}>{message}</span> : "",
            },
          ]}
        />
      )}

      {isCartQuote && (
        <Section
          style={{
            backgroundColor: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: "6px",
            padding: "18px 20px",
            margin: "0 0 22px 0",
          }}
        >
          <Text
            style={{
              fontFamily: FONT_SANS,
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: C.ink,
              margin: "0 0 12px 0",
            }}
          >
            Articles sélectionnés ({items.length})
          </Text>
          {items.map((item, idx) => (
            <Row
              key={item.id || idx}
              style={{
                borderTop: idx === 0 ? "none" : `1px solid ${C.borderSoft}`,
                paddingTop: idx === 0 ? "0" : "12px",
                paddingBottom: idx === items.length - 1 ? "0" : "12px",
              }}
            >
              <Column style={{ width: "68px", verticalAlign: "top", paddingRight: "14px" }}>
                {item.image ? (
                  <Img
                    src={item.image}
                    width="60"
                    height="72"
                    alt={item.name}
                    style={{ objectFit: "cover", borderRadius: "4px", display: "block" }}
                  />
                ) : (
                  <div style={{ width: "60px", height: "72px", backgroundColor: C.surface, borderRadius: "4px" }} />
                )}
              </Column>
              <Column style={{ verticalAlign: "top" }}>
                <Text style={{ fontFamily: FONT_SANS, fontSize: "13px", fontWeight: 600, color: C.ink, margin: "0 0 4px 0" }}>
                  {item.name}
                </Text>
                {item.colorName && (
                  <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: "0 0 2px 0" }}>
                    Variante : {item.colorName}
                  </Text>
                )}
                <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.inkSoft, margin: 0 }}>
                  Quantité : {item.quantity}
                </Text>
              </Column>
            </Row>
          ))}
        </Section>
      )}

      <Note tone="neutral">
        Répondez directement à cet email pour contacter {name} ({email}).
      </Note>
    </BaseTemplate>
  );
};

export default DevisEmail;
