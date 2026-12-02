"use server";

import React from "react";
import { db } from "@/prisma/db";
import crypto from "crypto";
import { loginAsPro, setOtpProof, consumeOtpProof } from "./session";
import { sendEmail } from "./mailer";
import { OtpEmail } from "@/emails/OtpEmail";

export async function requestOtp(email: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: "Adresse email invalide." };
    }

    // Throttle: max 3 active codes per email (each code lives 15 min)
    const existing = await db.orm.public.VerificationToken.where({ email: cleanEmail }).all();
    const nowIso = new Date().toISOString();
    const active = existing.filter((t) => t.expiresAt > nowIso);
    if (active.length >= 3) {
      return { success: false, error: "Trop de demandes. Réessayez dans quelques minutes." };
    }

    // 1. Generate a cryptographically secure 6-digit OTP code
    const code = crypto.randomInt(100000, 1000000).toString();
    
    // 2. Set expiration to 15 minutes from now
    const expiresAt = new Date(Date.now() + 15 * 60000).toISOString();
    
    // 3. Store the verification token in database
    await db.orm.public.VerificationToken.create({
      email: cleanEmail,
      code,
      expiresAt,
    });


    // 4. Format current date & time in Morocco / Casablanca time
    const now = new Date();
    const dateFormatted = new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Africa/Casablanca",
    }).format(now);

    // 5. Send real, professional email with OTP table & security details
    const emailRes = await sendEmail({
      to: cleanEmail,
      subject: `Votre code de sécurité Kansotex : ${code}`,
      react: React.createElement(OtpEmail, {
        email: cleanEmail,
        code,
        requestedAt: `${dateFormatted} (Marrakech)`,
        expiresInMinutes: 15,
      }),
    });

    if (!emailRes.success) console.error(`OTP email failed for ${cleanEmail}`);

    // Check if user already exists
    const existingUser = await db.orm.public.User.where({ email: cleanEmail }).first();

    return { 
      success: true, 
      userExists: !!existingUser,
      emailSent: emailRes.success,
    };
  } catch (error: any) {
    console.error("OTP Error:", error);
    return {
      success: false,
      error: error.message || "Unknown error",
    };
  }
}

const MAX_OTP_ATTEMPTS = 5;

function sameCode(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export async function verifyOtpAndLogin(email: string, code: string) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();
  const nowIso = new Date().toISOString();

  const tokens = await db.orm.public.VerificationToken.where({ email: cleanEmail }).all();
  const active = tokens.filter((t) => t.expiresAt > nowIso);

  if (active.length === 0) {
    return { success: false, error: "Ce code a expiré. Veuillez demander un nouveau code." };
  }

  const tokenRecord = active.find((t) => sameCode(t.code, cleanCode));

  if (!tokenRecord) {
    // Count the failed attempt on every active code; burn them after too many tries
    const tooMany = active.some((t) => (t.attempts ?? 0) + 1 >= MAX_OTP_ATTEMPTS);
    try {
      if (tooMany) {
        await db.orm.public.VerificationToken.where({ email: cleanEmail }).delete();
      } else {
        for (const t of active) {
          await db.orm.public.VerificationToken.where({ id: t.id }).update({ attempts: (t.attempts ?? 0) + 1 });
        }
      }
    } catch {
      // Non-blocking
    }
    return {
      success: false,
      error: tooMany
        ? "Trop de tentatives. Demandez un nouveau code."
        : "Code invalide. Veuillez vérifier votre email.",
    };
  }

  // Delete all codes for this email to prevent replay
  try {
    await db.orm.public.VerificationToken.where({ email: cleanEmail }).delete();
  } catch {
    // Non-blocking
  }

  const user = await db.orm.public.User.where({ email: cleanEmail }).first();

  if (user) {
    if (user.role === "ADMIN") {
      return { success: false, error: "Les comptes administrateur se connectent depuis /admin." };
    }
    await loginAsPro(user.role, user.tradeDiscount, {
      name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || undefined,
      companyName: user.companyName || undefined,
      email: user.email,
    });
    return { success: true, isNewUser: false };
  }

  // New user: remember that this email is verified, for the sign-up step
  await setOtpProof(cleanEmail);
  return { success: true, isNewUser: true };
}

const PRO_ROLES = ["ARCHITECT", "DECORATOR", "HOTEL"] as const;

export async function completeSignupAndLogin(
  email: string,
  data: {
    firstName: string;
    lastName: string;
    companyName: string;
    siret: string;
    role: "ARCHITECT" | "DECORATOR" | "HOTEL";
  }
) {
  const cleanEmail = email.trim().toLowerCase();

  // The email must have just passed OTP verification in this browser
  if (!(await consumeOtpProof(cleanEmail))) {
    return { success: false, error: "Session expirée. Veuillez recommencer la vérification par email." };
  }
  if (!PRO_ROLES.includes(data.role)) {
    return { success: false, error: "Profil invalide." };
  }
  if (!data.firstName?.trim() || !data.lastName?.trim()) {
    return { success: false, error: "Nom et prénom requis." };
  }
  const existing = await db.orm.public.User.where({ email: cleanEmail }).first();
  if (existing) {
    return { success: false, error: "Un compte existe déjà avec cet email." };
  }

  // Create user with standard 20% trade discount
  const user = await db.orm.public.User.create({
    email: cleanEmail,
    firstName: data.firstName.trim().slice(0, 80),
    lastName: data.lastName.trim().slice(0, 80),
    companyName: (data.companyName || "").trim().slice(0, 120),
    siret: (data.siret || "").trim().slice(0, 40),
    role: data.role,
    isVerifiedPro: true,
    tradeDiscount: 0.20,
  });

  await loginAsPro(user.role, user.tradeDiscount, {
    name: `${data.firstName.trim()} ${data.lastName.trim()}`,
    companyName: data.companyName.trim(),
    email: cleanEmail,
  });
  return { success: true };
}
