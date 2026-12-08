"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// =============================================================================
// Kansotex admin — design tokens & primitives
// Charte: cream #f8f6f0 · ink #161513 · gold #c5a059 · line #e5dfd5
// Termina only for accent-free titles and digits (the font has no accents, %, +).
// =============================================================================

export const C = {
  ink: "#161513",
  gold: "#c5a059",
  goldSoft: "#efe4cc",
  cream: "#f8f6f0",
  line: "#e5dfd5",
  lineSoft: "#efe9df",
  muted: "rgba(22,21,19,0.55)",
};

export const nf = new Intl.NumberFormat("fr-FR");
export const fmt = (n: number, digits = 0) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n || 0);

export function timeAgo(isoString: string | null | undefined): string {
  if (!isoString) return "—";
  const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
  if (diff < 45) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.round(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.round(diff / 3600)} h`;
  if (diff < 86400 * 7) return `il y a ${Math.round(diff / 86400)} j`;
  return new Date(isoString).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Casablanca" });
}

export function dateTime(isoString: string | null | undefined): string {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Casablanca",
  });
}

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

// ---------------------------------------------------------------------------
// Layout primitives
// ---------------------------------------------------------------------------

export function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
  padded = true,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`rounded-2xl border border-[#e5dfd5] bg-white shadow-[0_1px_0_rgba(22,21,19,0.03)] ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-[#efe9df]">
          <div className="min-w-0">
            {title && <h3 className="text-[13px] font-semibold text-[#161513] truncate">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-[11px] text-[#161513]/50">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function PageTitle({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">{eyebrow}</p>}
        <h1 className="mt-1 font-termina text-[18px] sm:text-[22px] uppercase leading-tight text-[#161513]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Delta({ now, prev, suffix = "" }: { now: number; prev: number; suffix?: string }) {
  if (!prev && !now) return <span className="text-[11px] text-[#161513]/40">—</span>;
  if (!prev) return <span className="text-[11px] font-medium text-[#2f6b3f]">nouveau</span>;
  const pct = ((now - prev) / prev) * 100;
  const up = pct >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${up ? "text-[#2f6b3f]" : "text-[#a3402a]"}`}>
      <svg viewBox="0 0 10 10" className={`h-2.5 w-2.5 ${up ? "" : "rotate-180"}`} aria-hidden>
        <path d="M5 1 L9 7 H1 Z" fill="currentColor" />
      </svg>
      {fmt(Math.abs(pct), Math.abs(pct) < 10 ? 1 : 0)} %{suffix}
    </span>
  );
}

export function KpiTile({
  label,
  value,
  unit,
  hint,
  delta,
  accent = false,
  spark,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: ReactNode;
  delta?: ReactNode;
  accent?: boolean;
  spark?: number[];
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${
        accent ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]"
      }`}
    >
      <p className={`text-[11px] font-medium ${accent ? "text-[#faf8f5]/60" : "text-[#161513]/55"}`}>{label}</p>
      <p className="mt-2 flex items-baseline gap-1">
        <span className="font-termina text-[22px] sm:text-[26px] leading-none tabular-nums">{value}</span>
        {unit && <span className={`text-sm font-semibold ${accent ? "text-[#c5a059]" : "text-[#161513]/45"}`}>{unit}</span>}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-h-[16px]">
        {delta}
        {hint && <span className={`text-[11px] ${accent ? "text-[#faf8f5]/50" : "text-[#161513]/40"}`}>{hint}</span>}
      </div>
      {spark && spark.length > 1 && <Sparkline values={spark} color={accent ? "#c5a059" : "#161513"} />}
    </div>
  );
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const w = 120;
  const h = 32;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / max) * (h - 4) - 2}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="absolute right-3 top-3 hidden h-8 w-[90px] opacity-70 sm:block" aria-hidden preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  size = "md",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex rounded-full border border-[#e5dfd5] bg-white p-1" role="tablist">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full font-medium transition cursor-pointer ${size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs"} ${
            o.value === value ? "bg-[#161513] text-[#faf8f5]" : "text-[#161513]/60 hover:text-[#161513]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "ghost",
  href,
  disabled,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "gold";
  href?: string;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full px-4 h-9 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
    variant === "primary"
      ? "bg-[#161513] text-[#faf8f5] hover:bg-black"
      : variant === "gold"
      ? "bg-[#c5a059] text-[#161513] hover:bg-[#b8924d]"
      : "border border-[#e5dfd5] bg-white text-[#161513] hover:border-[#161513]/40"
  } ${className}`;
  if (href)
    return (
      <a href={href} className={cls} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
        {children}
      </a>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#e5dfd5] bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f3eee5] text-[#c5a059]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M3 12h4l3 8 4-16 3 8h4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-[#161513]">{title}</p>
      {children && <div className="mt-1 max-w-md text-xs leading-relaxed text-[#161513]/55">{children}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-[#efe9df] ${className}`} />;
}

// ---------------------------------------------------------------------------
// Lead status & type (status colours are reserved and always come with a label)
// ---------------------------------------------------------------------------

export const STATUS_META: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  NEW: { label: "Nouvelle", dot: "#c5a059", bg: "#f6eedc", text: "#7a5a1c" },
  CONTACTED: { label: "Contactée", dot: "#3d6b8c", bg: "#e6eef4", text: "#2c5068" },
  QUOTED: { label: "Devis envoyé", dot: "#6d5aa8", bg: "#eeeaf7", text: "#4d3d83" },
  WON: { label: "Gagnée", dot: "#2f7a45", bg: "#e4f1e7", text: "#22593a" },
  LOST: { label: "Perdue", dot: "#8a857c", bg: "#efede9", text: "#5d5952" },
  SPAM: { label: "Spam", dot: "#b4442a", bg: "#f7e6e1", text: "#8a3220" },
};

export const TYPE_META: Record<string, { label: string; short: string }> = {
  DEMANDE_LIT: { label: "Devis · Linge de lit", short: "Devis lit" },
  DEVIS: { label: "Devis", short: "Devis" },
  CONTACT: { label: "Contact", short: "Contact" },
  NEWSLETTER: { label: "Newsletter", short: "News" },
};

export function StatusPill({ status }: { status: string }) {
  const m = STATUS_META[status] || STATUS_META.NEW;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap" style={{ background: m.bg, color: m.text }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
      {m.label}
    </span>
  );
}

export function SourceBadge({ source }: { source: string | null | undefined }) {
  const s = (source || "direct").toLowerCase();
  const label =
    s === "facebook" || s === "fb" ? "Facebook" : s === "instagram" || s === "ig" ? "Instagram" : s === "google" ? "Google" : s === "direct" ? "Direct" : s;
  return (
    <span className="inline-flex items-center rounded-md border border-[#e5dfd5] bg-[#faf8f5] px-1.5 py-0.5 text-[10px] font-medium text-[#161513]/70 whitespace-nowrap">
      {label}
    </span>
  );
}

export function countryName(code: string | null | undefined): string {
  if (!code || code === "??") return "Inconnu";
  try {
    return new Intl.DisplayNames(["fr"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

export function deviceLabel(d: string | null | undefined) {
  return d === "mobile" ? "Mobile" : d === "tablet" ? "Tablette" : d === "desktop" ? "Ordinateur" : "Inconnu";
}

export function eventLabel(type: string): string {
  return (
    {
      page_view: "Page vue",
      form_step: "Étape du formulaire",
      lead: "Demande envoyée",
      order: "Commande passée",
      whatsapp: "Clic WhatsApp",
      call: "Clic appel",
      click: "Clic",
    } as Record<string, string>
  )[type] || type;
}

export function prettyPath(path: string): string {
  try {
    const p = path.startsWith("http") ? new URL(path).pathname : path.split("?")[0];
    return p.replace(/^\/(fr|en)(?=\/|$)/, "") || "/";
  } catch {
    return path;
  }
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const ORDER_STATUS_META: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  NEW: { label: "À confirmer", dot: "#c5a059", bg: "#f6eedc", text: "#7a5a1c" },
  CONFIRMED: { label: "Confirmée", dot: "#3d6b8c", bg: "#e6eef4", text: "#2c5068" },
  PAID: { label: "Payée", dot: "#2f7a45", bg: "#e4f1e7", text: "#22593a" },
  SHIPPED: { label: "Expédiée", dot: "#6d5aa8", bg: "#eeeaf7", text: "#4d3d83" },
  DELIVERED: { label: "Livrée", dot: "#161513", bg: "#ecebe8", text: "#161513" },
  CANCELLED: { label: "Annulée", dot: "#b4442a", bg: "#f7e6e1", text: "#8a3220" },
};

export function OrderStatusPill({ status }: { status: string }) {
  const m = ORDER_STATUS_META[status] || ORDER_STATUS_META.NEW;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap" style={{ background: m.bg, color: m.text }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
      {m.label}
    </span>
  );
}

export const money = (n: number, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n || 0);

export const PAYMENT_LABEL: Record<string, string> = {
  transfer: "Virement bancaire",
  cod: "Paiement à la livraison",
  pro_invoice: "Facture pro (30 j)",
  card: "Carte bancaire",
};

/** Visitor's local time from its IANA timezone. */
export function localTime(timezone: string | null | undefined, at?: string): string | null {
  if (!timezone) return null;
  try {
    return new Date(at || Date.now()).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: timezone });
  } catch {
    return null;
  }
}

const MA_REGIONS: Record<string, string> = {
  "01": "Tanger-Tétouan-Al Hoceïma",
  "02": "L'Oriental",
  "03": "Fès-Meknès",
  "04": "Rabat-Salé-Kénitra",
  "05": "Béni Mellal-Khénifra",
  "06": "Casablanca-Settat",
  "07": "Marrakech-Safi",
  "08": "Drâa-Tafilalet",
  "09": "Souss-Massa",
  "10": "Guelmim-Oued Noun",
  "11": "Laâyoune-Sakia El Hamra",
  "12": "Dakhla-Oued Ed-Dahab",
};

export function regionName(country: string | null | undefined, code: string | null | undefined): string | null {
  if (!code) return null;
  if (country === "MA") return MA_REGIONS[code.padStart(2, "0")] || code;
  return code;
}
