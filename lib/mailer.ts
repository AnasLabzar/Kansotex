import nodemailer from "nodemailer";
import { render } from "@react-email/render";

// =============================================================================
// SMTP mailer (Gmail or cPanel). Values are read at send time and cleaned, so a
// value pasted in Vercel with quotes or stray spaces still works.
// =============================================================================

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^(['"])(.*)\1$/, "$2").trim();

export function smtpConfig() {
  const host = clean(process.env.SMTP_HOST) || "mail.kansotex.com";
  const port = parseInt(clean(process.env.SMTP_PORT) || "465", 10) || 465;
  const secureRaw = clean(process.env.SMTP_SECURE).toLowerCase();
  const secure = secureRaw ? secureRaw !== "false" : port === 465;
  const user = clean(process.env.SMTP_USER);
  const isGmail = /gmail\.com$|googlemail\.com$/i.test(host);
  // Gmail app passwords are shown as "abcd efgh ijkl mnop": spaces are not part of it.
  const pass = isGmail ? clean(process.env.SMTP_PASSWORD).replace(/\s+/g, "") : clean(process.env.SMTP_PASSWORD);
  let from = clean(process.env.SMTP_FROM) || `"Kansotex" <${user || "no-reply@kansotex.com"}>`;
  // Gmail only sends as the authenticated account: keep the display name, force the address.
  if (isGmail && user) {
    const name = (from.match(/^\s*"?([^"<]*?)"?\s*</)?.[1] || "Kansotex").trim();
    from = `"${name}" <${user}>`;
  }
  return { host, port, secure, user, pass, from, isGmail };
}

let cached: { key: string; transporter: ReturnType<typeof nodemailer.createTransport> } | null = null;

function getTransporter() {
  const c = smtpConfig();
  const key = `${c.host}|${c.port}|${c.secure}|${c.user}|${c.pass.length}`;
  if (cached?.key === key) return cached.transporter;
  const transporter = nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.secure,
    auth: c.user ? { user: c.user, pass: c.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    // cPanel hosts (mail.domaine.com) often have mismatched certificates
    tls: c.isGmail ? undefined : { rejectUnauthorized: false },
  });
  cached = { key, transporter };
  return transporter;
}

/** Human-readable SMTP error (no secrets). */
export function describeSmtpError(error: unknown): string {
  const e = error as { code?: string; responseCode?: number; response?: string; message?: string };
  const raw = `${e?.code || ""} ${e?.responseCode || ""} ${e?.response || e?.message || ""}`.trim();
  if (/535|EAUTH|Username and Password not accepted|BadCredentials/i.test(raw))
    return "Identifiants refusés par le serveur SMTP (SMTP_USER / SMTP_PASSWORD). Pour Gmail : utilisez un mot de passe d'application de 16 lettres.";
  if (/ENOTFOUND|EAI_AGAIN/i.test(raw)) return "Serveur SMTP introuvable : vérifiez SMTP_HOST.";
  if (/ETIMEDOUT|ECONNECTION|ESOCKET|timeout/i.test(raw)) return "Connexion SMTP impossible (port / SMTP_SECURE). Gmail : port 465 + SMTP_SECURE=true.";
  if (/534|WebLoginRequired|InvalidSecondFactor/i.test(raw)) return "Gmail bloque la connexion : activez la validation en 2 étapes et créez un mot de passe d'application.";
  return raw.slice(0, 240) || "Erreur SMTP inconnue.";
}

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  react: React.ReactElement; // The React-Email component
  from?: string;
  replyTo?: string;
}

/**
 * Renders a React Email template to HTML and sends it via Nodemailer
 */
export async function sendEmail({ to, subject, react, from, replyTo }: SendMailOptions) {
  try {
    const c = smtpConfig();
    if (!c.user || !c.pass) {
      console.error("[mailer] SMTP_USER / SMTP_PASSWORD manquants : email non envoyé :", subject);
      return { success: false, error: "SMTP non configuré (SMTP_USER / SMTP_PASSWORD manquants)." };
    }
    const html = await render(react);
    const info = await getTransporter().sendMail({
      from: c.isGmail ? c.from : from || c.from,
      to: Array.isArray(to) ? to.join(", ") : to,
      replyTo,
      subject,
      html,
    });
    console.log("[mailer] Email envoyé :", subject, "→", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    const reason = describeSmtpError(error);
    console.error("[mailer] Échec d'envoi :", subject, "—", reason);
    return { success: false, error: reason };
  }
}
