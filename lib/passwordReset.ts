import crypto from "crypto";
import { db } from "@/prisma/db";
import { encodeSigned, decodeSigned } from "@/lib/session";
import { geoFromHeaders, parseUserAgent, clientIp } from "@/lib/tracking";
import { SITE_URL, casablancaDate } from "@/emails/kit";

// =============================================================================
// Stateless, single-use password reset tokens.
// The token embeds a fingerprint of the current password hash: as soon as the
// password changes, every previously issued link stops working.
// =============================================================================

export const RESET_TTL_MINUTES = 30;

type ResetPayload = { p: "pwreset"; e: string; x: number; f: string };

const fingerprint = (hash: string | null | undefined) =>
  crypto.createHash("sha256").update(`ktx-reset:${hash || "none"}`).digest("base64url").slice(0, 22);

export function createResetToken(email: string, passwordHash: string | null | undefined): string {
  const payload: ResetPayload = {
    p: "pwreset",
    e: email,
    x: Date.now() + RESET_TTL_MINUTES * 60_000,
    f: fingerprint(passwordHash),
  };
  return encodeSigned(payload);
}

/** Returns the admin user if the token is valid, unexpired and unused. */
export async function verifyResetToken(token: string | null | undefined) {
  const data = decodeSigned<ResetPayload>(token);
  if (!data || data.p !== "pwreset" || typeof data.e !== "string" || typeof data.x !== "number") return null;
  if (data.x < Date.now()) return null;
  const user = await db.orm.public.User.where({ email: data.e }).first();
  if (!user || user.role !== "ADMIN") return null;
  const a = Buffer.from(fingerprint(user.passwordHash));
  const b = Buffer.from(String(data.f || ""));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return user;
}

export function requestContext(req: Request) {
  const geo = geoFromHeaders(req);
  const ua = parseUserAgent(req.headers.get("user-agent") || "");
  const location = [geo.city, geo.country].filter(Boolean).join(", ") || null;
  const device = [ua.browser, ua.os].filter((v) => v && v !== "Autre").join(" · ") || null;
  const rawIp = clientIp(req);
  return {
    at: casablancaDate(),
    ip: rawIp === "unknown" ? null : rawIp,
    location,
    device,
  };
}

export function resetBaseUrl(req: Request): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host || /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) return SITE_URL;
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return `${proto}://${host}`;
}
