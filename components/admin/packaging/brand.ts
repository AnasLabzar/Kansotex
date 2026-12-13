// =============================================================================
// KANSOTEX — Packaging Studio library: brand assets, palettes, motifs,
// messages, box structures, starter models and production tariffs.
// =============================================================================

/** Kansotex "K" icon (from /public/icon.svg), viewBox 0 0 328 326. */
export const ICON_PATH = "M69.0 31.5 L67.0 32.5 L63.5 37.0 L63.5 43.0 L64.5 45.0 L111.0 89.5 L115.0 92.5 L118.0 92.5 L119.0 93.5 L122.0 93.5 L127.0 91.5 L130.5 86.0 L131.5 81.0 L128.5 75.0 L109.5 57.0 L109.5 55.0 L111.0 53.5 L217.0 53.5 L218.5 56.0 L32.5 231.0 L30.5 235.0 L30.5 241.0 L31.5 243.0 L37.0 247.5 L44.0 247.5 L48.0 245.5 L56.0 238.5 L100.0 196.5 L169.0 133.5 L190.0 112.5 L219.0 86.5 L219.5 85.0 L241.0 64.5 L256.0 51.5 L260.5 45.0 L260.5 39.0 L258.5 35.0 L253.0 31.5 Z M38.0 78.5 L32.5 83.0 L30.5 87.0 L31.5 93.0 L71.0 131.5 L77.0 134.5 L80.0 134.5 L85.0 132.5 L89.5 127.0 L88.5 118.0 L51.0 81.5 L47.0 78.5 Z M280.0 79.5 L268.0 89.5 L196.5 157.0 L195.5 165.0 L214.0 184.5 L248.0 215.5 L278.0 245.5 L282.0 247.5 L287.0 247.5 L290.0 246.5 L295.5 240.0 L295.5 233.0 L293.5 230.0 L225.5 164.0 L225.5 160.0 L227.5 157.0 L293.5 96.0 L295.5 92.0 L294.5 85.0 L288.0 79.5 Z M164.0 193.5 L157.5 199.0 L155.5 204.0 L155.5 206.0 L158.5 211.0 L199.0 248.5 L219.5 269.0 L217.0 271.5 L108.0 271.5 L106.5 269.0 L118.0 258.5 L127.5 248.0 L126.5 238.0 L123.0 234.5 L115.0 233.5 L114.0 234.5 L111.0 234.5 L104.0 240.5 L64.5 278.0 L63.5 281.0 L63.5 287.0 L64.5 289.0 L67.0 291.5 L72.0 293.5 L253.0 293.5 L257.0 291.5 L260.5 286.0 L260.5 280.0 L256.5 274.0 L175.0 195.5 L171.0 193.5 Z";
export const ICON_BOX = { x: 30, y: 31, w: 266, h: 263 };

export type Kind = "box" | "sticker" | "label" | "ticket" | "card";
export type Pattern = "none" | "zellige" | "arches" | "stripes" | "monogram" | "weave" | "dots";
export type Foil = "none" | "gold" | "silver" | "copper" | "blind";
export type Structure = "rsc" | "mailer" | "coffret" | "tuck";
export type Board = "B-kraft" | "E-kraft" | "E-blanc" | "BE-double" | "rigide";
export type Category = "premium" | "ecommerce" | "hospitality" | "gift" | "samples" | "accessories";
export type Status = "DRAFT" | "REVIEW" | "APPROVED" | "REJECTED" | "ARCHIVED";

export const CATEGORIES: { id: Category; label: string; hint: string }[] = [
  { id: "premium", label: "Coffrets premium", hint: "Parures, linge de lit haut de gamme, cadeaux clients" },
  { id: "ecommerce", label: "E-commerce & expédition", hint: "Boîtes postales robustes pour les commandes du site" },
  { id: "hospitality", label: "Hôtellerie & B2B", hint: "Riads, hôtels, architectes : sobriété et marquage projet" },
  { id: "gift", label: "Cadeaux & saisons", hint: "Fêtes, Ramadan, fin d'année, éditions limitées" },
  { id: "samples", label: "Échantillons & nuanciers", hint: "Petits formats pour tissus, coloris et matières" },
  { id: "accessories", label: "Stickers, étiquettes & cartes", hint: "Sceaux, étiquettes d'expédition, tickets, cartes merci" },
];

export const STATUS_META: Record<Status, { label: string; bg: string; text: string; dot: string }> = {
  DRAFT: { label: "Brouillon", bg: "#f3f0ea", text: "#5d574e", dot: "#a39d93" },
  REVIEW: { label: "En validation", bg: "#fbf3e2", text: "#7a5a1c", dot: "#c5a059" },
  APPROVED: { label: "Approuvé", bg: "#edf5ef", text: "#235334", dot: "#2f7a45" },
  REJECTED: { label: "À revoir", bg: "#fbeeeb", text: "#8a3b1c", dot: "#b4532a" },
  ARCHIVED: { label: "Archivé", bg: "#efefef", text: "#6b6b6b", dot: "#9b9b9b" },
};

export const KIND_META: Record<Kind, { label: string; short: string }> = {
  box: { label: "Carton / coffret 3D", short: "Carton" },
  sticker: { label: "Sticker / sceau", short: "Sticker" },
  label: { label: "Étiquette d'expédition", short: "Étiquette" },
  ticket: { label: "Ticket de livraison (TVA)", short: "Ticket" },
  card: { label: "Carte de remerciement", short: "Carte" },
};

export type Palette = { id: string; name: string; outside: string; ink: string; accent: string; inside: string; insideInk: string; kraft?: boolean };
export const PALETTES: Palette[] = [
  { id: "nuit", name: "Nuit dorée", outside: "#161513", ink: "#f8f6f0", accent: "#c5a059", inside: "#c5a059", insideInk: "#161513" },
  { id: "creme", name: "Riad crème", outside: "#f3ede2", ink: "#161513", accent: "#b08a4a", inside: "#161513", insideInk: "#f3ede2" },
  { id: "kraft", name: "Atelier kraft", outside: "#c49a6c", ink: "#1f1a14", accent: "#f8f6f0", inside: "#e9dcc6", insideInk: "#1f1a14", kraft: true },
  { id: "terre", name: "Terre de Marrakech", outside: "#a4583a", ink: "#f8efe4", accent: "#e8c48e", inside: "#f3e4d3", insideInk: "#5a2c1a" },
  { id: "olive", name: "Jardin Majorelle", outside: "#21418f", ink: "#f6f1e6", accent: "#e8b84a", inside: "#f6f1e6", insideInk: "#21418f" },
  { id: "sauge", name: "Sauge & lin", outside: "#8c9a82", ink: "#f7f4ec", accent: "#efe6d2", inside: "#f7f4ec", insideInk: "#3f4a39" },
  { id: "blanc", name: "Blanc hôtel", outside: "#ffffff", ink: "#161513", accent: "#8c8378", inside: "#f4f1ea", insideInk: "#161513" },
  { id: "rose", name: "Rose argile", outside: "#e4c3b5", ink: "#3b2620", accent: "#8a4b3a", inside: "#3b2620", insideInk: "#e4c3b5" },
];

export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: "none", label: "Uni" },
  { id: "zellige", label: "Zellige" },
  { id: "arches", label: "Arches de riad" },
  { id: "stripes", label: "Rayures berbères" },
  { id: "monogram", label: "Monogramme K" },
  { id: "weave", label: "Trame tissée" },
  { id: "dots", label: "Points de couture" },
];

export const FOILS: { id: Foil; label: string; stops: string[] }[] = [
  { id: "none", label: "Encre (sans dorure)", stops: [] },
  { id: "gold", label: "Dorure or", stops: ["#9c7330", "#e9cf8b", "#b8893b", "#f6e3a8", "#a37a33"] },
  { id: "silver", label: "Dorure argent", stops: ["#8d9196", "#eef0f2", "#a7abb0", "#ffffff", "#8a8e93"] },
  { id: "copper", label: "Dorure cuivre", stops: ["#8a4a2b", "#e7a77f", "#a85d38", "#f3c3a1", "#8e4c2c"] },
  { id: "blind", label: "Gaufrage à sec", stops: [] },
];

export const STRUCTURES: { id: Structure; label: string; hint: string }[] = [
  { id: "rsc", label: "Caisse américaine (FEFCO 0201)", hint: "Le carton actuel de l'atelier : 4 rabats haut et bas, fermeture adhésive, croisillons possibles" },
  { id: "mailer", label: "Boîte postale (FEFCO 0427)", hint: "Monobloc, couvercle à rabat, idéale e-commerce" },
  { id: "tuck", label: "Étui à rabats (FEFCO 0215)", hint: "Fermeture par languettes haut et bas, collage latéral" },
  { id: "coffret", label: "Coffret couvercle + fond", hint: "Deux pièces emboîtées, rendu luxe (carton rigide)" },
];

export const BOARDS: { id: Board; label: string; thickness: number }[] = [
  { id: "B-kraft", label: "Simple cannelure B · kraft (standard actuel)", thickness: 3 },
  { id: "E-kraft", label: "Cannelure E · kraft brun", thickness: 1.5 },
  { id: "E-blanc", label: "Cannelure E · blanc couché", thickness: 1.5 },
  { id: "BE-double", label: "Double cannelure BE (lourd)", thickness: 4.5 },
  { id: "rigide", label: "Carton rigide 2 mm habillé", thickness: 2 },
];

export const BOX_PRESETS: { label: string; L: number; W: number; H: number }[] = [
  { label: "Caisse peignoirs (hôtel)", L: 600, W: 400, H: 300 },
  { label: "Caisse serviettes", L: 500, W: 350, H: 300 },
  { label: "Caisse draps (×10)", L: 400, W: 300, H: 250 },
  { label: "Drap housse", L: 320, W: 240, H: 80 },
  { label: "Parure de lit", L: 400, W: 300, H: 120 },
  { label: "Linge de bain", L: 360, W: 260, H: 140 },
  { label: "Plaid / jeté", L: 450, W: 350, H: 150 },
  { label: "Coussin", L: 500, W: 500, H: 200 },
  { label: "Rideau (pli)", L: 600, W: 400, H: 100 },
  { label: "Nuancier tissus", L: 220, W: 160, H: 50 },
  { label: "Taies d'oreiller", L: 300, W: 220, H: 60 },
];

/** Curated phrases (FR / EN / AR) written for textile & home linen. */
export const MESSAGES: { group: string; items: string[] }[] = [
  {
    group: "Couvercle & signature",
    items: [
      "MAISON KANSOTEX",
      "TISSE A MARRAKECH",
      "FAIT POUR DURER",
      "LINGE DE MAISON",
      "ART DE VIVRE",
      "MADE IN MOROCCO",
      "DEPUIS 2012",
    ],
  },
  {
    group: "Ouverture (intérieur du couvercle)",
    items: [
      "Ouvrez avec douceur, il a été plié à la main.",
      "Bienvenue chez vous. Ce linge a été choisi pour vos nuits.",
      "Prenez une seconde : sentez la matière avant de la déplier.",
      "Votre sommeil mérite ce qu'il y a de plus doux.",
      "Pensé à Marrakech, confectionné pour votre maison.",
      "Unfold slowly. Every thread was chosen for you.",
      "مرحبا بك في بيتك… صُنع بحب في مراكش",
    ],
  },
  {
    group: "Face avant",
    items: [
      "Le linge qui raconte votre maison",
      "Coton, lin, savoir-faire",
      "Des nuits plus douces commencent ici",
      "Confection sur mesure · Atelier de Marrakech",
      "Matières nobles, finitions main",
    ],
  },
  {
    group: "Entretien & matière",
    items: [
      "Lavage 30 °C · Repassage doux · Pas de sèche-linge",
      "Plus il est lavé, plus il devient doux.",
      "Lavez à l'envers pour préserver les couleurs.",
      "Le lin se froisse : c'est sa signature naturelle.",
    ],
  },
  {
    group: "Merci & fidélité",
    items: [
      "Merci d'avoir choisi Kansotex.",
      "Partagez votre intérieur avec #kansotex",
      "Un souci, une question ? Écrivez-nous sur WhatsApp.",
      "Votre avis compte : scannez le code pour nous le dire.",
      "شكراً لثقتكم",
    ],
  },
  {
    group: "Logistique",
    items: ["FRAGILE · MANIPULER AVEC SOIN", "Ne pas utiliser de cutter", "Haut ↑", "Carton recyclable · Encres végétales", "Colis contrôlé par l'atelier"],
  },
];

// -----------------------------------------------------------------------------
// Design model
// -----------------------------------------------------------------------------

export type BoxTexts = { lid: string; lidSub: string; front: string; back: string; side: string; inside: string; bottom: string };

export type Design = {
  kind: Kind;
  palette: string;
  colors: { outside: string; ink: string; accent: string; inside: string; insideInk: string };
  kraft: boolean;
  pattern: Pattern;
  patternOn: { lid: boolean; walls: boolean; inside: boolean };
  patternOpacity: number;
  foil: Foil;
  logo: "wordmark" | "icon" | "both";
  logoScale: number;
  finish: "mat" | "soft" | "gloss";
  box: {
    structure: Structure;
    L: number;
    W: number;
    H: number;
    board: Board;
    printInside: boolean;
    /** Cardboard dividers (croisillons): number of compartments per side. 1 = none. */
    cols: number;
    rows: number;
    contents: "none" | "tissue" | "polybag";
    tape: "none" | "kraft" | "clear" | "branded";
  };
  texts: BoxTexts;
  icons: { recycle: boolean; fragile: boolean; madeIn: boolean; care: boolean; qr: boolean };
  qrUrl: string;
  sticker: { shape: "round" | "oval" | "arch" | "rect"; size: number; ring: string; center: string; sub: string };
  label: {
    mode: "shipping" | "contents";
    project: string;
    contents: string;
    size: string;
    qty: string;
    room: string;
    orderRef: string;
    toName: string;
    toPhone: string;
    toAddress: string;
    toCity: string;
    weight: string;
    parcels: string;
    cod: number;
    carrier: string;
    service: string;
    note: string;
  };
  ticket: { ref: string; customer: string; lines: { name: string; qty: number; price: number }[]; payment: string; message: string };
  card: { title: string; message: string; signature: string; promo: string };
  estimate: Estimate;
};

export type Estimate = {
  qty: number;
  printing: "none" | "1c" | "2c" | "cmyk";
  lamination: "none" | "mat" | "soft";
  varnish: boolean;
  tissue: boolean;
  sticker: boolean;
  card: boolean;
  insert: boolean;
  margin: number;
  polybag: boolean;
};

export function emptyDesign(kind: Kind = "box"): Design {
  const p = PALETTES[0];
  return {
    kind,
    palette: p.id,
    colors: { outside: p.outside, ink: p.ink, accent: p.accent, inside: p.inside, insideInk: p.insideInk },
    kraft: false,
    pattern: "zellige",
    patternOn: { lid: false, walls: true, inside: true },
    patternOpacity: 0.16,
    foil: "gold",
    logo: "both",
    logoScale: 1,
    finish: "soft",
    box: { structure: "mailer", L: 320, W: 240, H: 80, board: "E-blanc", printInside: true, cols: 1, rows: 1, contents: "tissue", tape: "none" },
    texts: {
      lid: "MAISON KANSOTEX",
      lidSub: "Linge de maison · Marrakech",
      front: "Le linge qui raconte votre maison",
      back: "Confection sur mesure dans notre atelier de Marrakech. Matières sélectionnées, finitions main, contrôle pièce par pièce.",
      side: "TISSE A MARRAKECH",
      inside: "Ouvrez avec douceur, il a été plié à la main.",
      bottom: "Carton recyclable · Encres végétales",
    },
    icons: { recycle: true, fragile: false, madeIn: true, care: true, qr: true },
    qrUrl: "https://www.kansotex.com",
    sticker: { shape: "round", size: 50, ring: "MAISON KANSOTEX · MARRAKECH · DEPUIS 2012 · ", center: "K", sub: "MERCI" },
    label: { mode: "shipping", project: "", contents: "Peignoirs nid d'abeille", size: "L", qty: "12", room: "", orderRef: "KTX-2026-000000", toName: "", toPhone: "", toAddress: "", toCity: "", weight: "1,2", parcels: "1/1", cod: 0, carrier: "Amana", service: "Express 24 h", note: "" },
    ticket: { ref: "KTX-2026-000000", customer: "", lines: [{ name: "Drap housse percale 160×200", qty: 1, price: 450 }], payment: "Paiement à la livraison", message: "Merci pour votre confiance." },
    card: { title: "MERCI", message: "Ce linge a été choisi, coupé et plié pour vous dans notre atelier de Marrakech. Nous espérons qu'il rendra vos nuits plus douces.", signature: "L'équipe Kansotex", promo: "MERCI10" },
    estimate: { qty: 500, printing: "cmyk", lamination: "mat", varnish: false, tissue: true, sticker: true, card: true, insert: false, margin: 0, polybag: false },
  };
}

export function applyPalette(d: Design, id: string): Design {
  const p = PALETTES.find((x) => x.id === id) || PALETTES[0];
  return { ...d, palette: p.id, kraft: !!p.kraft, colors: { outside: p.outside, ink: p.ink, accent: p.accent, inside: p.inside, insideInk: p.insideInk } };
}

/** Starter models shown in the gallery (not stored until saved). */
export const STARTERS: { name: string; category: Category; build: () => Design }[] = [
  {
    name: "Carton actuel · caisse kraft",
    category: "hospitality",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "kraft");
      return {
        ...d,
        pattern: "none",
        foil: "none",
        logo: "icon",
        box: { ...d.box, structure: "rsc", L: 400, W: 300, H: 250, board: "B-kraft", printInside: false, cols: 2, rows: 2, contents: "polybag", tape: "kraft" },
        texts: { ...d.texts, front: "", back: "", side: "", lid: "", lidSub: "" },
        icons: { recycle: false, fragile: false, madeIn: false, care: false, qr: false },
        estimate: { ...d.estimate, qty: 500, printing: "none", lamination: "none", tissue: false, sticker: false, card: false, insert: false, polybag: true },
      };
    },
  },
  {
    name: "Caisse kraft logotée · 1 couleur",
    category: "hospitality",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "kraft");
      return {
        ...d,
        pattern: "none",
        foil: "none",
        logo: "both",
        box: { ...d.box, structure: "rsc", L: 600, W: 400, H: 300, board: "B-kraft", printInside: false, cols: 1, rows: 1, contents: "polybag", tape: "branded" },
        texts: { ...d.texts, front: "Linge de maison · Confection Marrakech", side: "TISSE A MARRAKECH", back: "Colis préparé et contrôlé par l'atelier Kansotex. Manipuler avec soin, ne pas utiliser de cutter." },
        icons: { recycle: true, fragile: true, madeIn: true, care: false, qr: true },
        estimate: { ...d.estimate, qty: 1000, printing: "1c", lamination: "none", tissue: false, sticker: false, card: true, insert: false, polybag: true },
      };
    },
  },
  {
    name: "Caisse hôtel compartimentée",
    category: "hospitality",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "kraft");
      return {
        ...d,
        pattern: "none",
        foil: "none",
        logo: "wordmark",
        box: { ...d.box, structure: "rsc", L: 500, W: 350, H: 300, board: "B-kraft", printInside: false, cols: 3, rows: 2, contents: "polybag", tape: "branded" },
        texts: { ...d.texts, front: "Kansotex Hospitality · Linge hôtelier", side: "KANSOTEX HOSPITALITY" },
        icons: { recycle: true, fragile: false, madeIn: true, care: false, qr: true },
        estimate: { ...d.estimate, qty: 500, printing: "2c", lamination: "none", tissue: false, sticker: false, card: false, insert: false, polybag: true },
      };
    },
  },
  {
    name: "Nuit dorée · Parure",
    category: "premium",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "nuit");
      return { ...d, pattern: "zellige", foil: "gold", box: { ...d.box, structure: "coffret", L: 400, W: 300, H: 120, board: "rigide" }, estimate: { ...d.estimate, qty: 250, lamination: "soft" } };
    },
  },
  {
    name: "Riad crème · Drap housse",
    category: "ecommerce",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "creme");
      return { ...d, pattern: "arches", foil: "none", box: { ...d.box, structure: "mailer", L: 320, W: 240, H: 80, board: "E-blanc" }, texts: { ...d.texts, front: "Des nuits plus douces commencent ici" } };
    },
  },
  {
    name: "Atelier kraft · Expédition",
    category: "ecommerce",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "kraft");
      return {
        ...d,
        pattern: "stripes",
        patternOn: { lid: false, walls: true, inside: false },
        foil: "none",
        logo: "icon",
        box: { ...d.box, structure: "mailer", board: "E-kraft", printInside: false },
        icons: { ...d.icons, fragile: true },
        estimate: { ...d.estimate, qty: 1000, printing: "1c", lamination: "none", tissue: true, card: false },
      };
    },
  },
  {
    name: "Blanc hôtel · Linge de bain",
    category: "hospitality",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "blanc");
      return {
        ...d,
        pattern: "weave",
        patternOn: { lid: false, walls: false, inside: true },
        foil: "blind",
        logo: "wordmark",
        box: { ...d.box, structure: "tuck", L: 360, W: 260, H: 140, board: "E-blanc" },
        texts: { ...d.texts, lid: "KANSOTEX HOSPITALITY", lidSub: "Collection hôtel", front: "Matières nobles, finitions main" },
        estimate: { ...d.estimate, qty: 2500, printing: "2c", tissue: false, card: false, sticker: false },
      };
    },
  },
  {
    name: "Majorelle · Édition fêtes",
    category: "gift",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "olive");
      return { ...d, pattern: "monogram", patternOn: { lid: true, walls: true, inside: true }, patternOpacity: 0.12, foil: "gold", texts: { ...d.texts, lid: "EDITION FETES", lidSub: "Maison Kansotex" } };
    },
  },
  {
    name: "Terre · Plaid",
    category: "gift",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "terre");
      return { ...d, pattern: "dots", foil: "copper", box: { ...d.box, structure: "coffret", L: 450, W: 350, H: 150, board: "rigide" } };
    },
  },
  {
    name: "Nuancier · Échantillons",
    category: "samples",
    build: () => {
      const d = applyPalette(emptyDesign("box"), "sauge");
      return {
        ...d,
        pattern: "weave",
        foil: "none",
        logo: "icon",
        box: { ...d.box, structure: "tuck", L: 220, W: 160, H: 50, board: "E-blanc" },
        texts: { ...d.texts, lid: "NUANCIER", lidSub: "Matières & coloris", front: "Coton, lin, savoir-faire" },
        estimate: { ...d.estimate, qty: 250, tissue: false, card: true },
      };
    },
  },
  { name: "Sceau doré · Merci", category: "accessories", build: () => ({ ...applyPalette(emptyDesign("sticker"), "nuit"), kind: "sticker" as Kind }) },
  { name: "Étiquette d'expédition", category: "accessories", build: () => ({ ...applyPalette(emptyDesign("label"), "blanc"), kind: "label" as Kind }) },
  {
    name: "Étiquette de contenu (fin du marqueur)",
    category: "accessories",
    build: () => {
      const d = applyPalette(emptyDesign("label"), "blanc");
      return { ...d, kind: "label" as Kind, label: { ...d.label, mode: "contents" as const, project: "Riad Dar Atlas", contents: "Peignoirs nid d'abeille brodés", size: "L", qty: "12", room: "Lingerie · Étage 1", parcels: "3/8" } };
    },
  },
  { name: "Ticket de livraison TVA", category: "accessories", build: () => ({ ...applyPalette(emptyDesign("ticket"), "blanc"), kind: "ticket" as Kind }) },
  { name: "Carte merci · Riad", category: "accessories", build: () => ({ ...applyPalette(emptyDesign("card"), "creme"), kind: "card" as Kind, pattern: "arches" as Pattern }) },
];

// -----------------------------------------------------------------------------
// Production estimate (indicative tariffs in MAD, editable by the admin)
// -----------------------------------------------------------------------------

export type Tariffs = {
  board: Record<Board, number>; // MAD per m² of sheet
  printPerM2: Record<"1c" | "2c" | "cmyk", number>;
  printSetupPerColor: number;
  lamination: Record<"mat" | "soft", number>; // per m²
  varnishSetup: number;
  varnishPerM2: number;
  foilPlate: number;
  foilPerUnit: number;
  dieTool: number; // forme de découpe, base
  dieToolPerMeter: number; // per meter of cut line
  converting: number; // façonnage / pliage-collage per unit
  rigidWrap: number; // habillage coffret rigide per unit
  tissue: number;
  sticker: number;
  card: number;
  insert: number;
  polybag: number; // sachets per box (lot)
  tapeKraft: number; // per box
  tapeBranded: number; // per box (≈1.2 m printed tape)
  tapeBrandedSetup: number; // printing plate for custom tape
  dividerSlotting: number; // per divider set (cutting & slotting)
  waste: number; // %
  leadDays: string;
};

export const DEFAULT_TARIFFS: Tariffs = {
  board: { "B-kraft": 5.2, "E-kraft": 6.5, "E-blanc": 8.5, "BE-double": 12, rigide: 24 },
  printPerM2: { "1c": 2.4, "2c": 3.8, cmyk: 6.5 },
  printSetupPerColor: 350,
  lamination: { mat: 3, soft: 5.5 },
  varnishSetup: 450,
  varnishPerM2: 1.8,
  foilPlate: 480,
  foilPerUnit: 0.35,
  dieTool: 900,
  dieToolPerMeter: 140,
  converting: 0.6,
  rigidWrap: 9,
  tissue: 1.2,
  sticker: 0.45,
  card: 0.9,
  insert: 2.5,
  polybag: 1.5,
  tapeKraft: 0.35,
  tapeBranded: 0.9,
  tapeBrandedSetup: 650,
  dividerSlotting: 0.45,
  waste: 8,
  leadDays: "12 à 18 jours ouvrés",
};

export const TIERS = [100, 250, 500, 1000, 2500, 5000];

/** Fills fields added after a design was saved (forward compatible). */
export function normalizeDesign(raw: unknown): Design {
  const base = emptyDesign(((raw as Design)?.kind as Kind) || "box");
  const r = (raw || {}) as Partial<Design>;
  return {
    ...base,
    ...r,
    colors: { ...base.colors, ...(r.colors || {}) },
    patternOn: { ...base.patternOn, ...(r.patternOn || {}) },
    box: { ...base.box, ...(r.box || {}) },
    texts: { ...base.texts, ...(r.texts || {}) },
    icons: { ...base.icons, ...(r.icons || {}) },
    sticker: { ...base.sticker, ...(r.sticker || {}) },
    label: { ...base.label, ...(r.label || {}) },
    ticket: { ...base.ticket, ...(r.ticket || {}) },
    card: { ...base.card, ...(r.card || {}) },
    estimate: { ...base.estimate, ...(r.estimate || {}) },
  };
}

export function normalizeTariffs(raw: unknown): Tariffs {
  const r = (raw || {}) as Partial<Tariffs>;
  return {
    ...DEFAULT_TARIFFS,
    ...r,
    board: { ...DEFAULT_TARIFFS.board, ...(r.board || {}) },
    printPerM2: { ...DEFAULT_TARIFFS.printPerM2, ...(r.printPerM2 || {}) },
    lamination: { ...DEFAULT_TARIFFS.lamination, ...(r.lamination || {}) },
  };
}
