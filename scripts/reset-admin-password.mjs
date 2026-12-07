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
  // --- Mode --sql : n'a pas besoin de connexion à la base ----------------------
  // Génère la requête à coller dans Supabase → SQL Editor.
  if (process.argv.includes("--sql")) {
    const email = process.argv.slice(2).find((a) => !a.startsWith("--"))?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error("Usage : node scripts/reset-admin-password.mjs email@exemple.com --sql");
      process.exit(1);
    }
    const tempPassword = generateTempPassword();
    const hash = hashPassword(tempPassword);
    const sql = `INSERT INTO "User" ("id","email","passwordHash","firstName","lastName","role","createdAt","updatedAt")
VALUES ('${crypto.randomUUID()}','${email}','${hash}','Kansotex','Admin','ADMIN',now(),now())
ON CONFLICT ("email") DO UPDATE SET "role"='ADMIN', "passwordHash"=EXCLUDED."passwordHash", "updatedAt"=now();`;
    console.log("\n1) Ouvrez Supabase → votre projet → SQL Editor → New query");
    console.log("2) Collez cette requête puis cliquez Run :\n");
    console.log(sql);
    console.log(`\n3) Connectez-vous sur /admin avec ${email}`);
    console.log(`   Mot de passe temporaire : ${tempPassword}`);
    console.log("   puis changez-le immédiatement dans Compte.\n");
    process.exit(0);
  }

  if (!process.env.DATABASE_URL) {
    console.error("Erreur: DATABASE_URL manquant dans .env");
    process.exit(1);
  }

  const contractJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "prisma", "schema.json"), "utf8")
  );
  const db = postgres({ contractJson, url: process.env.DATABASE_URL });

  const args = process.argv.slice(2);
  const create = args.includes("--create");
  const targetArg = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();

  // --- Création / promotion d'un compte admin ---------------------------------
  if (create) {
    if (!targetArg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetArg)) {
      console.error('Usage : node scripts/reset-admin-password.mjs email@exemple.com --create');
      process.exit(1);
    }
    const tempPassword = generateTempPassword();
    const existing = await db.orm.public.User.where({ email: targetArg }).first();
    if (existing) {
      await db.orm.public.User.where({ id: existing.id }).update({ role: "ADMIN", passwordHash: hashPassword(tempPassword) });
      console.log(`\n✔ Compte existant ${targetArg} passé ADMIN (ancien rôle : ${existing.role})`);
    } else {
      await db.orm.public.User.create({
        id: crypto.randomUUID(),
        email: targetArg,
        firstName: "Kansotex",
        lastName: "Admin",
        role: "ADMIN",
        passwordHash: hashPassword(tempPassword),
      });
      console.log(`\n✔ Compte ADMIN créé : ${targetArg}`);
    }
    console.log(`\n   Mot de passe temporaire : ${tempPassword}\n`);
    console.log("   Connectez-vous sur /admin puis changez-le immédiatement dans Compte.\n");
    process.exit(0);
  }

  // --- Réinitialisation d'un admin existant ------------------------------------
  const admins = await db.orm.public.User.where({ role: "ADMIN" }).all();
  if (!admins.length) {
    console.error("Aucun compte ADMIN trouvé. Créez-en un : node scripts/reset-admin-password.mjs email@exemple.com --create");
    process.exit(1);
  }

  let target = targetArg
    ? admins.find((a) => a.email.toLowerCase() === targetArg)
    : admins[0];

  if (!target) {
    console.error(`\nAucun compte ADMIN trouvé pour "${targetArg}".`);
    console.error("Comptes ADMIN disponibles :");
    for (const a of admins) console.error(`  - ${a.email}`);
    console.error(`\nPour en faire un compte admin : node scripts/reset-admin-password.mjs ${targetArg} --create`);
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
