import "dotenv/config";
import "temporal-polyfill/full/global";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import postgres from "@prisma/orm-postgres/runtime";

const ITERATIONS = 210000;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, 64, "sha512").toString("hex");
  return `pbkdf2$${ITERATIONS}$${salt}$${hash}`;
}

function generateTempPassword() {
  const chunk = (len) =>
    Array.from(crypto.randomBytes(len))
      .map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"[b % 55])
      .join("");
  return `Ktx-${chunk(4)}-${chunk(4)}-${chunk(5)}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("Erreur: DATABASE_URL manquant dans .env");
    process.exit(1);
  }

  const contractJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "prisma", "schema.json"), "utf8")
  );
  const db = postgres({ contractJson, url: process.env.DATABASE_URL });

  const admins = await db.orm.public.User.where({ role: "ADMIN" }).all();
  if (!admins.length) {
    console.error("Aucun compte ADMIN trouvé dans la base de données.");
    process.exit(1);
  }

  const targetArg = process.argv[2]?.trim().toLowerCase();
  let target = targetArg
    ? admins.find((a) => a.email.toLowerCase() === targetArg)
    : admins[0];

  if (!target) {
    console.error(`\nAucun compte ADMIN trouvé pour "${targetArg}".`);
    console.error("Comptes ADMIN disponibles :");
    for (const a of admins) console.error(`  - ${a.email}`);
    process.exit(1);
  }

  const tempPassword = generateTempPassword();
  await db.orm.public.User.where({ id: target.id }).update({
    passwordHash: hashPassword(tempPassword),
  });

  console.log(`\n✔ Mot de passe réinitialisé pour ${target.email}\n`);
  console.log(`   Mot de passe temporaire : ${tempPassword}\n`);
  console.log("   Connectez-vous sur /admin puis changez-le immédiatement dans Compte.\n");
  process.exit(0);
}

main().catch((err) => {
  console.error("Erreur:", err);
  process.exit(1);
});
