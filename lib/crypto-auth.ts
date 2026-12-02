import crypto from "crypto";

const ITERATIONS = 210000; // OWASP 2023 recommendation for PBKDF2-SHA512
const LEGACY_ITERATIONS = 1000;

/** Format: pbkdf2$<iterations>$<salt>$<hash>. Legacy hashes are `<salt>:<hash>` (1000 iterations). */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, 64, "sha512").toString("hex");
  return `pbkdf2$${ITERATIONS}$${salt}$${hash}`;
}

function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && crypto.timingSafeEqual(ba, bb);
}

export function verifyPassword(password: string, storedHash?: string | null): boolean {
  if (!storedHash || !password) return false;

  if (storedHash.startsWith("pbkdf2$")) {
    const [, iter, salt, key] = storedHash.split("$");
    const iterations = Number(iter);
    if (!salt || !key || !Number.isFinite(iterations) || iterations < 1000) return false;
    const hash = crypto.pbkdf2Sync(password, salt, iterations, 64, "sha512").toString("hex");
    return safeEqualHex(hash, key);
  }

  // Legacy format (no plaintext fallback anymore)
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, key] = parts;
  const hash = crypto.pbkdf2Sync(password, salt, LEGACY_ITERATIONS, 64, "sha512").toString("hex");
  return safeEqualHex(hash, key);
}

/** True when the stored hash should be upgraded to the current format. */
export function needsRehash(storedHash?: string | null): boolean {
  return !!storedHash && !storedHash.startsWith(`pbkdf2$${ITERATIONS}$`);
}

/** Minimum rules for a new admin password. Returns an error message or null. */
export function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Utilisez des minuscules, des majuscules et au moins un chiffre.";
  }
  if (/kansotex/i.test(password) && password.length < 16) return "Évitez le nom de la marque dans un mot de passe court.";
  return null;
}
