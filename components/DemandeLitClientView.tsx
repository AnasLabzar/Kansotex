"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { NavbarRightActions } from "@/components/NavbarRightActions";
import { LuxuryMenuOverlay } from "@/components/LuxuryMenuOverlay";
import { trackMetaLead } from "@/lib/metaPixel";
import { track } from "@/lib/track";

// =============================================================================
// CONFIG
// Envoi sans serveur mail : FormSubmit (https://formsubmit.co) transmet le
// formulaire directement vers la boîte Gmail. Après activation, FormSubmit
// fournit un alias qui masque l'adresse : le renseigner dans
// NEXT_PUBLIC_LIT_FORM_ENDPOINT (ex: https://formsubmit.co/ajax/abc123...).
// =============================================================================

const FORM_ENDPOINT =
  process.env.NEXT_PUBLIC_LIT_FORM_ENDPOINT || "https://formsubmit.co/ajax/m.anaslabzar@gmail.com";

const WHATSAPP_NUMBER = "212661090950";

// =============================================================================
// DATA — dimensions disponibles (catalogue drap housse Kansotex)
// =============================================================================

type BedSize = { id: string; w: number; l: number };
type SizeGroup = { id: string; fr: string; en: string; subFr: string; subEn: string; sizes: BedSize[] };

const s = (w: number, l: number): BedSize => ({ id: `${w}x${l}`, w, l });

const SIZE_GROUPS: SizeGroup[] = [
  {
    id: "1p",
    fr: "1 personne",
    en: "Single",
    subFr: "80 à 120 cm de large",
    subEn: "80 to 120 cm wide",
    sizes: [s(80, 190), s(80, 200), s(90, 190), s(90, 200), s(100, 200), s(110, 200), s(120, 200)],
  },
  {
    id: "2p",
    fr: "2 personnes",
    en: "Double",
    subFr: "140 à 160 cm de large",
    subEn: "140 to 160 cm wide",
    sizes: [s(140, 190), s(140, 200), s(160, 200)],
  },
  {
    id: "king",
    fr: "King & Super King",
    en: "King & Super King",
    subFr: "180 à 200 cm de large",
    subEn: "180 to 200 cm wide",
    sizes: [s(180, 200), s(200, 200), s(200, 210), s(200, 220)],
  },
];

const ALL_SIZES = SIZE_GROUPS.flatMap((g) => g.sizes);
const sizeLabel = (b: BedSize) => `${b.w} × ${b.l} cm`;

const PRODUCTS = [
  { id: "drap-housse", unitFr: "pièces", unitEn: "pcs", fr: "Drap housse", en: "Fitted sheet", subFr: "Bonnet ajusté à votre matelas", subEn: "Fitted to your mattress" },
  { id: "parure", unitFr: "parures", unitEn: "sets", fr: "Parure complète", en: "Full bedding set", subFr: "Housse, drap & taies", subEn: "Cover, sheet & cases" },
  { id: "housse-couette", unitFr: "pièces", unitEn: "pcs", fr: "Housse de couette", en: "Duvet cover", subFr: "Coordonnée au drap", subEn: "Matching the sheet" },
  { id: "taies", unitFr: "paires", unitEn: "pairs", fr: "Taies d'oreiller", en: "Pillowcases", subFr: "Par paire", subEn: "By pair" },
  { id: "protege", unitFr: "pièces", unitEn: "pcs", fr: "Protège-matelas", en: "Mattress protector", subFr: "Même dimension", subEn: "Same size" },
];

const USAGES = [
  { id: "maison", fr: "Maison", en: "Home" },
  { id: "riad", fr: "Riad / Hôtel", en: "Riad / Hotel" },
  { id: "location", fr: "Airbnb", en: "Airbnb" },
  { id: "villa", fr: "Villa", en: "Villa" },
];

const DETAILS = [
  { src: "/demande-lit/detail-oreillers.jpg", fr: "Taies & oreillers", en: "Pillowcases & pillows", subFr: "Finition volant plat", subEn: "Flat flange finish" },
  { src: "/demande-lit/detail-housse.jpg", fr: "Housse de couette", en: "Duvet cover", subFr: "Tombé généreux, ourlet soigné", subEn: "Generous drape, neat hem" },
  { src: "/demande-lit/detail-toucher.jpg", fr: "Le toucher", en: "The feel", subFr: "Matière douce et respirante", subEn: "Soft, breathable fabric" },
];

// =============================================================================
// SMALL PURE HELPERS (kept outside render)
// =============================================================================

function isSubmittedTooFast(mountedAtMs: number): boolean {
  return Date.now() - mountedAtMs < 3000;
}

function generateRequestRef(): string {
  return `KTX-LIT-${Math.floor(10000 + Math.random() * 90000)}`;
}

// =============================================================================
// ICONS
// =============================================================================

function BedGlyph({ w, l, active }: { w: number; l: number; active: boolean }) {
  // Top view of the bed, proportional: 220 cm == full box height
  const bw = Math.max(10, Math.round((w / 220) * 26));
  const bl = Math.round((l / 220) * 32);
  const x = (28 - bw) / 2;
  const y = (34 - bl) / 2;
  const two = w >= 140;
  const pw = two ? (bw - 5) / 2 : bw - 4;
  const fill = active ? "#c5a059" : "currentColor";
  return (
    <svg viewBox="0 0 28 34" className="h-8 w-7 shrink-0" aria-hidden>
      <rect x={x} y={y} width={bw} height={bl} rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x={x + 2} y={y + 2} width={pw} height="4" rx="1.2" fill={fill} opacity={active ? 1 : 0.3} />
      {two && <rect x={x + 3 + pw} y={y + 2} width={pw} height="4" rx="1.2" fill={fill} opacity={active ? 1 : 0.3} />}
      <line x1={x} y1={y + 9} x2={x + bw} y2={y + 9} stroke="currentColor" strokeWidth="0.9" opacity="0.45" />
    </svg>
  );
}

function Check({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.43-9.43a9.37 9.37 0 0 1 6.67 2.77 9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.43-9.44 9.43zm8.03-17.46A11.3 11.3 0 0 0 12.04.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.95 1.52 5.67L.6 23.3l5.7-1.5a11.33 11.33 0 0 0 5.74 1.47h.01c6.26 0 11.36-5.1 11.36-11.36 0-3.03-1.18-5.89-3.33-8.03z" />
    </svg>
  );
}

function TrustBadges({ isEn, className = "" }: { isEn: boolean; className?: string }) {
  const tr = (fr: string, en: string) => (isEn ? en : fr);
  const items = [
    { t: tr("Réponse sous 24h", "Reply within 24h"), s: tr("Jours ouvrés", "Business days") },
    { t: tr("Sans engagement", "No commitment"), s: tr("Devis gratuit", "Free quote") },
    { t: tr("Depuis 2012", "Since 2012"), s: tr("Atelier Marrakech", "Marrakech atelier") },
  ];
  return (
    <ul className={`grid grid-cols-3 gap-2 sm:gap-3 ${className}`}>
      {items.map((b) => (
        <li key={b.t} className="rounded-2xl border border-[#e5dfd5] bg-white/70 px-2 sm:px-3 py-3 text-center">
          <span className="block text-[11px] sm:text-xs font-semibold text-[#161513] leading-tight">{b.t}</span>
          <span className="block mt-0.5 text-[10px] text-[#161513]/50">{b.s}</span>
        </li>
      ))}
    </ul>
  );
}

// =============================================================================
// COMPONENT
// =============================================================================

type Status = "idle" | "sending" | "sent" | "error";

export function DemandeLitClientView() {
  const pathname = usePathname();
  const isEn = pathname?.startsWith("/en");
  const locale = isEn ? "en" : "fr";
  const tr = (fr: string, en: string) => (isEn ? en : fr);

  const [menuOpen, setMenuOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [reference, setReference] = useState("");

  // Step 1
  const [sizes, setSizes] = useState<string[]>([]);
  const [height, setHeight] = useState("");
  // Step 2
  const [products, setProducts] = useState<string[]>(["drap-housse"]);
  const [beds, setBeds] = useState(1);
  const [usage, setUsage] = useState<string>("maison");
  // Optional: a quantity per item (e.g. 20 fitted sheets, 5 sets, 6 covers)
  const [perItem, setPerItem] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  // Step 3
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honey, setHoney] = useState("");

  const mountedAt = useRef<number>(0);
  const tracking = useRef<Record<string, string>>({});
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mountedAt.current = Date.now();
    // Capture ad attribution (Meta adds fbclid + any UTM set on the ad)
    const params = new URLSearchParams(window.location.search);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
    const t: Record<string, string> = {};
    keys.forEach((k) => {
      const v = params.get(k);
      if (v) t[k] = v.slice(0, 200);
    });
    // Optional prefill from ad link: ?taille=160x200
    const pre = (params.get("taille") || params.get("size") || "").toLowerCase().replace("*", "x");
    if (pre && ALL_SIZES.some((b) => b.id === pre)) {
      queueMicrotask(() => setSizes([pre]));
    }
    tracking.current = t;
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [menuOpen]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  // Keep catalogue order whatever the click order
  const sizeLabels = useMemo(() => ALL_SIZES.filter((b) => sizes.includes(b.id)).map(sizeLabel), [sizes]);
  const qtyOf = (id: string) => qty[id] || beds;
  const setItemQty = (id: string, n: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(999, Math.round(n) || 0)) }));
  // FR labels sent to the team / database, with the quantity when the client gave one
  const productLines = PRODUCTS.filter((p) => products.includes(p.id)).map((p) => (perItem ? `${p.fr} ×${qtyOf(p.id)}` : p.fr));
  const quantities = perItem ? Object.fromEntries(PRODUCTS.filter((p) => products.includes(p.id)).map((p) => [p.fr, qtyOf(p.id)])) : null;
  const usageLabel = USAGES.find((u) => u.id === usage)?.fr ?? "";
  const heightClean = height.replace(/[^\d]/g, "").slice(0, 2);

  const phoneDigits = phone.replace(/[^\d]/g, "");
  const phoneValid = phoneDigits.length >= 9 && phoneDigits.length <= 15;

  const scrollToCard = () => {
    const el = cardRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 84;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
  };

  const go = (n: number) => {
    if (n > step) track("form_step", { form: "demande_lit", step: n, sizes: sizes.length });
    setError(null);
    setDir(n > step ? 1 : -1);
    setStep(n);
    scrollToCard();
  };

  const next = () => {
    if (step === 1 && sizeLabels.length === 0) {
      setError(tr("Choisissez au moins une dimension.", "Please choose at least one size."));
      return;
    }
    if (step === 2 && products.length === 0) {
      setError(tr("Choisissez au moins un article.", "Please choose at least one item."));
      return;
    }
    go(step + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) return next();
    if (name.trim().length < 2) return setError(tr("Indiquez votre nom.", "Please enter your name."));
    if (!phoneValid) return setError(tr("Indiquez un numéro de téléphone valide.", "Please enter a valid phone number."));
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(tr("Adresse email invalide.", "Invalid email address."));

    // Silent bot rejection: honeypot filled or submitted unrealistically fast
    if (honey || isSubmittedTooFast(mountedAt.current)) {
      setReference("KTX-LIT");
      setStatus("sent");
      return;
    }

    setError(null);
    setStatus("sending");
    const ref = generateRequestRef();

    const payload: Record<string, string> = {
      _subject: `Demande drap housse — ${name.trim()} — ${sizeLabels.join(", ")}`,
      _template: "table",
      _captcha: "false",
      "Référence": ref,
      "Nom": name.trim(),
      "Téléphone / WhatsApp": phone.trim(),
      "Ville": city.trim() || "—",
      "Email": email.trim() || "—",
      "Dimension(s)": sizeLabels.join(" | "),
      "Hauteur du matelas": heightClean ? `${heightClean} cm` : "Non précisée",
      "Articles souhaités": productLines.join(" | "),
      "Nombre de lits": String(beds),
      "Usage": usageLabel,
      "Message": message.trim() || "—",
      "Langue": locale.toUpperCase(),
      "Source": tracking.current.utm_source || (tracking.current.fbclid ? "Meta Ads" : "Site web"),
      "Campagne": tracking.current.utm_campaign || "—",
      "Annonce": tracking.current.utm_content || "—",
      "Page": window.location.origin + window.location.pathname,
      _honey: "",
    };
    if (email.trim()) payload._replyto = email.trim();

    // Store the lead in the Kansotex database (admin dashboard), in parallel with the email
    fetch("/api/leads", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reference: ref,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        city: city.trim() || null,
        message: message.trim() || null,
        summary: [sizeLabels.join(", "), productLines.join(", ")].filter(Boolean).join(" · "),
        details: {
          sizes: sizeLabels,
          mattressHeight: heightClean ? `${heightClean} cm` : null,
          products: productLines,
          quantities,
          beds,
          usage: usageLabel,
          language: locale,
        },
        source: tracking.current.utm_source || (tracking.current.fbclid ? "facebook" : null),
        medium: tracking.current.utm_medium || null,
        campaign: tracking.current.utm_campaign || null,
        adContent: tracking.current.utm_content || null,
        page: window.location.origin + window.location.pathname,
      }),
    }).catch(() => undefined);
    track("form_step", { form: "demande_lit", step: "submit" }, { immediate: true });

    try {
      // keepalive: the request survives even if the visitor leaves the page
      const request = fetch(FORM_ENDPOINT, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && (data.success === true || data.success === "true");
        if (!ok) throw new Error(data.message || `HTTP ${res.status}`);
        return "ok" as const;
      });
      // FormSubmit can be slow: after 10 s we confirm to the visitor while
      // the request finishes in the background.
      const slow = new Promise<"slow">((r) => setTimeout(() => r("slow"), 10000));
      const outcome = await Promise.race([request, slow]);
      if (outcome === "slow") request.catch((err) => console.error("Demande lit (background):", err));

      setReference(ref);
      setStatus("sent");
      scrollToCard();

      trackMetaLead({ content_name: "Demande de lit", content_category: sizeLabels.join(", "), eventId: ref });
      const w = window as unknown as { gtag?: (...a: unknown[]) => void };
      w.gtag?.("event", "generate_lead", { event_category: "demande_lit", event_label: sizeLabels.join(", ") });
    } catch (err) {
      console.error("Demande lit:", err);
      setStatus("error");
      setError(
        tr(
          "L'envoi n'a pas abouti. Réessayez ou envoyez-nous votre demande sur WhatsApp.",
          "Sending failed. Please retry or send your request on WhatsApp."
        )
      );
    }
  };

  const whatsappText = encodeURIComponent(
    [
      tr("Bonjour Kansotex, je souhaite une demande de linge de lit.", "Hello Kansotex, I'd like a bedding request."),
      sizeLabels.length ? `${tr("Dimension", "Size")} : ${sizeLabels.join(", ")}` : null,
      heightClean ? `${tr("Hauteur matelas", "Mattress height")} : ${heightClean} cm` : null,
      productLines.length ? `${tr("Articles", "Items")} : ${productLines.join(", ")}` : null,
      beds > 1 ? `${tr("Nombre de lits", "Beds")} : ${beds}` : null,
      name ? `${tr("Nom", "Name")} : ${name}` : null,
      reference && reference !== "KTX-LIT" ? `Ref : ${reference}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  );
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`;

  const STEPS = [
    // Titles are set in Termina, which has no accents nor "?" : keep them plain.
    { label: tr("Dimension", "Size"), title: tr("La dimension de votre lit", "Your bed size"), hint: tr("Quelle est la dimension de votre lit ? Plusieurs réponses possibles.", "What is your bed size? Several answers possible.") },
    { label: tr("Articles", "Items"), title: tr("Vos articles", "Your items"), hint: tr("Que souhaitez-vous recevoir ? Plusieurs réponses possibles.", "What would you like? Several answers possible.") },
    { label: tr("Contact", "Contact"), title: tr("Pour vous recontacter", "How to reach you"), hint: tr("Un conseiller vous recontacte sous 24h, par téléphone ou WhatsApp.", "An advisor gets back to you within 24h, by phone or WhatsApp.") },
  ];

  const inputCls =
    "w-full bg-white border border-[#e5dfd5] rounded-xl px-4 py-3.5 text-base sm:text-sm font-sans text-[#161513] placeholder:text-[#161513]/35 outline-none focus:border-[#161513] focus:ring-4 focus:ring-[#161513]/5 transition";
  const labelCls = "text-[10px] font-sans uppercase tracking-[0.18em] text-[#161513]/55 font-semibold block";
  const eyebrowCls = "font-sans font-semibold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-[#c5a059]";

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#161513] font-sans antialiased selection:bg-[#161513] selection:text-white pb-24 md:pb-20">
      <LuxuryMenuOverlay isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* HEADER — same as the rest of the site */}
      <header className="sticky top-0 z-40 bg-[#f8f6f0]/90 backdrop-blur-md border-b border-[#e5dfd5] py-3.5">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-12 relative flex items-center justify-between min-h-[48px]">
          <div className="flex items-center z-10">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="relative z-20 flex h-6 w-6 flex-col items-center justify-center gap-1.5 cursor-pointer hover:opacity-65 transition-opacity"
              aria-label={tr("Ouvrir le menu", "Open menu")}
            >
              <span className="block h-[1px] w-5 bg-[#161513]" />
              <span className="block h-[1px] w-5 bg-[#161513]" />
              <span className="block h-[1px] w-5 bg-[#161513]" />
            </button>
          </div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-0 pointer-events-none">
            <Link href={`/${locale}`} aria-label="Kansotex" className="pointer-events-auto flex items-center justify-center">
              <Image
                src="/KANSOTEX-marque-Black.png"
                alt="Kansotex"
                width={500}
                height={120}
                className="w-[140px] sm:w-[160px] md:w-[175px] h-auto object-contain"
                priority
              />
            </Link>
          </div>
          <div className="flex items-center z-10">
            <NavbarRightActions />
          </div>
        </div>
      </header>

      <main className="max-w-[1300px] mx-auto px-4 sm:px-8 lg:px-12 pt-4 sm:pt-8 lg:pt-10">
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 xl:gap-12 items-start">
          {/* ============================================================ */}
          {/* LEFT — VISUAL & REASSURANCE                                   */}
          {/* ============================================================ */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-3xl bg-[#e7e0d4] aspect-[16/10] sm:aspect-[16/8] lg:aspect-[4/5]">
              <Image
                src="/demande-lit/lit-principale.jpg"
                alt={tr("Chambre habillée de linge de lit Kansotex", "Bedroom dressed in Kansotex bed linen")}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover object-[60%_45%] lg:object-[64%_center]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161513]/85 via-[#161513]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 text-[#faf8f5]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#faf8f5]/15 backdrop-blur-sm font-termina text-[8px] sm:text-[9px] uppercase tracking-[0.25em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c5a059]" />
                  <span>{tr("Drap housse", "Fitted sheet")}</span>
                  <span className="w-1 h-1 rounded-full bg-[#faf8f5]/60" />
                  <span>{tr("14 dimensions", "14 sizes")}</span>
                </div>
                <h1 className="mt-3 font-termina text-[18px] sm:text-[26px] lg:text-[30px] uppercase leading-[1.12] tracking-[0.01em]">
                  {tr("La bonne dimension,", "The right size,")}
                  <br />
                  {tr("le confort parfait", "perfect comfort")}
                </h1>
                <p className="hidden sm:block mt-3 text-xs sm:text-sm text-[#faf8f5]/80 font-light leading-relaxed max-w-md">
                  {tr(
                    "Choisissez la dimension de votre lit : nous vous envoyons prix et disponibilités sous 24h.",
                    "Choose your bed size: we send you prices and availability within 24h."
                  )}
                </p>
              </div>
            </div>

            <TrustBadges isEn={!!isEn} className="hidden lg:grid mt-4" />
          </aside>

          {/* ============================================================ */}
          {/* RIGHT — FORM CARD                                             */}
          {/* ============================================================ */}
          <section ref={cardRef} className="lg:col-span-7 scroll-mt-24">
            <div className="rounded-3xl bg-white border border-[#e5dfd5] shadow-[0_20px_60px_-30px_rgba(22,21,19,0.25)] overflow-hidden">
              {status === "sent" ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-7 sm:p-12 text-center"
                  role="status"
                  aria-live="polite"
                >
                  <div className="w-16 h-16 rounded-full bg-[#161513] text-[#c5a059] flex items-center justify-center mx-auto">
                    <Check className="w-7 h-7" />
                  </div>
                  <p className={`mt-6 ${eyebrowCls}`}>{tr("Demande reçue", "Request received")}</p>
                  <h2 className="mt-3 font-sans font-extrabold text-2xl sm:text-3xl uppercase tracking-tight leading-tight">
                    {tr("Merci", "Thank you")} {name.split(" ")[0]}
                  </h2>
                  <p className="mt-3 text-sm text-[#161513]/65 font-light leading-relaxed max-w-md mx-auto">
                    {tr(
                      "Notre équipe vous recontacte par téléphone ou WhatsApp avec une proposition adaptée à votre lit.",
                      "Our team will contact you by phone or WhatsApp with a proposal tailored to your bed."
                    )}
                  </p>
                  {sizeLabels.length > 0 && (
                    <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                      {sizeLabels.map((l) => (
                        <span key={l} className="rounded-full bg-[#f3eee5] px-3 py-1 text-[11px] text-[#161513]/70">
                          {l}
                        </span>
                      ))}
                    </div>
                  )}
                  {reference && reference !== "KTX-LIT" && (
                    <p className="mt-4 inline-block rounded-full border border-[#e5dfd5] bg-[#f8f6f0] px-4 py-1.5 font-mono text-xs text-[#161513]/70">
                      Ref · {reference}
                    </p>
                  )}
                  <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-full bg-[#161513] text-[#faf8f5] hover:bg-black text-[11px] font-bold uppercase tracking-wider transition"
                    >
                      <WhatsAppIcon />
                      {tr("Accélérer sur WhatsApp", "Continue on WhatsApp")}
                    </a>
                    <Link
                      href={`/${locale}/univers/linge-de-lit`}
                      className="inline-flex items-center justify-center px-6 h-12 rounded-full border border-[#161513]/25 hover:border-[#161513] text-[11px] font-bold uppercase tracking-wider transition"
                    >
                      {tr("Voir la collection", "See the collection")}
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  {/* Stepper */}
                  <ol className="grid grid-cols-3 border-b border-[#efe9df] bg-[#fcfbf8]" aria-label={tr("Étapes", "Steps")}>
                    {STEPS.map((st, i) => {
                      const n = i + 1;
                      const done = n < step;
                      const current = n === step;
                      return (
                        <li key={st.label} className="relative">
                          <button
                            type="button"
                            onClick={() => done && go(n)}
                            disabled={!done}
                            aria-current={current ? "step" : undefined}
                            className={`w-full flex items-center justify-center gap-2 px-2 py-3.5 sm:py-4 text-left transition ${
                              done ? "cursor-pointer hover:bg-[#f6f2ea]" : "cursor-default"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition ${
                                current
                                  ? "bg-[#161513] text-[#faf8f5]"
                                  : done
                                  ? "bg-[#c5a059] text-[#161513]"
                                  : "border border-[#d8d1c5] text-[#161513]/40"
                              }`}
                            >
                              {done ? <Check /> : n}
                            </span>
                            <span
                              className={`font-termina text-[8px] sm:text-[9px] uppercase tracking-[0.18em] ${
                                current ? "text-[#161513]" : "text-[#161513]/40"
                              }`}
                            >
                              {st.label}
                            </span>
                          </button>
                          <span
                            className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 ${
                              n <= step ? "w-full bg-gradient-to-r from-[#161513] to-[#c5a059]" : "w-0"
                            }`}
                          />
                        </li>
                      );
                    })}
                  </ol>

                  <div className="px-4 sm:px-8 pt-6 sm:pt-8 pb-2 sm:min-h-[440px]">
                    <AnimatePresence mode="wait" custom={dir} initial={false}>
                      <motion.div
                        key={step}
                        custom={dir}
                        initial={{ opacity: 0, x: dir * 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: dir * -24 }}
                        transition={{ duration: 0.22 }}
                      >
                        <p className={eyebrowCls}>
                          {tr("Étape", "Step")} {step} / 3
                        </p>
                        <h2 className="mt-2 font-termina text-[15px] sm:text-[19px] uppercase leading-[1.3] tracking-[0.01em]">
                          {STEPS[step - 1].title}
                        </h2>
                        <p className="mt-2 text-[13px] text-[#161513]/55 leading-relaxed">{STEPS[step - 1].hint}</p>

                        {/* STEP 1 — SIZES (grouped) */}
                        {step === 1 && (
                          <div className="mt-6 space-y-6">
                            {SIZE_GROUPS.map((g) => (
                              <fieldset key={g.id}>
                                <legend className="w-full flex items-baseline justify-between gap-3 mb-2.5">
                                  <span className="text-[13px] font-semibold text-[#161513]">{isEn ? g.en : g.fr}</span>
                                  <span className="text-[11px] text-[#161513]/40">{isEn ? g.subEn : g.subFr}</span>
                                </legend>
                                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-2.5">
                                  {g.sizes.map((b) => {
                                    const on = sizes.includes(b.id);
                                    return (
                                      <button
                                        key={b.id}
                                        type="button"
                                        aria-pressed={on}
                                        aria-label={sizeLabel(b)}
                                        onClick={() => toggle(sizes, setSizes, b.id)}
                                        className={`relative flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-left transition cursor-pointer select-none ${
                                          on
                                            ? "border-[#161513] bg-[#161513] text-[#faf8f5] shadow-md"
                                            : "border-[#e5dfd5] bg-white hover:border-[#161513]/40 active:scale-[0.98]"
                                        }`}
                                      >
                                        <BedGlyph w={b.w} l={b.l} active={on} />
                                        <span className="flex-1 min-w-0">
                                          <span className="block text-[15px] font-semibold tabular-nums tracking-tight leading-none whitespace-nowrap">
                                            {b.w} × {b.l}
                                          </span>
                                          <span className={`block mt-1 text-[10px] ${on ? "text-[#faf8f5]/55" : "text-[#161513]/40"}`}>cm</span>
                                        </span>
                                        <span
                                          className={`absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full border transition ${
                                            on ? "border-[#c5a059] bg-[#c5a059] text-[#161513]" : "border-[#d8d1c5]"
                                          }`}
                                        >
                                          {on && <Check className="h-2.5 w-2.5" />}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </fieldset>
                            ))}

                            {/* Mattress height — important for the fitted sheet pocket */}
                            <div className="rounded-2xl border border-[#c5a059]/40 bg-[#c5a059]/[0.06] p-4 sm:p-5">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                                <div className="flex-1">
                                  <span className="block text-[13px] font-semibold text-[#161513]">
                                    {tr("Hauteur de votre matelas", "Your mattress height")}
                                    <span className="ml-1.5 font-normal text-[#161513]/45">{tr("(recommandé)", "(recommended)")}</span>
                                  </span>
                                  <span className="block mt-1 text-[11px] leading-relaxed text-[#161513]/55">
                                    {tr(
                                      "Mesurez l'épaisseur du matelas (surmatelas compris) pour un drap housse parfaitement ajusté.",
                                      "Measure the mattress thickness (including topper) for a perfectly fitted sheet."
                                    )}
                                  </span>
                                </div>
                                <label className="relative block sm:w-36 shrink-0">
                                  <span className="sr-only">{tr("Hauteur du matelas en cm", "Mattress height in cm")}</span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={height}
                                    onChange={(e) => setHeight(e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                                    placeholder={tr("ex : 25", "e.g. 25")}
                                    className={`${inputCls} pr-12`}
                                  />
                                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#161513]/45">cm</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* STEP 2 — PRODUCTS / QTY / USAGE */}
                        {step === 2 && (
                          <div className="mt-6 space-y-7">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label={STEPS[1].title}>
                              {PRODUCTS.map((p, i) => {
                                const on = products.includes(p.id);
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => toggle(products, setProducts, p.id)}
                                    className={`relative rounded-2xl border px-4 py-3.5 text-left transition cursor-pointer select-none ${
                                      on ? "border-[#161513] bg-[#161513] text-[#faf8f5] shadow-md" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                                    } ${i === 0 ? "sm:col-span-2" : ""}`}
                                  >
                                    <span className="block pr-7 text-sm font-semibold leading-tight">{isEn ? p.en : p.fr}</span>
                                    <span className={`block mt-0.5 text-[11px] ${on ? "text-[#faf8f5]/60" : "text-[#161513]/45"}`}>
                                      {isEn ? p.subEn : p.subFr}
                                    </span>
                                    <span
                                      className={`absolute right-3.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full border ${
                                        on ? "border-[#c5a059] bg-[#c5a059] text-[#161513]" : "border-[#d8d1c5]"
                                      }`}
                                    >
                                      {on && <Check />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="grid sm:grid-cols-2 gap-5">
                              <div className="space-y-2">
                                <span className={labelCls}>{tr("Nombre de lits", "Number of beds")}</span>
                                <div className="flex items-center justify-between rounded-xl border border-[#e5dfd5] bg-white p-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setBeds((b) => Math.max(1, b - 1))}
                                    className="h-11 w-11 rounded-lg text-lg hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                    disabled={beds <= 1}
                                    aria-label={tr("Retirer un lit", "Remove a bed")}
                                  >
                                    −
                                  </button>
                                  <span className="text-base font-semibold tabular-nums" aria-live="polite">
                                    {beds >= 20 ? "20+" : beds}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setBeds((b) => Math.min(20, b + 1))}
                                    className="h-11 w-11 rounded-lg text-lg hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                    disabled={beds >= 20}
                                    aria-label={tr("Ajouter un lit", "Add a bed")}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <span className={labelCls}>{tr("Pour", "For")}</span>
                                <div className="grid grid-cols-2 gap-2">
                                  {USAGES.map((u) => (
                                    <button
                                      key={u.id}
                                      type="button"
                                      aria-pressed={usage === u.id}
                                      onClick={() => setUsage(u.id)}
                                      className={`rounded-xl border px-3 h-11 text-xs font-medium transition cursor-pointer ${
                                        usage === u.id
                                          ? "border-[#161513] bg-[#161513] text-[#faf8f5]"
                                          : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                                      }`}
                                    >
                                      {isEn ? u.en : u.fr}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Optional quantities per item */}
                            <div className={`overflow-hidden rounded-2xl border transition ${perItem ? "border-[#161513]/20 bg-white shadow-sm" : "border-dashed border-[#d8d1c5] bg-[#fcfbf8]"}`}>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={perItem}
                                onClick={() => setPerItem((v) => !v)}
                                className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left cursor-pointer"
                              >
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold leading-tight">
                                    {tr("Préciser les quantités par article", "Set a quantity for each item")}
                                    <span className="ml-2 align-middle text-[9px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">{tr("Facultatif", "Optional")}</span>
                                  </span>
                                  <span className="mt-0.5 block text-[11px] text-[#161513]/50">
                                    {tr("Ex. 20 draps housse, 5 parures et 6 housses de couette", "E.g. 20 fitted sheets, 5 sets and 6 duvet covers")}
                                  </span>
                                </span>
                                <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${perItem ? "bg-[#161513]" : "bg-[#e5dfd5]"}`}>
                                  <span className={`absolute top-0.5 h-5 w-5 rounded-full shadow transition-all ${perItem ? "left-[22px] bg-[#c5a059]" : "left-0.5 bg-white"}`} />
                                </span>
                              </button>
                              {perItem && (
                                <ul className="divide-y divide-[#efe9df] border-t border-[#efe9df]">
                                  {PRODUCTS.filter((p) => products.includes(p.id)).map((p) => {
                                    const n = qty[p.id] ?? beds;
                                    return (
                                      <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span className="min-w-0">
                                          <span className="block truncate text-[13px] font-medium">{isEn ? p.en : p.fr}</span>
                                          <span className="block text-[10px] uppercase tracking-[0.14em] text-[#161513]/40">{isEn ? p.unitEn : p.unitFr}</span>
                                        </span>
                                        <span className="flex shrink-0 items-center rounded-xl border border-[#e5dfd5] bg-[#fcfbf8] p-1">
                                          <button
                                            type="button"
                                            onClick={() => setItemQty(p.id, Math.max(1, (n || 1) - 1))}
                                            disabled={n <= 1}
                                            className="h-9 w-9 rounded-lg text-base hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                            aria-label={tr(`Moins de ${p.fr}`, `Fewer ${p.en}`)}
                                          >
                                            −
                                          </button>
                                          <input
                                            inputMode="numeric"
                                            value={n === 0 ? "" : String(n)}
                                            onChange={(e) => setItemQty(p.id, Number(e.target.value.replace(/\D/g, "").slice(0, 3)))}
                                            onBlur={() => !qty[p.id] && setItemQty(p.id, beds)}
                                            className="w-12 bg-transparent text-center text-sm font-semibold tabular-nums outline-none"
                                            aria-label={tr(`Quantité ${p.fr}`, `Quantity ${p.en}`)}
                                          />
                                          <button
                                            type="button"
                                            onClick={() => setItemQty(p.id, (n || 0) + 1)}
                                            disabled={n >= 999}
                                            className="h-9 w-9 rounded-lg text-base hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                            aria-label={tr(`Plus de ${p.fr}`, `More ${p.en}`)}
                                          >
                                            +
                                          </button>
                                        </span>
                                      </li>
                                    );
                                  })}
                                  {products.length === 0 && (
                                    <li className="px-4 py-3 text-[12px] text-[#161513]/50">{tr("Sélectionnez d'abord vos articles ci-dessus.", "Select your items above first.")}</li>
                                  )}
                                </ul>
                              )}
                            </div>
                          </div>
                        )}

                        {/* STEP 3 — CONTACT */}
                        {step === 3 && (
                          <div className="mt-6 space-y-4">
                            {/* Recap */}
                            <div className="rounded-2xl bg-[#f8f6f0] border border-[#efe9df] p-3.5 sm:p-4">
                              <div className="flex items-center justify-between gap-3 mb-2">
                                <span className={labelCls}>{tr("Votre sélection", "Your selection")}</span>
                                <button
                                  type="button"
                                  onClick={() => go(1)}
                                  className="text-[11px] underline underline-offset-4 text-[#161513]/55 hover:text-[#161513] cursor-pointer"
                                >
                                  {tr("Modifier", "Edit")}
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {[
                                  ...sizeLabels,
                                  ...(heightClean ? [`H. ${heightClean} cm`] : []),
                                  ...productLines,
                                  `${beds} ${tr(beds > 1 ? "lits" : "lit", beds > 1 ? "beds" : "bed")}`,
                                ].map((c) => (
                                  <span key={c} className="rounded-full bg-white border border-[#e5dfd5] px-3 py-1 text-[11px] text-[#161513]/75">
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                              <label className="block space-y-1.5">
                                <span className={labelCls}>{tr("Nom complet *", "Full name *")}</span>
                                <input
                                  required
                                  autoComplete="name"
                                  value={name}
                                  onChange={(e) => setName(e.target.value)}
                                  placeholder={tr("Votre nom", "Your name")}
                                  className={inputCls}
                                  maxLength={80}
                                />
                              </label>
                              <label className="block space-y-1.5">
                                <span className={labelCls}>{tr("Téléphone / WhatsApp *", "Phone / WhatsApp *")}</span>
                                <input
                                  required
                                  type="tel"
                                  inputMode="tel"
                                  autoComplete="tel"
                                  value={phone}
                                  onChange={(e) => setPhone(e.target.value)}
                                  placeholder="+212 6 00 00 00 00"
                                  className={inputCls}
                                  maxLength={20}
                                />
                              </label>
                              <label className="block space-y-1.5">
                                <span className={labelCls}>{tr("Ville", "City")}</span>
                                <input
                                  autoComplete="address-level2"
                                  value={city}
                                  onChange={(e) => setCity(e.target.value)}
                                  placeholder="Marrakech, Casablanca…"
                                  className={inputCls}
                                  maxLength={60}
                                />
                              </label>
                              <label className="block space-y-1.5">
                                <span className={labelCls}>{tr("Email (optionnel)", "Email (optional)")}</span>
                                <input
                                  type="email"
                                  inputMode="email"
                                  autoComplete="email"
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="vous@email.com"
                                  className={inputCls}
                                  maxLength={120}
                                />
                              </label>
                              <label className="block space-y-1.5 sm:col-span-2">
                                <span className={labelCls}>{tr("Précisions (optionnel)", "Details (optional)")}</span>
                                <textarea
                                  rows={3}
                                  value={message}
                                  onChange={(e) => setMessage(e.target.value)}
                                  placeholder={tr("Couleur, matière, budget…", "Colour, fabric, budget…")}
                                  className={`${inputCls} resize-none`}
                                  maxLength={1000}
                                />
                              </label>
                            </div>

                            {/* Honeypot (hidden from humans) */}
                            <input
                              type="text"
                              name="_honey"
                              tabIndex={-1}
                              autoComplete="off"
                              value={honey}
                              onChange={(e) => setHoney(e.target.value)}
                              className="absolute -left-[9999px] h-0 w-0 opacity-0"
                              aria-hidden
                            />

                            <p className="text-[11px] text-[#161513]/50 leading-relaxed">
                              {tr(
                                "En envoyant ce formulaire, vous acceptez d'être recontacté par Kansotex au sujet de votre demande. Vos données ne sont jamais cédées à des tiers.",
                                "By sending this form you agree to be contacted by Kansotex about your request. Your data is never shared with third parties."
                              )}{" "}
                              <Link href={`/${locale}/confidentialite`} className="underline underline-offset-2 hover:text-[#161513]">
                                {tr("Confidentialité", "Privacy")}
                              </Link>
                            </p>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Error */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-4 sm:px-8"
                      >
                        <div role="alert" className="mt-2 rounded-xl border border-[#b4532a]/25 bg-[#b4532a]/5 px-4 py-3 text-xs text-[#8a3b1c] flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{error}</span>
                          {status === "error" && (
                            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
                              WhatsApp →
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Actions */}
                  <div className="px-4 sm:px-8 py-4 sm:py-6 mt-4 border-t border-[#efe9df] bg-[#fcfbf8] flex items-center gap-3">
                    {step > 1 && (
                      <button
                        type="button"
                        onClick={() => go(step - 1)}
                        className="h-12 w-12 sm:w-auto sm:px-6 shrink-0 rounded-full border border-[#161513]/20 hover:border-[#161513] text-xs font-semibold uppercase tracking-wider transition cursor-pointer"
                        aria-label={tr("Précédent", "Back")}
                      >
                        <span className="sm:hidden">←</span>
                        <span className="hidden sm:inline">← {tr("Retour", "Back")}</span>
                      </button>
                    )}
                    {step === 1 && (
                      <span className="hidden sm:block text-[11px] text-[#161513]/50 whitespace-nowrap">
                        {sizes.length
                          ? `${sizes.length} ${tr(sizes.length > 1 ? "dimensions" : "dimension", sizes.length > 1 ? "sizes" : "size")}`
                          : tr("Aucune sélection", "Nothing selected")}
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className={`h-12 flex-1 rounded-full font-termina text-[10px] sm:text-[11px] uppercase tracking-[0.2em] transition shadow-md hover:scale-[1.01] disabled:opacity-60 disabled:hover:scale-100 cursor-pointer ${
                        step === 3
                          ? "bg-gradient-to-r from-[#161513] to-[#2b2925] text-[#d4af37] hover:text-white"
                          : "bg-[#161513] text-[#faf8f5] hover:bg-black"
                      }`}
                    >
                      {status === "sending" ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          <span className="font-sans font-semibold normal-case tracking-normal text-xs">{tr("Envoi en cours…", "Sending…")}</span>
                        </span>
                      ) : step < 3 ? (
                        tr("Continuer", "Continue")
                      ) : (
                        tr("Envoyer ma demande", "Send my request")
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {status !== "sent" && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center gap-2 text-xs text-[#161513]/60 hover:text-[#161513] transition"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#22c55e]" />
                {tr("Vous préférez WhatsApp ? Écrivez-nous directement", "Prefer WhatsApp? Message us directly")}
              </a>
            )}
            <TrustBadges isEn={!!isEn} className="lg:hidden mt-6" />
          </section>
        </div>

        {/* ============================================================ */}
        {/* DETAILS GALLERY                                               */}
        {/* ============================================================ */}
        <section className="mt-14 sm:mt-20" aria-labelledby="details-title">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 md:gap-6 mb-5 sm:mb-7">
            <div>
              <p className={eyebrowCls}>{tr("Dans le détail", "In detail")}</p>
              <h2 id="details-title" className="mt-2 font-termina text-lg sm:text-2xl uppercase leading-tight">
                {tr("La douceur se voit", "Softness you can see")}
              </h2>
            </div>
            <p className="max-w-sm text-sm text-[#161513]/60 font-light leading-relaxed">
              {tr(
                "Drap housse, housse de couette et taies coordonnés, pensés pour habiller votre lit à la bonne dimension.",
                "Coordinated fitted sheet, duvet cover and pillowcases, made to dress your bed at the right size."
              )}
            </p>
          </div>

          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-3 gap-3 sm:gap-5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory no-scrollbar">
            {DETAILS.map((d) => (
              <figure
                key={d.src}
                className="group relative shrink-0 w-[78%] sm:w-auto snap-start overflow-hidden rounded-3xl bg-[#e7e0d4] aspect-[4/5]"
              >
                <Image
                  src={d.src}
                  alt={isEn ? d.en : d.fr}
                  fill
                  loading="lazy"
                  sizes="(min-width: 640px) 33vw, 80vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161513]/60 via-transparent to-transparent" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#faf8f5]">
                  <span className="block text-sm font-semibold">{isEn ? d.en : d.fr}</span>
                  <span className="block mt-1 text-[11px] text-[#faf8f5]/75">{isEn ? d.subEn : d.subFr}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-8 sm:mt-10 flex justify-center">
            <button
              type="button"
              onClick={scrollToCard}
              className="px-8 h-12 rounded-full bg-[#161513] text-[#faf8f5] hover:bg-black font-termina text-[10px] uppercase tracking-[0.2em] transition shadow-md hover:scale-[1.01] cursor-pointer"
            >
              {status === "sent" ? (
                <span className="font-sans font-semibold normal-case tracking-normal text-xs">{tr("Demande envoyée ✓", "Request sent ✓")}</span>
              ) : (
                tr("Choisir ma dimension", "Choose my size")
              )}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
