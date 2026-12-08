// One-off: restore the "demande-lit" requests of 2 Dec 2026 that reached Gmail
// (FormSubmit) but not the database. Idempotent: skips references already stored.
// Times are the Gmail reception times, Morocco (UTC+1).
// Run: npx tsx --env-file=.env scripts/import-gmail-leads.ts [--apply]
import { db } from "../prisma/db";

const common = {
  type: "DEMANDE_LIT" as const,
  status: "NEW" as const,
  source: "facebook",
  medium: null,
  campaign: "dimension-lit-dec26",
  adContent: "120250309920150576",
  landingPage: "https://www.kansotex.com/fr/demande-lit",
  visitorId: null,
  notes: "Importée depuis Gmail (FormSubmit) — absente de la base à l'origine.",
};

const leads = [
  {
    at: "2026-12-02T08:40:00Z", reference: "KTX-LIT-51899", name: "Simo Laraqui", phone: "+212660775660", city: "Casablanca", email: "laraqui.sm@gmail.com",
    sizes: ["180 × 200 cm"], height: "27 cm", products: ["Drap housse", "Parure complète", "Housse de couette", "Taies d'oreiller", "Protège-matelas"], beds: 3, usage: "Riad / Hôtel",
    message: "Bonjour,\nJ'espère que vous allez bien.\nJe suis à la recherche d'un partenaire. Il me faudrait 3 jeux par appartement soit 9 au total.\nPourriez vous me faire svp un petit devis.\nTout en blanc. Meilleure qualité prix.\nAussi, auriez vous des jeux de serviettes.\nMerci bcp",
  },
  {
    at: "2026-12-02T08:52:00Z", reference: "KTX-LIT-26743", name: "Laurence Zagouri Dar Almajula", phone: "+212667776263", city: "Essaouira", email: "dar.almajula@gmail.com",
    sizes: ["160 × 200 cm"], height: "40 cm", products: ["Drap housse", "Housse de couette", "Taies d'oreiller"], beds: 4, usage: "Riad / Hôtel",
    message: "Couleur blanc en percale de coton où polycoton\nHousse de couette 240x260",
  },
  {
    at: "2026-12-02T09:17:00Z", reference: "KTX-LIT-52407", name: "Mzali houda", phone: "0661317555", city: "Essaouira", email: "houda.mzali@gmail.com",
    sizes: ["180 × 200 cm"], height: "40 cm", products: ["Drap housse", "Parure complète", "Housse de couette", "Taies d'oreiller", "Protège-matelas"], beds: 7, usage: "Riad / Hôtel",
    message: "Bonne qualité c pour une maison d hôtes j aurais besoin pour les 7 chambres 2 d entres seront en 2 lits séparé qu on pourra rassemblé",
  },
  {
    at: "2026-12-02T13:50:00Z", reference: "KTX-LIT-51427", name: "Imane Hatim", phone: "0661259094", city: "Casablanca", email: "i.hatim@hotmail.fr",
    sizes: ["180 × 200 cm"], height: "30 cm", products: ["Parure complète", "Housse de couette", "Protège-matelas"], beds: 1, usage: "Villa",
    message: "Beige blanc",
  },
  {
    at: "2026-12-02T14:51:00Z", reference: "KTX-LIT-90793", name: "Pierre", phone: "0661241793", city: "Ouarzazate", email: null,
    sizes: ["140 × 200 cm"], height: "30 cm", products: ["Parure complète", "Taies d'oreiller"], beds: 1, usage: "Maison",
    message: "Clair",
  },
  {
    at: "2026-12-02T16:30:00Z", reference: "KTX-LIT-61252", name: "Catherine Devilleneuve", phone: "0764516839", city: "Marrakech", email: null,
    sizes: ["180 × 200 cm"], height: null, products: ["Drap housse", "Housse de couette"], beds: 1, usage: "Airbnb",
    message: "Colle la foto",
  },
];

async function main() {
  const apply = process.argv.includes("--apply");
  for (const l of leads) {
    const exists = await db.orm.public.Lead.where({ reference: l.reference }).first();
    if (exists) {
      console.log("skip (exists)", l.reference);
      continue;
    }
    if (!apply) {
      console.log("would insert", l.reference, l.name, l.at);
      continue;
    }
    await db.orm.public.Lead.create({
      ...common,
      reference: l.reference,
      name: l.name,
      phone: l.phone,
      email: l.email,
      city: l.city,
      summary: [l.sizes.join(", "), l.products.join(", ")].join(" · "),
      details: JSON.stringify({ sizes: l.sizes, mattressHeight: l.height, products: l.products, beds: l.beds, usage: l.usage, language: "fr" }),
      message: l.message,
    });
    // Back-date to the real reception time
    await db.orm.public.Lead.where({ reference: l.reference }).update({ createdAt: l.at, updatedAt: l.at });
    const row = await db.orm.public.Lead.where({ reference: l.reference }).first();
    console.log("inserted", l.reference, l.name, "createdAt=", String(row?.createdAt));
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
