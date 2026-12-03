import * as React from "react";
import { Text, Section, Row, Column, Button, Link, Hr } from "@react-email/components";

// =============================================================================
// KANSOTEX EMAIL DESIGN KIT
// Inline-styled primitives tested across Gmail, Apple Mail, and Outlook.
// =============================================================================

export const SITE_URL = "https://www.kansotex.com";
export const EMAIL = "contact@kansotex.com";
export const PHONE = "+212 5 24 20 09 96";
export const PHONE_HREF = "tel:+212524200996";
export const WHATSAPP_URL = "https://wa.me/212661090950";
export const WHATSAPP_DISPLAY = "+212 6 61 09 09 50";

export const C = {
  bg: "#f4f1ea",
  card: "#ffffff",
  surface: "#faf8f4",
  ink: "#161513",
  inkSoft: "#4a4640",
  muted: "#847c71",
  gold: "#c5a059",
  goldDark: "#9c7a38",
  border: "#e6dfd3",
  borderSoft: "#efe9df",
  okBg: "#edf5ef",
  okText: "#235334",
  okBorder: "#cbe2d1",
  warnBg: "#fcf5e6",
  warnText: "#7a5818",
  warnBorder: "#eedcb3",
};

export const FONT_SANS = "'Poppins', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const FONT_DISPLAY = "'Termina', 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const FONT_MONO = "'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', monospace";

export function firstName(fullName?: string | null): string {
  const s = (fullName || "").trim();
  if (!s) return "";
  return s.split(/\s+/)[0];
}

export function casablancaDate(d: Date = new Date()): string {
  try {
    return d.toLocaleString("fr-FR", {
      timeZone: "Africa/Casablanca",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " (Marrakech)";
  } catch {
    return d.toISOString();
  }
}

export function formatMoney(amount: number, currency = "EUR"): string {
  const val = Number.isFinite(amount) ? amount : 0;
  const formatted = val.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  if (currency === "MAD") return `${formatted} MAD`;
  if (currency === "USD") return `$${formatted}`;
  return `${formatted} €`;
}

export function Eyebrow({ children, center = false }: { children: React.ReactNode; center?: boolean }) {
  return (
    <Text
      style={{
        fontFamily: FONT_SANS,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        color: C.goldDark,
        margin: "0 0 8px 0",
        textAlign: center ? "center" : "left",
      }}
    >
      {children}
    </Text>
  );
}

export function Title({
  children,
  display = false,
  center = false,
}: {
  children: React.ReactNode;
  display?: boolean;
  center?: boolean;
}) {
  return (
    <Text
      style={{
        fontFamily: display ? FONT_DISPLAY : FONT_SANS,
        fontSize: display ? "20px" : "22px",
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacing: display ? "0.1em" : "0.02em",
        textTransform: display ? "uppercase" : "none",
        color: C.ink,
        margin: "0 0 18px 0",
        textAlign: center ? "center" : "left",
      }}
    >
      {children}
    </Text>
  );
}

export function Paragraph({
  children,
  center = false,
  muted = false,
  mb = 16,
}: {
  children: React.ReactNode;
  center?: boolean;
  muted?: boolean;
  mb?: number;
}) {
  return (
    <Text
      style={{
        fontFamily: FONT_SANS,
        fontSize: muted ? "13px" : "15px",
        lineHeight: 1.7,
        fontWeight: 400,
        color: muted ? C.muted : C.inkSoft,
        margin: `0 0 ${mb}px 0`,
        textAlign: center ? "center" : "left",
      }}
    >
      {children}
    </Text>
  );
}

export function RefBadge({
  label,
  value,
  hint,
  big = false,
}: {
  label: string;
  value: string;
  hint?: string;
  big?: boolean;
}) {
  return (
    <Section
      style={{
        backgroundColor: C.ink,
        borderRadius: "6px",
        padding: big ? "28px 24px" : "20px 24px",
        textAlign: "center",
        margin: "20px 0 26px 0",
        border: `1px solid #2b2926`,
      }}
    >
      <Text
        style={{
          fontFamily: FONT_SANS,
          fontSize: "10px",
          fontWeight: 600,
          letterSpacing: "0.26em",
          textTransform: "uppercase",
          color: C.gold,
          margin: "0 0 8px 0",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: big ? "36px" : "20px",
          fontWeight: 700,
          letterSpacing: big ? "0.26em" : "0.14em",
          color: "#faf8f5",
          margin: hint ? "0 0 8px 0" : "0",
          lineHeight: 1.2,
        }}
      >
        {value}
      </Text>
      {hint && (
        <Text
          style={{
            fontFamily: FONT_SANS,
            fontSize: "12px",
            color: "#b7afa3",
            margin: 0,
          }}
        >
          {hint}
        </Text>
      )}
    </Section>
  );
}

export type DataRow = {
  label: string;
  value: React.ReactNode;
  hide?: boolean;
};

export function DataTable({ title, rows }: { title?: string; rows: DataRow[] }) {
  const visible = rows.filter((r) => !r.hide && r.value !== undefined && r.value !== null && r.value !== "");
  if (!visible.length) return null;

  return (
    <Section
      style={{
        backgroundColor: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: "6px",
        padding: "18px 20px",
        margin: "0 0 22px 0",
      }}
    >
      {title && (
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
          {title}
        </Text>
      )}
      {visible.map((row, idx) => (
        <Row
          key={row.label + idx}
          style={{
            borderTop: idx === 0 ? "none" : `1px solid ${C.borderSoft}`,
            paddingTop: idx === 0 ? "0" : "9px",
            paddingBottom: idx === visible.length - 1 ? "0" : "9px",
          }}
        >
          <Column style={{ width: "38%", verticalAlign: "top", paddingRight: "12px" }}>
            <Text
              style={{
                fontFamily: FONT_SANS,
                fontSize: "12px",
                fontWeight: 500,
                color: C.muted,
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              {row.label}
            </Text>
          </Column>
          <Column style={{ width: "62%", verticalAlign: "top" }}>
            <Text
              style={{
                fontFamily: FONT_SANS,
                fontSize: "13px",
                fontWeight: 500,
                color: C.ink,
                margin: 0,
                lineHeight: 1.5,
                wordBreak: "break-word",
              }}
            >
              {row.value}
            </Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

export function Steps({ title, items }: { title?: string; items: { title: string; detail?: string }[] }) {
  return (
    <Section
      style={{
        backgroundColor: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: "6px",
        padding: "18px 20px",
        margin: "0 0 22px 0",
      }}
    >
      {title && (
        <Text
          style={{
            fontFamily: FONT_SANS,
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: C.ink,
            margin: "0 0 14px 0",
          }}
        >
          {title}
        </Text>
      )}
      {items.map((item, i) => (
        <Row key={item.title + i} style={{ marginBottom: i === items.length - 1 ? "0" : "12px" }}>
          <Column style={{ width: "28px", verticalAlign: "top" }}>
            <div
              style={{
                width: "20px",
                height: "20px",
                borderRadius: "999px",
                backgroundColor: C.ink,
                color: C.gold,
                fontFamily: FONT_SANS,
                fontSize: "11px",
                fontWeight: 700,
                lineHeight: "20px",
                textAlign: "center",
              }}
            >
              {i + 1}
            </div>
          </Column>
          <Column style={{ verticalAlign: "top" }}>
            <Text style={{ fontFamily: FONT_SANS, fontSize: "13px", fontWeight: 600, color: C.ink, margin: "0 0 2px 0", lineHeight: 1.4 }}>
              {item.title}
            </Text>
            {item.detail && (
              <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: 0, lineHeight: 1.5 }}>
                {item.detail}
              </Text>
            )}
          </Column>
        </Row>
      ))}
    </Section>
  );
}

export function Note({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "ok" | "warn";
}) {
  const palette =
    tone === "ok"
      ? { bg: C.okBg, text: C.okText, border: C.okBorder }
      : tone === "warn"
        ? { bg: C.warnBg, text: C.warnText, border: C.warnBorder }
        : { bg: C.surface, text: C.inkSoft, border: C.border };

  return (
    <Section
      style={{
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: "6px",
        padding: "14px 18px",
        margin: "0 0 22px 0",
      }}
    >
      <Text style={{ fontFamily: FONT_SANS, fontSize: "13px", lineHeight: 1.6, color: palette.text, margin: 0 }}>
        {children}
      </Text>
    </Section>
  );
}

export function CTA({
  href,
  children,
  secondary,
}: {
  href: string;
  children: React.ReactNode;
  secondary?: { href: string; label: string };
}) {
  return (
    <Section style={{ textAlign: "center", margin: "24px 0 24px 0" }}>
      <Button
        href={href}
        style={{
          backgroundColor: C.ink,
          color: "#faf8f5",
          fontFamily: FONT_SANS,
          fontSize: "12px",
          fontWeight: 600,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          textDecoration: "none",
          padding: "14px 28px",
          borderRadius: "999px",
          display: "inline-block",
        }}
      >
        {children}
      </Button>
      {secondary && (
        <Text style={{ fontFamily: FONT_SANS, fontSize: "12px", color: C.muted, margin: "12px 0 0 0" }}>
          <Link href={secondary.href} style={{ color: C.goldDark, textDecoration: "underline" }}>
            {secondary.label}
          </Link>
        </Text>
      )}
    </Section>
  );
}

export function HelpBlock({ en = false }: { en?: boolean }) {
  return (
    <Section style={{ marginTop: "8px" }}>
      <Hr style={{ borderColor: C.borderSoft, margin: "0 0 18px 0" }} />
      <Text
        style={{
          fontFamily: FONT_SANS,
          fontSize: "12px",
          lineHeight: 1.7,
          color: C.muted,
          textAlign: "center",
          margin: 0,
        }}
      >
        {en ? "Need an immediate answer? Reach our Marrakech atelier:" : "Besoin d'une réponse rapide ? Contactez notre atelier à Marrakech :"}
        <br />
        <Link href={WHATSAPP_URL} style={{ color: C.ink, fontWeight: 600, textDecoration: "none" }}>
          WhatsApp {WHATSAPP_DISPLAY}
        </Link>
        {" · "}
        <Link href={PHONE_HREF} style={{ color: C.ink, fontWeight: 600, textDecoration: "none" }}>
          {PHONE}
        </Link>
        {" · "}
        <Link href={`mailto:${EMAIL}`} style={{ color: C.goldDark, textDecoration: "none" }}>
          {EMAIL}
        </Link>
      </Text>
    </Section>
  );
}
