"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { NavbarRightActions } from "@/components/NavbarRightActions";
import { LuxuryMenuOverlay } from "@/components/LuxuryMenuOverlay";
import { trackMetaLead } from "@/lib/metaPixel";

// =============================================================================
// CONFIG
// Envoi sans serveur mail : FormSubmit (https://formsubmit.co) transmet le
// formulaire directement vers la boîte Gmail. Pour masquer l'adresse après
// activation, remplacer par l'alias fourni par FormSubmit via la variable
// NEXT_PUBLIC_LIT_FORM_ENDPOINT (ex: https://formsubmit.co/ajax/abc123...).
// =============================================================================

const FORM_ENDPOINT =
  process.env.NEXT_PUBLIC_LIT_FORM_ENDPOINT || "https://formsubmit.co/ajax/kansotex@gmail.com";

const WHATSAPP_NUMBER = "212661090950";

// =============================================================================
// DATA
// =============================================================================

type BedSize = { id: string; w: number; l: number; labelFr: string; labelEn: string; hintFr: string; hintEn: string };

const BED_SIZES: BedSize[] = [
  { id: "90x190", w: 90, l: 190, labelFr: "90 × 190 cm", labelEn: "90 × 190 cm", hintFr: "1 place", hintEn: "Single" },
  { id: "140x190", w: 140, l: 190, labelFr: "140 × 190 cm", labelEn: "140 × 190 cm", hintFr: "2 places", hintEn: "Double" },
  { id: "160x200", w: 160, l: 200, labelFr: "160 × 200 cm", labelEn: "160 × 200 cm", hintFr: "Queen", hintEn: "Queen" },
  { id: "180x200", w: 180, l: 200, labelFr: "180 × 200 cm", labelEn: "180 × 200 cm", hintFr: "King", hintEn: "King" },
  { id: "200x200", w: 200, l: 200, labelFr: "200 × 200 cm", labelEn: "200 × 200 cm", hintFr: "Super King", hintEn: "Super King" },
];

const PRODUCTS = [
  { id: "parure", fr: "Parure complète", en: "Full bedding set", subFr: "Housse, drap & taies", subEn: "Cover, sheet & cases" },
  { id: "drap-housse", fr: "Drap housse", en: "Fitted sheet", subFr: "Bonnets profonds", subEn: "Deep pockets" },
  { id: "housse-couette", fr: "Housse de couette", en: "Duvet cover", subFr: "Satin, percale, lin", subEn: "Sateen, percale, linen" },
  { id: "couette", fr: "Couette", en: "Duvet", subFr: "Toutes saisons", subEn: "All seasons" },
  { id: "oreillers", fr: "Oreillers & taies", en: "Pillows & cases", subFr: "Confort hôtelier", subEn: "Hotel comfort" },
  { id: "protege", fr: "Protège-matelas", en: "Mattress protector", subFr: "Imperméable", subEn: "Waterproof" },
  { id: "plaid", fr: "Plaid & jeté de lit", en: "Throw & bedspread", subFr: "Finition décor", subEn: "Decor finish" },
];

const DETAILS = [
  { src: "/demande-lit/detail-oreillers.jpg", fr: "Taies & oreillers", en: "Pillowcases & pillows", subFr: "Finition volant plat", subEn: "Flat flange finish" },
  { src: "/demande-lit/detail-housse.jpg", fr: "Housse de couette", en: "Duvet cover", subFr: "Tombé généreux, ourlet soigné", subEn: "Generous drape, neat hem" },
  { src: "/demande-lit/detail-toucher.jpg", fr: "Le toucher", en: "The feel", subFr: "Matière douce et respirante", subEn: "Soft, breathable fabric" },
];

const USAGES = [
  { id: "maison", fr: "Maison / Appartement", en: "Home / Apartment" },
  { id: "riad", fr: "Riad / Hôtel", en: "Riad / Hotel" },
  { id: "location", fr: "Airbnb / Location", en: "Airbnb / Rental" },
  { id: "villa", fr: "Villa", en: "Villa" },
];

// =============================================================================
// ICONS
// =============================================================================

function BedGlyph({ w, l, active }: { w: number; l: number; active: boolean }) {
  // Proportional bed silhouette (top view), scaled so 200 cm == full box width
  const bw = Math.round((w / 200) * 30);
  const bl = Math.round((l / 200) * 34);
  const x = (34 - bw) / 2;
  const y = (38 - bl) / 2;
  const pillowW = w >= 140 ? (bw - 6) / 2 : bw - 4;
  return (
    <svg viewBox="0 0 34 38" className="h-9 w-8 shrink-0" aria-hidden>
      <rect x={x} y={y} width={bw} height={bl} rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      {w >= 140 ? (
        <>
          <rect x={x + 2} y={y + 2} width={pillowW} height="5" rx="1.5" fill={active ? "#c5a059" : "currentColor"} opacity={active ? 1 : 0.25} />
          <rect x={x + 4 + pillowW} y={y + 2} width={pillowW} height="5" rx="1.5" fill={active ? "#c5a059" : "currentColor"} opacity={active ? 1 : 0.25} />
        </>
      ) : (
        <rect x={x + 2} y={y + 2} width={pillowW} height="5" rx="1.5" fill={active ? "#c5a059" : "currentColor"} opacity={active ? 1 : 0.25} />
      )}
      <line x1={x} y1={y + 11} x2={x + bw} y2={y + 11} stroke="currentColor" strokeWidth="1" opacity="0.5" />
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
        <li key={b.t} className="rounded-2xl border border-[#e5dfd5] bg-white/70 px-3 py-3 text-center">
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

function isSubmittedTooFast(mountedAtMs: number): boolean {
  return Date.now() - mountedAtMs < 3000;
}

function generateRequestRef(): string {
  return `KTX-LIT-${Math.floor(10000 + Math.random() * 90000)}`;
}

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
  const [otherOn, setOtherOn] = useState(false);
  const [otherSize, setOtherSize] = useState("");
  // Step 2
  const [products, setProducts] = useState<string[]>([]);
  const [beds, setBeds] = useState(1);
  const [usage, setUsage] = useState<string>("maison");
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
    const pre = params.get("taille") || params.get("size");
    if (pre && BED_SIZES.some((b) => b.id === pre)) {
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

  const sizeLabels = useMemo(() => {
    const l = BED_SIZES.filter((b) => sizes.includes(b.id)).map((b) => b.labelFr);
    if (otherOn && otherSize.trim()) l.push(`Autre : ${otherSize.trim()}`);
    else if (otherOn) l.push("Autre (à préciser)");
    return l;
  }, [sizes, otherOn, otherSize]);

  const productLabels = PRODUCTS.filter((p) => products.includes(p.id)).map((p) => p.fr);
  const usageLabel = USAGES.find((u) => u.id === usage)?.fr ?? "";

  const phoneDigits = phone.replace(/[^\d]/g, "");
  const phoneValid = phoneDigits.length >= 9 && phoneDigits.length <= 15;

  const scrollToCard = () => {
    const el = cardRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 84;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
  };

  const go = (n: number) => {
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
      _subject: `Nouvelle demande de lit — ${name.trim()} (${sizeLabels.join(", ")})`,
      _template: "table",
      _captcha: "false",
      "Référence": ref,
      "Nom": name.trim(),
      "Téléphone / WhatsApp": phone.trim(),
      "Ville": city.trim() || "—",
      "Email": email.trim() || "—",
      "Dimension(s) du lit": sizeLabels.join(" | "),
      "Articles souhaités": productLabels.join(" | "),
      "Nombre de lits": String(beds),
      "Usage": usageLabel,
      "Message": message.trim() || "—",
      "Langue": locale.toUpperCase(),
      "Source": tracking.current.utm_source || (tracking.current.fbclid ? "Meta Ads" : "Site web"),
      "Campagne": tracking.current.utm_campaign || "—",
      "Annonce": tracking.current.utm_content || "—",
      "Page": typeof window !== "undefined" ? window.location.origin + window.location.pathname : "",
      _honey: "",
    };
    if (email.trim()) payload._replyto = email.trim();

    try {
      // keepalive: la requête continue même si l'utilisateur quitte la page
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
      // FormSubmit peut répondre lentement : au-delà de 10 s on confirme à
      // l'utilisateur pendant que l'envoi se termine en arrière-plan.
      const slow = new Promise<"slow">((r) => setTimeout(() => r("slow"), 10000));
      const outcome = await Promise.race([request, slow]);
      if (outcome === "slow") request.catch((err) => console.error("Demande lit (background):", err));

      setReference(ref);
      setStatus("sent");
      scrollToCard();

      // Conversion tracking (Meta Pixel + GA4 if present on the page)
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
      productLabels.length ? `${tr("Articles", "Items")} : ${productLabels.join(", ")}` : null,
      beds > 1 ? `${tr("Nombre de lits", "Beds")} : ${beds}` : null,
      name ? `${tr("Nom", "Name")} : ${name}` : null,
      reference ? `Ref : ${reference}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  );
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`;

  const stepTitles = [
    tr("Quelle est la dimension de votre lit ?", "What is your bed size?"),
    tr("Que souhaitez-vous recevoir ?", "What would you like?"),
    tr("Où pouvons-nous vous répondre ?", "Where can we reach you?"),
  ];
  const stepHints = [
    tr("Plusieurs réponses possibles", "Several answers possible"),
    tr("Plusieurs réponses possibles", "Several answers possible"),
    tr("Un conseiller vous recontacte rapidement", "An advisor will get back to you shortly"),
  ];

  const inputCls =
    "w-full bg-white border border-[#e5dfd5] rounded-xl px-4 py-3.5 text-[15px] sm:text-sm font-sans text-[#161513] placeholder:text-[#161513]/35 outline-none focus:border-[#161513] focus:ring-4 focus:ring-[#161513]/5 transition";
  const labelCls = "text-[10px] font-sans uppercase tracking-widest text-[#161513]/60 font-semibold block";

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#161513] font-sans antialiased selection:bg-[#161513] selection:text-white pb-24 md:pb-20">
      <LuxuryMenuOverlay isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* HEADER — identique au reste du site */}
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

      <main className="max-w-[1300px] mx-auto px-4 sm:px-8 lg:px-12 pt-4 sm:pt-10">
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-12 items-start">
          {/* ============================================================ */}
          {/* LEFT — VISUAL & REASSURANCE                                   */}
          {/* ============================================================ */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-3xl bg-[#e7e0d4] aspect-[2/1] sm:aspect-[16/9] lg:aspect-[4/5]">
              <Image
                src="/demande-lit/lit-principale.jpg"
                alt={tr("Chambre habillée de linge de lit Kansotex", "Bedroom dressed in Kansotex bed linen")}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover object-[60%_45%] lg:object-[64%_center]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161513]/80 via-[#161513]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 text-[#faf8f5]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#faf8f5]/15 backdrop-blur-sm text-[9px] sm:text-[10px] uppercase tracking-[0.25em] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c5a059]" />
                  {tr("Linge de lit · Sur mesure", "Bed linen · Made to measure")}
                </div>
                <h1 className="mt-2 sm:mt-3 font-sans text-[22px] sm:text-3xl lg:text-4xl font-extrabold uppercase tracking-[-0.01em] leading-[1.02]">
                  {tr("Le linge parfait pour votre lit", "The perfect linen for your bed")}
                </h1>
                <p className="hidden sm:block mt-2 text-xs sm:text-sm text-[#faf8f5]/80 font-light leading-relaxed max-w-md">
                  {tr(
                    "Indiquez la dimension de votre lit, nous vous proposons les parures adaptées avec prix et disponibilités.",
                    "Tell us your bed size and we'll suggest matching sets with prices and availability."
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
            <div className="rounded-3xl bg-white border border-[#e5dfd5] shadow-sm overflow-hidden">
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
                  <p className="mt-6 font-termina text-[10px] uppercase tracking-[0.25em] text-[#c5a059]">
                    {tr("Demande reçue", "Request received")}
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-black uppercase tracking-tight">
                    {tr("Merci", "Thank you")} {name.split(" ")[0]}
                  </h2>
                  <p className="mt-3 text-sm text-[#161513]/65 font-light leading-relaxed max-w-md mx-auto">
                    {tr(
                      "Notre équipe vous recontacte par téléphone ou WhatsApp avec une proposition adaptée à votre lit.",
                      "Our team will contact you by phone or WhatsApp with a proposal tailored to your bed."
                    )}
                  </p>
                  {reference && reference !== "KTX-LIT" && (
                    <p className="mt-5 inline-block rounded-full border border-[#e5dfd5] bg-[#f8f6f0] px-4 py-1.5 font-mono text-xs text-[#161513]/70">
                      Ref · {reference}
                    </p>
                  )}
                  <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#161513] text-[#faf8f5] hover:bg-black text-[11px] font-bold uppercase tracking-wider transition"
                    >
                      <WhatsAppIcon />
                      {tr("Accélérer sur WhatsApp", "Continue on WhatsApp")}
                    </a>
                    <Link
                      href={`/${locale}/univers/linge-de-lit`}
                      className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-[#161513]/25 hover:border-[#161513] text-[11px] font-bold uppercase tracking-wider transition"
                    >
                      {tr("Voir la collection", "See the collection")}
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  {/* Progress */}
                  <div className="px-5 sm:px-8 pt-5 sm:pt-7">
                    <div className="flex items-center justify-between text-[11px] mb-2.5">
                      <span className="font-bold text-[#c5a059] uppercase tracking-wider">
                        {tr("Étape", "Step")} {step} / 3
                      </span>
                      <div className="flex gap-1.5" aria-hidden>
                        {[1, 2, 3].map((i) => (
                          <button
                            key={i}
                            type="button"
                            tabIndex={-1}
                            onClick={() => i < step && go(i)}
                            className={`h-1.5 rounded-full transition-all ${
                              i === step ? "w-8 bg-[#161513]" : i < step ? "w-4 bg-[#c5a059] cursor-pointer" : "w-4 bg-[#e5dfd5]"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="h-1 w-full bg-[#f1ece3] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-[#161513] via-[#c5a059] to-[#d4af37]"
                        initial={false}
                        animate={{ width: `${(step / 3) * 100}%` }}
                        transition={{ duration: 0.35, ease: "easeInOut" }}
                      />
                    </div>
                  </div>

                  <div className="px-5 sm:px-8 pt-6 sm:pt-8 pb-2 sm:min-h-[360px]">
                    <AnimatePresence mode="wait" custom={dir} initial={false}>
                      <motion.div
                        key={step}
                        custom={dir}
                        initial={{ opacity: 0, x: dir * 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: dir * -24 }}
                        transition={{ duration: 0.22 }}
                      >
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight leading-snug">{stepTitles[step - 1]}</h2>
                        <p className="mt-1 text-xs text-[#161513]/50">{stepHints[step - 1]}</p>

                        {/* STEP 1 — SIZES */}
                        {step === 1 && (
                          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label={stepTitles[0]}>
                            {BED_SIZES.map((b) => {
                              const on = sizes.includes(b.id);
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => toggle(sizes, setSizes, b.id)}
                                  className={`group flex items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${
                                    on
                                      ? "border-[#161513] bg-[#161513] text-[#faf8f5] shadow-md"
                                      : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                                  }`}
                                >
                                  <BedGlyph w={b.w} l={b.l} active={on} />
                                  <span className="flex-1">
                                    <span className="block text-[15px] font-semibold tracking-tight">{isEn ? b.labelEn : b.labelFr}</span>
                                    <span className={`block text-[11px] ${on ? "text-[#faf8f5]/60" : "text-[#161513]/45"}`}>
                                      {isEn ? b.hintEn : b.hintFr}
                                    </span>
                                  </span>
                                  <span
                                    className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                                      on ? "border-[#c5a059] bg-[#c5a059] text-[#161513]" : "border-[#d8d1c5]"
                                    }`}
                                  >
                                    {on && <Check />}
                                  </span>
                                </button>
                              );
                            })}
                            <div
                              className={`rounded-2xl border transition ${
                                otherOn ? "border-[#161513] bg-[#faf8f5]" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={otherOn}
                                onClick={() => setOtherOn((v) => !v)}
                                className="flex w-full items-center gap-3.5 px-4 py-3 text-left cursor-pointer"
                              >
                                <span className="flex h-9 w-8 items-center justify-center text-lg text-[#161513]/40">+</span>
                                <span className="flex-1">
                                  <span className="block text-[15px] font-semibold tracking-tight">{tr("Autre", "Other")}</span>
                                  <span className="block text-[11px] text-[#161513]/45">{tr("Dimension sur mesure", "Custom size")}</span>
                                </span>
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                    otherOn ? "border-[#c5a059] bg-[#c5a059] text-[#161513]" : "border-[#d8d1c5]"
                                  }`}
                                >
                                  {otherOn && <Check />}
                                </span>
                              </button>
                              {otherOn && (
                                <div className="px-4 pb-3.5">
                                  <input
                                    autoFocus
                                    value={otherSize}
                                    onChange={(e) => setOtherSize(e.target.value)}
                                    placeholder={tr("Ex : 120 × 190 cm, lit rond…", "e.g. 120 × 190 cm, round bed…")}
                                    className={inputCls}
                                    maxLength={80}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* STEP 2 — PRODUCTS / QTY / USAGE */}
                        {step === 2 && (
                          <div className="mt-6 space-y-7">
                            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label={stepTitles[1]}>
                              {PRODUCTS.map((p) => {
                                const on = products.includes(p.id);
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => toggle(products, setProducts, p.id)}
                                    className={`relative rounded-2xl border px-3.5 py-3 text-left transition cursor-pointer ${
                                      on ? "border-[#161513] bg-[#161513] text-[#faf8f5] shadow-md" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                                    } ${p.id === "parure" ? "col-span-2" : ""}`}
                                  >
                                    <span className="block pr-6 text-sm font-semibold leading-tight">{isEn ? p.en : p.fr}</span>
                                    <span className={`block mt-0.5 text-[11px] ${on ? "text-[#faf8f5]/60" : "text-[#161513]/45"}`}>
                                      {isEn ? p.subEn : p.subFr}
                                    </span>
                                    <span
                                      className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border ${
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
                                    className="h-10 w-10 rounded-lg text-lg hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                    disabled={beds <= 1}
                                    aria-label="-"
                                  >
                                    −
                                  </button>
                                  <span className="text-base font-semibold tabular-nums" aria-live="polite">
                                    {beds >= 20 ? "20+" : beds}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setBeds((b) => Math.min(20, b + 1))}
                                    className="h-10 w-10 rounded-lg text-lg hover:bg-[#f3eee5] disabled:opacity-30 cursor-pointer"
                                    disabled={beds >= 20}
                                    aria-label="+"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <span className={labelCls}>{tr("Pour", "For")}</span>
                                <div className="flex flex-wrap gap-2">
                                  {USAGES.map((u) => (
                                    <button
                                      key={u.id}
                                      type="button"
                                      aria-pressed={usage === u.id}
                                      onClick={() => setUsage(u.id)}
                                      className={`rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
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
                          </div>
                        )}

                        {/* STEP 3 — CONTACT */}
                        {step === 3 && (
                          <div className="mt-6 space-y-4">
                            {/* Recap chips */}
                            <div className="flex flex-wrap gap-1.5">
                              {[...sizeLabels, ...productLabels.map((p) => p), `${beds} ${tr(beds > 1 ? "lits" : "lit", beds > 1 ? "beds" : "bed")}`].map((c) => (
                                <span key={c} className="rounded-full bg-[#f3eee5] px-3 py-1 text-[11px] text-[#161513]/70">
                                  {c}
                                </span>
                              ))}
                              <button type="button" onClick={() => go(1)} className="px-2 py-1 text-[11px] underline underline-offset-4 text-[#161513]/50 hover:text-[#161513] cursor-pointer">
                                {tr("Modifier", "Edit")}
                              </button>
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
                                  placeholder={tr("Couleur, matière (satin, percale, lin), budget…", "Colour, fabric (sateen, percale, linen), budget…")}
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
                        className="px-5 sm:px-8"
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
                  <div className="px-5 sm:px-8 py-5 sm:py-6 mt-4 border-t border-[#efe9df] bg-[#fcfbf8] flex items-center gap-3">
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
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className={`h-12 flex-1 rounded-full text-xs font-bold uppercase tracking-[0.15em] transition shadow-md hover:scale-[1.01] disabled:opacity-60 disabled:hover:scale-100 cursor-pointer ${
                        step === 3
                          ? "bg-gradient-to-r from-[#161513] to-[#2b2925] text-[#d4af37] hover:text-white"
                          : "bg-[#161513] text-[#faf8f5] hover:bg-black"
                      }`}
                    >
                      {status === "sending" ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          {tr("Envoi…", "Sending…")}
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
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-7">
            <div>
              <p className="font-termina text-[10px] uppercase tracking-[0.25em] text-[#c5a059]">
                {tr("Dans le détail", "In detail")}
              </p>
              <h2 id="details-title" className="mt-2 text-xl sm:text-3xl font-extrabold uppercase tracking-[-0.01em]">
                {tr("La douceur se voit", "Softness you can see")}
              </h2>
            </div>
            <p className="hidden md:block max-w-sm text-sm text-[#161513]/60 font-light leading-relaxed">
              {tr(
                "Taies, housse de couette et drap housse coordonnés, pensés pour habiller votre lit à la bonne dimension.",
                "Coordinated pillowcases, duvet cover and fitted sheet, made to dress your bed at the right size."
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
                  <span className="block mt-0.5 text-[11px] text-[#faf8f5]/75">{isEn ? d.subEn : d.subFr}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-8 sm:mt-10 flex justify-center">
            <button
              type="button"
              onClick={scrollToCard}
              className="px-8 h-12 rounded-full bg-[#161513] text-[#faf8f5] hover:bg-black text-xs font-bold uppercase tracking-[0.15em] transition shadow-md hover:scale-[1.01] cursor-pointer"
            >
              {status === "sent" ? tr("Demande envoyée ✓", "Request sent ✓") : tr("Choisir ma dimension", "Choose my size")}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
