import * as React from "react";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Img,
  Text,
  Hr,
  Link,
} from "@react-email/components";
import { C, EMAIL, FONT_SANS, PHONE, PHONE_HREF, SITE_URL } from "./kit";

export interface BaseTemplateProps {
  children: React.ReactNode;
  previewText: string;
  tagline?: string;
}

const KANSOTEX_LOGO_WHITE = `${SITE_URL}/KANSOTEX-marque-1-white.png`;
const KANSOTEX_ICON = `${SITE_URL}/icon.png`;

export const BaseTemplate = ({
  children,
  previewText,
  tagline = "Maison Textile · Marrakech depuis 2012",
}: BaseTemplateProps) => {
  return (
    <Html lang="fr">
      <Head>
        <title>{previewText}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>
      <Preview>{previewText}</Preview>

      <Body style={{ backgroundColor: C.bg, margin: 0, padding: 0, fontFamily: FONT_SANS }}>
        <Section style={{ padding: "32px 12px", backgroundColor: C.bg, width: "100%" }}>
          <Container
            style={{
              backgroundColor: C.card,
              maxWidth: "600px",
              margin: "0 auto",
              borderRadius: "8px",
              overflow: "hidden",
              border: `1px solid ${C.border}`,
              padding: 0,
            }}
          >
            {/* Header noir + logo blanc + filet doré */}
            <Section style={{ backgroundColor: C.ink, padding: "36px 32px 28px 32px", textAlign: "center" }}>
              <Link href={SITE_URL} style={{ textDecoration: "none" }}>
                <Img
                  src={KANSOTEX_LOGO_WHITE}
                  width="190"
                  alt="Kansotex"
                  style={{ display: "block", margin: "0 auto", height: "auto" }}
                />
              </Link>
              <div
                style={{
                  width: "56px",
                  height: "1px",
                  backgroundColor: C.gold,
                  margin: "18px auto 12px auto",
                }}
              />
              <Text
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: "10px",
                  fontWeight: 600,
                  letterSpacing: "0.28em",
                  textTransform: "uppercase",
                  color: C.gold,
                  margin: 0,
                }}
              >
                {tagline}
              </Text>
            </Section>

            {/* Body */}
            <Section style={{ padding: "36px 32px 28px 32px" }}>{children}</Section>

            {/* Footer */}
            <Section style={{ padding: "0 32px 34px 32px", textAlign: "center" }}>
              <Hr style={{ borderColor: C.borderSoft, margin: "0 0 26px 0", width: "100%" }} />

              <Img
                src={KANSOTEX_ICON}
                width="34"
                height="34"
                alt="Kansotex"
                style={{ display: "block", margin: "0 auto 14px auto", opacity: 0.85 }}
              />
              <Text
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: "12px",
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: C.ink,
                  margin: "0 0 8px 0",
                }}
              >
                KANSOTEX — In &amp; Outdoor
              </Text>
              <Text
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: "12px",
                  lineHeight: 1.8,
                  color: C.muted,
                  margin: "0 0 12px 0",
                }}
              >
                983 Al Massar, Route de Safi, Marrakech 40100
                <br />
                <Link href={`mailto:${EMAIL}`} style={{ color: C.muted, textDecoration: "none" }}>
                  {EMAIL}
                </Link>
                {" · "}
                <Link href={PHONE_HREF} style={{ color: C.muted, textDecoration: "none" }}>
                  {PHONE}
                </Link>
                {" · "}
                <Link href={SITE_URL} style={{ color: C.goldDark, textDecoration: "none" }}>
                  kansotex.com
                </Link>
              </Text>

              <Text
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: "10px",
                  color: "#a39b8e",
                  margin: 0,
                  letterSpacing: "0.06em",
                }}
              >
                © {new Date().getFullYear()} Kanso Business SARL · Marrakech, Maroc
              </Text>
            </Section>
          </Container>
        </Section>
      </Body>
    </Html>
  );
};

export default BaseTemplate;
