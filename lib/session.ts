// =============================================================================
// SESSION — signed cookie (HMAC-SHA256)
// -----------------------------------------------------------------------------
// Server-only module. It is deliberately NOT a "use server" file: functions
// exported from a "use server" module become server actions that any browser
// can call, which would let anyone mint an admin session. The only action a
// client may call is `logout`, exposed from `lib/sessionActions.ts`.
// =============================================================================

import { cookies } from "next/headers";
import crypto from "crypto";

export type SessionData = {
  isPro: boolean;
  role: "CUSTOMER" | "ARCHITECT" | "DECORATOR" | "HOTEL" | "ADMIN";
  tradeDiscount: number; // e.g., 0.20 for 20%
  name?: string;
  companyName?: string;
  email?: string;
  city?: string;
  phone?: string;
};

type SignedPayload = SessionData & { exp: number };

const SESSION_COOKIE_NAME = "kansotex_session";
const ADMIN_TTL_SECONDS = 60 * 60 * 12; // 12 h
const PRO_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

let warnedAboutSecret = false;

/**
 * Secret used to sign cookies. Set SESSION_SECRET (32+ random chars) in Vercel.
 * Fallback: a key derived from DATABASE_URL, which is already a server secret,
 * so sessions stay unforgeable even before SESSION_SECRET is configured.
 */
function getSecret(): string {
  const explicit = process.env.SESSION_SECRET;
  if (explicit && explicit.length >= 32) return explicit;
  const fallbackSource = process.env.DATABASE_URL;
  if (!fallbackSource) {
    throw new Error("SESSION_SECRET (or DATABASE_URL) must be set to sign sessions.");
  }
  if (!warnedAboutSecret) {
    warnedAboutSecret = true;
    console.warn("[session] SESSION_SECRET is not set: using a key derived from DATABASE_URL. Set SESSION_SECRET in production.");
  }
  return crypto.createHash("sha256").update(`kansotex-session:${fallbackSource}`).digest("hex");
}

function sign(value: string): string {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
}

export function encodeSigned(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSigned<T>(token: string | undefined | null): T | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  let expected: string;
  try {
    expected = sign(body);
  } catch {
    return null;
  }
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const payload = decodeSigned<SignedPayload>(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
  const session: SessionData = {
    isPro: payload.isPro,
    role: payload.role,
    tradeDiscount: payload.tradeDiscount,
    name: payload.name,
    companyName: payload.companyName,
    email: payload.email,
    city: payload.city,
    phone: payload.phone,
  };
  return session;
}

async function writeSession(session: SessionData, ttlSeconds: number) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, encodeSigned({ ...session, exp }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ttlSeconds,
  });
}

/** Only call after the identity was verified (OTP or password). */
export async function loginAsPro(
  role: SessionData["role"],
  discount: number,
  extra?: {
    name?: string;
    companyName?: string;
    email?: string;
    city?: string;
    phone?: string;
  }
) {
  if (role === "ADMIN") throw new Error("Use loginAsAdmin for admin sessions.");
  await writeSession(
    {
      isPro: true,
      role,
      tradeDiscount: discount,
      name: extra?.name,
      companyName: extra?.companyName,
      email: extra?.email,
      city: extra?.city,
      phone: extra?.phone,
    },
    PRO_TTL_SECONDS
  );
}

/** Only call after the admin password was verified. */
export async function loginAsAdmin(extra?: {
  name?: string;
  companyName?: string;
  email?: string;
  city?: string;
  phone?: string;
}) {
  await writeSession(
    {
      isPro: true,
      role: "ADMIN",
      // Admins see full public prices: no trade discount
      tradeDiscount: 0,
      name: extra?.name || "Direction Kansotex",
      companyName: extra?.companyName || "Kansotex Marrakech",
      email: extra?.email,
      city: extra?.city,
      phone: extra?.phone,
    },
    ADMIN_TTL_SECONDS
  );
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/** Short-lived proof that an email passed OTP verification (used for sign-up). */
const OTP_PROOF_COOKIE = "kansotex_otp_proof";

export async function setOtpProof(email: string) {
  const cookieStore = await cookies();
  cookieStore.set(OTP_PROOF_COOKIE, encodeSigned({ email, exp: Math.floor(Date.now() / 1000) + 30 * 60 }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 60,
  });
}

export async function consumeOtpProof(email: string): Promise<boolean> {
  const cookieStore = await cookies();
  const proof = decodeSigned<{ email: string; exp: number }>(cookieStore.get(OTP_PROOF_COOKIE)?.value);
  cookieStore.delete(OTP_PROOF_COOKIE);
  return !!proof && proof.email === email && proof.exp > Date.now() / 1000;
}
