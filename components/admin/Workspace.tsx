"use client";

// Command Center workspace layer: statistics, progress, tasks, AI copilot and
// tools by work profile. All figures come from /api/admin/insights (live data).

import { useMemo, useState } from "react";
import type { Insights, Profile, Recommendation, Task } from "@/lib/adminInsights";
import { useApi } from "./useApi";
import { AreaChart, BarChart, BarList } from "./charts";
import { Card, fmt, PageTitle, Skeleton, STATUS_META, timeAgo } from "./ui";
import { Drawer, send, useMoney, useToast } from "./kit";
import type { Section } from "./types";

type InsightsRes = { insights: Insights };

export const PROFILE_META: Record<Profile, { label: string; hint: string; sections: Section[] | "all" }> = {
  direction: { label: "Direction", hint: "Vue complète, pilotage et objectifs", sections: "all" },
  commercial: { label: "Commercial", hint: "Devis, clients, relances", sections: ["overview", "stats", "live", "leads", "workshop", "orders", "customers", "promos", "packaging", "account"] },
  atelier: { label: "Atelier & stock", hint: "Chantiers, stocks, catalogue", sections: ["overview", "stats", "workshop", "catalog", "stock", "packaging", "collections", "orders", "account"] },
  finance: {
    label: "Comptabilité",
    hint: "Factures, paiements, charges",
    sections: ["overview", "stats", "orders", "customers", "finance-revenue", "finance-invoices", "finance-payments", "finance-expenses", "settings", "account"],
  },
  marketing: { label: "Marketing & site", hint: "Visiteurs, SEO, contenu", sections: ["overview", "stats", "live", "visitors", "google", "leads", "customers", "promos", "content", "seo", "agency", "account"] },
};

/** Tools shown first on the dashboard, per profile */
const TOOLS: Record<Profile, { label: string; hint: string; section: Section }[]> = {
  direction: [
    { label: "Statistiques", hint: "santé de l'activité", section: "stats" },
    { label: "Demandes de devis", hint: "à rappeler", section: "leads" },
    { label: "Revenus", hint: "CA & marge", section: "finance-revenue" },
    { label: "Stocks", hint: "seuils & ruptures", section: "stock" },
  ],
  commercial: [
    { label: "Demandes de devis", hint: "rappeler sous 24 h", section: "leads" },
    { label: "Clients & B2B", hint: "fiches & historique", section: "customers" },
    { label: "Chantiers", hint: "devis B2B", section: "workshop" },
    { label: "Promotions", hint: "codes remise", section: "promos" },
  ],
  atelier: [
    { label: "Stocks & rouleaux", hint: "réception, inventaire", section: "stock" },
    { label: "Chantiers", hint: "confection en cours", section: "workshop" },
    { label: "Packaging studio", hint: "cartons, BL, colisage", section: "packaging" },
    { label: "Commandes", hint: "à préparer", section: "orders" },
  ],
  finance: [
    { label: "Factures", hint: "émettre & imprimer", section: "finance-invoices" },
    { label: "Paiements", hint: "encaissements", section: "finance-payments" },
    { label: "Charges", hint: "dépenses du mois", section: "finance-expenses" },
    { label: "Paramètres", hint: "ICE, IF, RIB", section: "settings" },
  ],
  marketing: [
    { label: "Visiteurs", hint: "parcours & sources", section: "visitors" },
    { label: "En direct", hint: "qui est sur le site", section: "live" },
    { label: "SEO", hint: "mots-clés", section: "seo" },
    { label: "Contenu & blog", hint: "articles", section: "content" },
  ],
};

const AREA_LABEL: Record<Recommendation["area"], string> = {
  devis: "Phase devis",
  ecommerce: "E-commerce",
  stock: "Stock",
  catalogue: "Catalogue",
  finance: "Finances",
  administration: "Administration",
  marketing: "Marketing",
};
const HORIZON: Record<Recommendation["horizon"], string> = { today: "Aujourd'hui", week: "Cette semaine", month: "Ce mois-ci" };
const SEVERITY: Record<Recommendation["severity"], { label: string; cls: string }> = {
  critical: { label: "Urgent", cls: "bg-[#f7e6e1] text-[#8a3220]" },
  high: { label: "Important", cls: "bg-[#f6eedc] text-[#7a5a1c]" },
  normal: { label: "À planifier", cls: "bg-[#efede9] text-[#5d5952]" },
};
const dueFor = (h: Recommendation["horizon"]) => {
  const d = new Date();
  d.setDate(d.getDate() + (h === "today" ? 0 : h === "week" ? 7 : 30));
  return d.toISOString().slice(0, 10);
};

// ---------------------------------------------------------------------------
// Progress primitives
// ---------------------------------------------------------------------------

const toneOf = (v: number) => (v >= 75 ? "#2f7a45" : v >= 45 ? "#c5a059" : "#b4442a");

export function Ring({ value, size = 92, stroke = 8, label, dark = false }: { value: number; size?: number; stroke?: number; label?: string; dark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgba(255,255,255,0.1)" : "#efe9df"} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={dark ? "#c5a059" : toneOf(v)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-termina text-[20px] leading-none tabular-nums">{v}</span>
        {label && <span className={`mt-1 text-[8px] font-semibold uppercase tracking-[0.2em] ${dark ? "text-white/45" : "text-[#161513]/40"}`}>{label}</span>}
      </span>
    </div>
  );
}

export function ProgressRow({ label, value, detail, onClick }: { label: string; value: number; detail?: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  const empty = !!detail && /^0\s*\/\s*0$/.test(detail.trim());
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} className={`block w-full text-left ${onClick ? "group cursor-pointer" : ""}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[12px] font-medium text-[#161513]/75 group-hover:text-[#161513]">{label}</span>
        <span className="shrink-0 text-[11px] tabular-nums text-[#161513]/45">
          {detail && <span className="mr-2">{detail}</span>}
          <b className="font-semibold text-[#161513]">{empty ? "—" : `${value} %`}</b>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#efe9df]">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: empty ? "0%" : `${Math.max(2, value)}%`, background: toneOf(value) }} />
      </div>
    </Tag>
  );
}

// ---------------------------------------------------------------------------
// Section pulse — a compact progress strip on top of each working page
// ---------------------------------------------------------------------------

export function SectionPulse({ section, onGo }: { section: Section; onGo: (s: Section) => void }) {
  const { data } = useApi<InsightsRes>(section === "overview" || section === "stats" ? null : "/api/admin/insights", { refreshMs: 120_000 });
  const i = data?.insights;
  if (!i) return null;
  const p = i.progress;
  const items: { label: string; value: number; detail: string }[] =
    section === "leads"
      ? [p.leadsHandled, p.quoteRate, p.winRate]
      : section === "stock"
        ? [p.stock, p.catalog]
        : section === "catalog" || section === "collections"
          ? [p.catalog, p.stock]
          : section.startsWith("finance-")
            ? [p.invoiced, p.cashed, p.legal]
            : section === "settings"
              ? [p.legal]
              : section === "orders" || section === "customers" || section === "promos"
                ? [p.invoiced, p.cashed]
                : section === "workshop"
                  ? [p.quoteRate, p.winRate, p.stock]
                  : [];
  if (!items.length) return null;
  const alert =
    section === "leads" && i.devis.overdue
      ? `${i.devis.overdue} demande(s) attendent depuis plus de 24 h`
      : section === "stock" && i.catalog.out
        ? `${i.catalog.out} référence(s) en rupture`
        : section === "settings" && i.legalMissing.length
          ? `${i.legalMissing.length} champ(s) légal(aux) manquant(s)`
          : null;
  return (
    <div className="mb-5 grid gap-3 rounded-2xl border border-[#e5dfd5] bg-white px-5 py-4 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
      {items.map((x) => (
        <ProgressRow key={x.label} {...x} />
      ))}
      {alert && (
        <button type="button" onClick={() => onGo("stats")} className="flex items-center gap-2 self-center rounded-xl bg-[#f7e6e1] px-3 py-2 text-left text-[11px] font-semibold text-[#8a3220] cursor-pointer">
          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#b4442a]" />
          {alert}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tools by profile (dashboard)
// ---------------------------------------------------------------------------

export function RoleTools({ profile, onGo, onTasks, onCopilot }: { profile: Profile; onGo: (s: Section) => void; onTasks: () => void; onCopilot: () => void }) {
  const { data } = useApi<InsightsRes>("/api/admin/insights", { refreshMs: 120_000 });
  const i = data?.insights;
  const meta = PROFILE_META[profile];
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
      <button
        type="button"
        onClick={onCopilot}
        className="group relative flex items-center gap-5 overflow-hidden rounded-2xl bg-[#161513] p-5 text-left text-[#faf8f5] cursor-pointer"
      >
        <span className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border border-[#c5a059]/20" />
        {i ? <Ring value={i.health} dark label="santé" /> : <Skeleton className="h-[92px] w-[92px] rounded-full opacity-20" />}
        <span className="relative min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Copilote · {meta.label}</span>
          <span className="mt-1.5 block text-[15px] font-medium leading-snug">
            {i ? (i.health >= 75 ? "L'activité est bien tenue." : i.health >= 45 ? "Quelques points à reprendre." : "Plusieurs urgences à traiter.") : "Analyse en cours…"}
          </span>
          <span className="mt-1 block text-[11px] text-white/50 group-hover:text-white/75">Voir le plan d&apos;action →</span>
        </span>
      </button>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TOOLS[profile].map((t) => (
          <button
            key={t.section}
            type="button"
            onClick={() => onGo(t.section)}
            className="group rounded-2xl border border-[#e5dfd5] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-[#c5a059]/60 hover:shadow-[0_18px_36px_-26px_rgba(22,21,19,0.45)] cursor-pointer"
          >
            <span className="flex items-center justify-between text-[13px] font-semibold">
              {t.label}
              <span className="text-[#c5a059] opacity-0 transition group-hover:opacity-100">→</span>
            </span>
            <span className="mt-1 block text-[11px] text-[#161513]/45">{t.hint}</span>
          </button>
        ))}
        <button type="button" onClick={onTasks} className="col-span-2 flex items-center justify-between rounded-2xl border border-dashed border-[#d8d1c5] px-4 py-3 text-left text-[12px] text-[#161513]/60 hover:border-[#161513]/40 hover:text-[#161513] cursor-pointer sm:col-span-4">
          <span>
            <b className="font-semibold text-[#161513]">{i ? i.team.openTasks : "…"}</b> tâche(s) ouverte(s)
            {i && i.team.lateTasks > 0 && <span className="ml-2 text-[#b4442a]">· {i.team.lateTasks} en retard</span>}
          </span>
          <span className="text-[11px] font-semibold text-[#9a7633]">Ouvrir la liste →</span>
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Statistics page
// ---------------------------------------------------------------------------

export function StatsPanel({ onGo }: { onGo: (s: Section) => void }) {
  const { data, loading, error } = useApi<InsightsRes>("/api/admin/insights", { refreshMs: 120_000 });
  const { fmt: money, convert } = useMoney();
  const i = data?.insights;

  const revenueEur = useMemo(
    () => (i ? Object.entries(i.ecommerce.revenueByCurrency).reduce((t, [cur, n]) => t + convert(n, cur) / (convert(1, "EUR") || 1), 0) : 0),
    [i, convert]
  );

  if (!i)
    return (
      <div className="space-y-5">
        <PageTitle title="Statistiques" eyebrow="Toute l'activité, en un coup d'œil" />
        {error && !loading ? <p className="text-sm text-[#8a3220]">{error}</p> : <Skeleton className="h-[420px]" />}
      </div>
    );

  const p = i.progress;
  const progressLinks: [keyof typeof p, Section][] = [
    ["leadsHandled", "leads"],
    ["quoteRate", "leads"],
    ["winRate", "leads"],
    ["catalog", "catalog"],
    ["stock", "stock"],
    ["invoiced", "finance-invoices"],
    ["cashed", "finance-payments"],
    ["legal", "settings"],
    ["tasks", "overview"],
  ];

  return (
    <div className="space-y-5">
      <PageTitle title="Statistiques" eyebrow={`Toute l'activité · mis à jour ${timeAgo(i.generatedAt)}`} />

      {/* Health + progress */}
      <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-2xl bg-[#161513] p-6 text-[#faf8f5]">
          <span className="pointer-events-none absolute -right-20 -bottom-20 h-56 w-56 rounded-full border border-[#c5a059]/15" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Indice de santé</p>
          <div className="mt-5 flex items-center gap-5">
            <Ring value={i.health} size={112} stroke={9} dark label="/ 100" />
            <div className="space-y-2 text-[12px] text-white/65">
              <p>
                <b className="text-white">{i.devis.total}</b> demandes de devis
              </p>
              <p>
                <b className="text-white">{i.ecommerce.orders}</b> commandes réelles
              </p>
              <p>
                <b className="text-white">{i.catalog.active}</b> produits actifs
              </p>
              <p>
                <b className="text-white">{i.team.openTasks}</b> tâches ouvertes
              </p>
            </div>
          </div>
          <p className="mt-5 text-[11px] leading-relaxed text-white/45">Moyenne pondérée : demandes traitées, identité légale, fiches produit, stock et facturation.</p>
        </div>
        <Card title="Progression" subtitle="Cliquez une ligne pour ouvrir la page concernée">
          <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {progressLinks.map(([k, s]) => (
              <ProgressRow key={k} {...p[k]} onClick={() => onGo(s)} />
            ))}
          </div>
        </Card>
      </div>

      {/* Phase devis */}
      <SectionTitle label="Phase devis" hint="demande-lit & formulaires · sans prix ni checkout" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Demandes" value={fmt(i.devis.total)} hint={`${i.devis.new} nouvelle(s)`} />
        <Kpi label="En retard > 24 h" value={fmt(i.devis.overdue)} hint="à rappeler" tone={i.devis.overdue ? "red" : undefined} />
        <Kpi label="Lits demandés" value={fmt(i.devis.bedsTotal)} hint="cumul des demandes" />
        <Kpi label="Conversion 30 j" value={`${fmt(i.devis.conversion, 1)} %`} hint={`${fmt(i.devis.visitors30)} visiteurs`} />
        <Kpi label="Devis gagnés" value={`${p.winRate.value} %`} hint={p.winRate.detail} tone="gold" />
      </div>
      <div className="grid gap-3 xl:grid-cols-3">
        <Card title="Demandes par jour" subtitle="30 derniers jours" className="xl:col-span-2">
          <AreaChart data={i.devis.series.map((s) => ({ date: s.date, value: s.leads }))} label="Demandes" height={200} />
          <p className="mb-1 mt-4 text-[11px] font-semibold text-[#161513]/60">Visiteurs</p>
          <BarChart data={i.devis.series.map((s) => ({ date: s.date, value: s.visitors }))} label="Visiteurs" height={80} />
        </Card>
        <Card title="Pipeline des devis" subtitle="Où en est chaque demande">
          <div className="space-y-3">
            {i.devis.byStatus.map((s) => {
              const m = STATUS_META[s.name];
              const w = i.devis.total ? Math.round((s.value / i.devis.total) * 100) : 0;
              return (
                <button key={s.name} type="button" onClick={() => onGo("leads")} className="block w-full text-left cursor-pointer">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: m?.dot }} />
                      {m?.label || s.name}
                    </span>
                    <b className="tabular-nums">{s.value}</b>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f3eee5]">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(w, s.value ? 4 : 0)}%`, background: m?.dot }} />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Articles demandés">
          <BarList items={i.devis.productsWanted} />
        </Card>
        <Card title="Dimensions">
          <BarList items={i.devis.sizesWanted} />
        </Card>
        <Card title="Villes">
          <BarList items={i.devis.cities} />
        </Card>
        <Card title="Usage & source">
          <BarList items={[...i.devis.usages, ...i.devis.sources.map((s) => ({ name: `Source · ${s.name}`, value: s.value }))]} />
        </Card>
      </div>

      {/* Phase e-commerce */}
      <SectionTitle label="Phase e-commerce" hint="prix affichés · panier · paiement" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Chiffre d'affaires" value={money(revenueEur, "EUR", { compact: true })} hint="commandes réelles" tone="gold" />
        <Kpi label="Commandes" value={fmt(i.ecommerce.orders)} hint={`${i.ecommerce.b2b} B2B · ${i.ecommerce.b2c} B2C`} />
        <Kpi label="À traiter" value={fmt(i.ecommerce.pending)} hint="site + espace pro" />
        <Kpi label="À facturer" value={fmt(i.ecommerce.toInvoice)} hint={p.invoiced.detail + " facturées"} />
        <Kpi label="Démo masquées" value={fmt(i.ecommerce.testHidden)} hint="hors chiffres" />
      </div>

      {/* Catalogue & stock */}
      <SectionTitle label="Atelier & stock" hint="catalogue, références, métrage" />
      <div className="grid gap-3 xl:grid-cols-3">
        <div className="grid grid-cols-2 gap-3 xl:col-span-2">
          <Kpi label="Produits actifs" value={`${i.catalog.active} / ${i.catalog.total}`} hint={`${i.catalog.categories} collection(s)`} />
          <Kpi label="Références" value={fmt(i.catalog.variants)} hint={`${i.catalog.low} sous le seuil · ${i.catalog.out} en rupture`} tone={i.catalog.out ? "red" : undefined} />
          <Kpi label="Métrage" value={`${fmt(Math.round(i.catalog.meters))} m`} hint="tissus au mètre" />
          <Kpi label="Pièces" value={fmt(i.catalog.units)} hint="linge & confection" />
        </div>
        <Card title="Fiches à compléter" subtitle={`${p.catalog.value} % complètes`}>
          <BarList
            items={[
              { name: "Sans photo", value: i.catalog.missing.image },
              { name: "Sans description", value: i.catalog.missing.description },
              { name: "Sans prix", value: i.catalog.missing.price },
              { name: "Sans variante", value: i.catalog.missing.variants },
            ]}
            empty="Toutes les fiches sont complètes"
          />
        </Card>
      </div>

      {/* Team */}
      <SectionTitle label="Équipe & comptes" hint="administration" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Administrateurs" value={fmt(i.team.admins)} />
        <Kpi label="Partenaires pro" value={fmt(i.team.pros)} hint="architectes & hôtellerie" />
        <Kpi label="Clients inscrits" value={fmt(i.team.customers)} />
        <Kpi label="Factures émises" value={fmt(i.finance.invoices)} hint={`${i.finance.unpaidInvoices} non payée(s)`} />
      </div>
    </div>
  );
}

function SectionTitle({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="flex items-center gap-3 pt-3">
      <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">{label}</span>
      <span className="hidden whitespace-nowrap text-[11px] text-[#161513]/40 sm:inline">{hint}</span>
      <span className="h-px flex-1 bg-[#e5dfd5]" />
    </div>
  );
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "gold" | "red" }) {
  return (
    <div className={`rounded-2xl border bg-white p-4 sm:p-5 ${tone === "red" ? "border-[#e8c6bc]" : tone === "gold" ? "border-[#e6d3ab]" : "border-[#e5dfd5]"}`}>
      <p className="text-[11px] font-medium text-[#161513]/55">{label}</p>
      <p className={`mt-2 truncate font-termina text-[20px] leading-none tabular-nums sm:text-[22px] ${tone === "red" ? "text-[#8a3220]" : ""}`}>{value}</p>
      {hint && <p className="mt-2 truncate text-[11px] text-[#161513]/45">{hint}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tasks drawer (top-right icon)
// ---------------------------------------------------------------------------

const PRIORITY: Record<Task["priority"], { label: string; dot: string }> = {
  high: { label: "Haute", dot: "#b4442a" },
  normal: { label: "Normale", dot: "#c5a059" },
  low: { label: "Basse", dot: "#8a857c" },
};

export function useTasks() {
  return useApi<{ tasks: Task[] }>("/api/admin/tasks", { refreshMs: 90_000 });
}

export function TasksDrawer({
  open,
  onClose,
  profile,
  tasks,
  setTasks,
  onGo,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  tasks: Task[];
  setTasks: (t: Task[]) => void;
  onGo: (s: Section) => void;
}) {
  const toast = useToast();
  const [filter, setFilter] = useState<"mine" | "all" | "done">("mine");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");
  const [who, setWho] = useState<Profile | "all">(profile);
  const today = new Date().toISOString().slice(0, 10);

  const list = tasks
    .filter((t) => (filter === "done" ? t.done : !t.done && (filter === "all" || t.profile === "all" || t.profile === profile)))
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || ["high", "normal", "low"].indexOf(a.priority) - ["high", "normal", "low"].indexOf(b.priority));
  const doneCount = tasks.filter((t) => t.done).length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const add = async () => {
    if (!title.trim()) return;
    const r = await send<{ tasks: Task[] }>("/api/admin/tasks", "POST", { title, due: due || null, priority, profile: who });
    if (!r.success) return toast(r.error || "Erreur", "error");
    setTasks(r.tasks);
    setTitle("");
    setDue("");
    setPriority("normal");
  };
  const patch = async (id: string, body: Partial<Task>) => {
    const r = await send<{ tasks: Task[] }>("/api/admin/tasks", "PATCH", { id, ...body });
    if (r.success) setTasks(r.tasks);
    else toast(r.error || "Erreur", "error");
  };
  const remove = async (id: string) => {
    const res = await fetch(`/api/admin/tasks?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const r = await res.json().catch(() => ({ success: false }));
    if (r.success) setTasks(r.tasks);
  };

  return (
    <Drawer open={open} onClose={onClose} eyebrow="Organisation de l'équipe" title="Tâches">
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#161513] p-4 text-[#faf8f5]">
          <div className="flex items-center justify-between text-[12px]">
            <span>
              <b>{doneCount}</b> / {tasks.length} terminées
            </span>
            <span className="font-semibold text-[#c5a059]">{progress} %</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#c5a059] transition-all duration-700" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-[#e5dfd5] bg-[#fcfbf8] p-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Nouvelle tâche… ex. Rappeler Dar Almajula"
            className="w-full rounded-xl border border-[#e5dfd5] bg-white px-3 py-2.5 text-[13px] outline-none focus:border-[#161513]/40"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} className="rounded-lg border border-[#e5dfd5] bg-white px-2 py-1.5 text-[12px]" aria-label="Échéance" />
            <select value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])} className="rounded-lg border border-[#e5dfd5] bg-white px-2 py-1.5 text-[12px]" aria-label="Priorité">
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <select value={who} onChange={(e) => setWho(e.target.value as Profile | "all")} className="rounded-lg border border-[#e5dfd5] bg-white px-2 py-1.5 text-[12px]" aria-label="Pour">
              <option value="all">Toute l&apos;équipe</option>
              {Object.entries(PROFILE_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <button type="button" onClick={add} disabled={!title.trim()} className="ml-auto rounded-full bg-[#161513] px-4 py-1.5 text-[12px] font-semibold text-[#faf8f5] disabled:opacity-40 cursor-pointer">
              Ajouter
            </button>
          </div>
        </div>

        <div className="flex gap-1 rounded-full bg-[#f3eee5] p-0.5">
          {(
            [
              ["mine", `Pour moi · ${PROFILE_META[profile].label}`],
              ["all", "Toutes"],
              ["done", "Terminées"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={`flex-1 rounded-full px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${filter === k ? "bg-[#161513] text-[#faf8f5]" : "text-[#161513]/55"}`}>
              {l}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-[#161513]/45">{filter === "done" ? "Aucune tâche terminée." : "Rien à faire ici. Demandez un plan au copilote ✦"}</p>
        ) : (
          <ul className="space-y-2">
            {list.map((t) => {
              const late = !t.done && t.due && t.due < today;
              return (
                <li key={t.id} className="group flex items-start gap-3 rounded-xl border border-[#efe9df] bg-white p-3">
                  <button
                    type="button"
                    onClick={() => patch(t.id, { done: !t.done })}
                    aria-label={t.done ? "Rouvrir" : "Terminer"}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${t.done ? "border-[#2f7a45] bg-[#2f7a45] text-white" : "border-[#d8d1c5] hover:border-[#161513]"}`}
                  >
                    {t.done && (
                      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="m5 12 5 5L20 7" />
                      </svg>
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[13px] leading-snug ${t.done ? "text-[#161513]/40 line-through" : "font-medium"}`}>{t.title}</p>
                    {t.note && <p className="mt-0.5 line-clamp-2 text-[11px] text-[#161513]/50">{t.note}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#161513]/50">
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: PRIORITY[t.priority].dot }} />
                        {PRIORITY[t.priority].label}
                      </span>
                      {t.due && <span className={late ? "font-semibold text-[#b4442a]" : ""}>{late ? "En retard · " : "Échéance "}{new Date(t.due + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>}
                      <span>{t.profile === "all" ? "Équipe" : PROFILE_META[t.profile]?.label}</span>
                      {t.source === "copilot" && <span className="text-[#9a7633]">✦ copilote</span>}
                      {t.section && (
                        <button
                          type="button"
                          onClick={() => {
                            onGo(t.section as Section);
                            onClose();
                          }}
                          className="font-semibold text-[#9a7633] hover:underline cursor-pointer"
                        >
                          Ouvrir →
                        </button>
                      )}
                    </div>
                  </div>
                  <button type="button" onClick={() => remove(t.id)} aria-label="Supprimer la tâche" className="rounded p-1 text-[#161513]/25 opacity-0 transition hover:text-[#b4442a] group-hover:opacity-100 cursor-pointer">
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Drawer>
  );
}

// ---------------------------------------------------------------------------
// AI copilot drawer — what we have, what is missing, the plan, and Q&A
// ---------------------------------------------------------------------------

type CopilotRes = { have: string[]; recommendations: Recommendation[]; health: number };

export function CopilotDrawer({
  open,
  onClose,
  profile,
  tasks,
  setTasks,
  onGo,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  tasks: Task[];
  setTasks: (t: Task[]) => void;
  onGo: (s: Section) => void;
}) {
  const toast = useToast();
  const { data, loading, reload } = useApi<CopilotRes>(open ? "/api/admin/copilot" : null);
  const [showAll, setShowAll] = useState(false);
  const onlyMine = profile !== "direction" && !showAll;
  const [q, setQ] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<{ text: string | null; note?: string; provider?: string } | null>(null);

  const recos = (data?.recommendations || []).filter((r) => !onlyMine || r.profile === profile);
  const planned = new Set(tasks.filter((t) => !t.done).map((t) => t.title));

  const plan = async (r: Recommendation) => {
    const res = await send<{ tasks: Task[] }>("/api/admin/tasks", "POST", {
      title: r.title,
      note: r.why,
      priority: r.severity === "critical" ? "high" : r.severity === "high" ? "normal" : "low",
      due: dueFor(r.horizon),
      profile: r.profile,
      section: r.section,
      source: "copilot",
    });
    if (res.success) {
      setTasks(res.tasks);
      toast("Ajouté aux tâches");
    } else toast(res.error || "Erreur", "error");
  };
  const planAll = async () => {
    for (const r of recos) if (!planned.has(r.title)) await plan(r);
  };
  const ask = async (question: string) => {
    if (!question.trim()) return;
    setAsking(true);
    setAnswer(null);
    const r = await send<{ answer: string | null; note?: string; provider?: string }>("/api/admin/copilot", "POST", { question });
    setAsking(false);
    setAnswer(r.success ? { text: r.answer, note: r.note, provider: r.provider } : { text: null, note: r.error || "Erreur" });
  };

  return (
    <Drawer open={open} onClose={onClose} eyebrow="Assistant de gestion · données en direct" title="Copilote ✦">
      <div className="space-y-5">
        <div className="flex items-center gap-4 rounded-2xl bg-[#161513] p-4 text-[#faf8f5]">
          {data ? <Ring value={data.health} size={76} stroke={7} dark label="santé" /> : <Skeleton className="h-[76px] w-[76px] rounded-full opacity-20" />}
          <div className="min-w-0 text-[12px] text-white/70">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Ce que vous avez</p>
            <ul className="mt-1.5 space-y-0.5">
              {(data?.have || []).map((h) => (
                <li key={h} className="truncate">
                  · {h}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Ce qu&apos;il faut faire</p>
            <div className="flex items-center gap-2">
              {profile !== "direction" && (
                <button type="button" onClick={() => setShowAll((v) => !v)} className="text-[11px] text-[#161513]/55 hover:text-[#161513] cursor-pointer">
                  {onlyMine ? `Mon rôle · ${PROFILE_META[profile].label}` : "Toute l'équipe"}
                </button>
              )}
              <button type="button" onClick={reload} className="text-[11px] font-semibold text-[#9a7633] hover:underline cursor-pointer">
                Actualiser
              </button>
            </div>
          </div>
          {loading && !data ? (
            <Skeleton className="mt-3 h-40" />
          ) : recos.length === 0 ? (
            <p className="mt-3 rounded-xl bg-[#e4f1e7] px-4 py-3 text-[12px] text-[#22593a]">Rien d&apos;urgent. Tout est à jour.</p>
          ) : (
            <div className="mt-3 space-y-4">
              {(["today", "week", "month"] as const).map((h) => {
                const rows = recos.filter((r) => r.horizon === h);
                if (!rows.length) return null;
                return (
                  <div key={h}>
                    <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold">
                      <span className="h-px w-3 bg-[#161513]/30" />
                      {HORIZON[h]}
                    </p>
                    <ul className="space-y-2">
                      {rows.map((r) => (
                        <li key={r.id} className="rounded-xl border border-[#efe9df] bg-white p-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${SEVERITY[r.severity].cls}`}>{SEVERITY[r.severity].label}</span>
                            <span className="text-[10px] text-[#161513]/45">
                              {AREA_LABEL[r.area]} · {PROFILE_META[r.profile].label}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[13px] font-semibold leading-snug">{r.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[#161513]/55">{r.why}</p>
                          <div className="mt-2 flex gap-3 text-[11px] font-semibold">
                            {planned.has(r.title) ? (
                              <span className="text-[#2f7a45]">✓ Planifié</span>
                            ) : (
                              <button type="button" onClick={() => plan(r)} className="text-[#9a7633] hover:underline cursor-pointer">
                                + Planifier
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onGo(r.section as Section);
                                onClose();
                              }}
                              className="text-[#161513]/55 hover:text-[#161513] cursor-pointer"
                            >
                              Ouvrir →
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <button type="button" onClick={planAll} className="w-full rounded-full border border-[#161513] py-2 text-[12px] font-semibold hover:bg-[#161513] hover:text-[#faf8f5] cursor-pointer">
                Tout planifier dans les tâches
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#e5dfd5] bg-[#fcfbf8] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Poser une question</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["Que faire en priorité cette semaine ?", "Quels produits sont les plus demandés ?", "Planifie le mois pour l'atelier"].map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="rounded-full border border-[#e5dfd5] bg-white px-2.5 py-1 text-[11px] text-[#161513]/70 hover:border-[#161513]/40 cursor-pointer">
                {s}
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask(q)}
              placeholder="Ex. Combien de lits en attente de devis ?"
              className="min-w-0 flex-1 rounded-xl border border-[#e5dfd5] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#161513]/40"
            />
            <button type="button" onClick={() => ask(q)} disabled={asking || !q.trim()} className="rounded-xl bg-[#161513] px-4 text-[12px] font-semibold text-[#faf8f5] disabled:opacity-40 cursor-pointer">
              {asking ? "…" : "Envoyer"}
            </button>
          </div>
          {asking && <Skeleton className="mt-3 h-20" />}
          {answer && (
            <div className="mt-3 rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[#161513]/80">
              {answer.text ? <p className="whitespace-pre-wrap">{answer.text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "")}</p> : <p className="text-[#161513]/55">{answer.note}</p>}
              {answer.provider && <p className="mt-2 text-[10px] text-[#161513]/35">Réponse IA · {answer.provider}</p>}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
