"use client";

import { useState } from "react";
import { useApi } from "./useApi";
import { Button, Card, Empty, PageTitle, Skeleton } from "./ui";
import { Badge, Chips, Field, Input, rowCls, SearchInput, send, SetupNotice, Stat, Table, tdCls, Textarea, useToast } from "./kit";
import type { AdminFlags } from "./types";

type SiteData = {
  posts: {
    slug: string;
    title: string;
    category: string;
    coverImage: string;
    publishedAt: string;
    updatedAt: string | null;
    readingTime: string;
    author: string | null;
    keywords: number;
    hasEn: boolean;
    faqs: number;
    metaLength: number;
    scheduled: boolean;
  }[];
  pipeline: { slug: string; title: string; category: string }[];
  keywords: { label: string; items: string[] }[];
  providers: { name: string; envVar: string; configured: boolean }[];
};

const d = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

// ---------------------------------------------------------------------------
// Contenu & blog
// ---------------------------------------------------------------------------

export function ContentPanel({ locale }: { locale: string }) {
  const { data, loading, error } = useApi<SiteData>("/api/admin/site");
  const [cat, setCat] = useState("ALL");
  const [q, setQ] = useState("");
  const posts = data?.posts || [];
  const cats = [...new Set(posts.map((p) => p.category))];
  const list = posts.filter((p) => (cat === "ALL" || p.category === cat) && (!q || p.title.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-5">
      <PageTitle title="Contenu" eyebrow="Journal & articles du site">
        <Button href={`/${locale}/blog`}>Voir le journal ↗</Button>
      </PageTitle>
      {error && !data && <Empty title="Contenu indisponible">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[400px]" />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Articles publiés" value={posts.filter((p) => !p.scheduled).length} hint={`${posts.filter((p) => p.scheduled).length} programmé(s)`} />
            <Stat label="Traduits en anglais" value={posts.filter((p) => p.hasEn).length} hint={`sur ${posts.length}`} />
            <Stat label="Sujets en préparation" value={data.pipeline.length} hint="pipeline éditorial" tone="gold" />
            <Stat label="Dernière parution" value={posts[0] ? new Date(posts[0].publishedAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) : "—"} hint={posts[0]?.category} />
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Chips value={cat} onChange={setCat} items={[{ value: "ALL", label: "Tous", count: posts.length }, ...cats.map((c) => ({ value: c, label: c, count: posts.filter((p) => p.category === c).length }))]} />
            <SearchInput value={q} onChange={setQ} placeholder="Titre…" />
          </div>
          <Table head={["Article", "Rubrique", "Parution", "Qualité SEO", ""]} minWidth={900}>
            {list.map((p) => {
              const metaOk = p.metaLength >= 120 && p.metaLength <= 165;
              return (
                <tr key={p.slug} className={rowCls}>
                  <td className={tdCls}>
                    <div className="flex items-center gap-3">
                      <span className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-[#efe9df]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.coverImage} alt="" className="h-full w-full object-cover" loading="lazy" />
                      </span>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-semibold">{p.title}</p>
                        <p className="text-[11px] text-[#161513]/45">
                          {p.author} · {p.readingTime}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={`${tdCls} text-[12px] text-[#161513]/65`}>{p.category}</td>
                  <td className={tdCls}>{p.scheduled ? <Badge tone="blue">Programmé · {d(p.publishedAt)}</Badge> : <span className="text-[12px] text-[#161513]/60">{d(p.publishedAt)}</span>}</td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={metaOk ? "green" : "gold"}>Meta {p.metaLength}c</Badge>
                      <Badge tone={p.keywords >= 3 ? "green" : "gold"}>{p.keywords} mots-clés</Badge>
                      {p.faqs > 0 && <Badge tone="green">FAQ {p.faqs}</Badge>}
                      <Badge tone={p.hasEn ? "green" : "neutral"}>{p.hasEn ? "FR · EN" : "FR"}</Badge>
                    </div>
                  </td>
                  <td className={`${tdCls} text-right`}>
                    <Button href={`/${locale}/blog/${p.slug}`} className="!h-8 !px-3">
                      Ouvrir ↗
                    </Button>
                  </td>
                </tr>
              );
            })}
          </Table>
          {data.pipeline.length > 0 && (
            <Card title="Pipeline éditorial" subtitle="Sujets préparés par l'automatisation, publiés tous les 2 à 4 jours">
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.pipeline.map((t, i) => (
                  <li key={t.slug} className="flex gap-3 rounded-xl bg-[#faf8f5] px-4 py-3">
                    <span className="font-termina text-[13px] text-[#c5a059]">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-[13px] font-medium">{t.title}</span>
                      <span className="text-[11px] text-[#161513]/45">{t.category}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------

export function SeoPanel({ onGo }: { onGo: (s: "google") => void }) {
  const { data, loading, error } = useApi<SiteData>("/api/admin/site");
  const [q, setQ] = useState("");
  const total = data?.keywords.reduce((s, g) => s + g.items.length, 0) || 0;
  return (
    <div className="space-y-5">
      <PageTitle title="SEO" eyebrow="Référencement naturel">
        <Button variant="primary" onClick={() => onGo("google")}>
          Search Console & GA4
        </Button>
      </PageTitle>
      {error && !data && <Empty title="SEO indisponible">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[400px]" />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Mots-clés ciblés" value={total} hint={`${data.keywords.length} univers`} />
            <Stat label="Articles optimisés" value={data.posts.filter((p) => p.metaLength >= 120 && p.metaLength <= 165).length} hint="meta description 120–165 c." tone="green" />
            <Stat label="À retravailler" value={data.posts.filter((p) => p.metaLength < 120 || p.metaLength > 165).length} hint="meta trop courte ou longue" tone="gold" />
            <Stat label="Versions anglaises" value={data.posts.filter((p) => p.hasEn).length} hint="hreflang fr / en" />
          </div>
          <div className="flex justify-end">
            <SearchInput value={q} onChange={setQ} placeholder="Filtrer les mots-clés…" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.keywords.map((g) => {
              const items = g.items.filter((k) => !q || k.includes(q.toLowerCase()));
              if (!items.length) return null;
              return (
                <Card key={g.label} title={g.label} subtitle={`${g.items.length} requêtes`}>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((k) => (
                      <span key={k} className="rounded-full border border-[#e5dfd5] bg-[#faf8f5] px-2.5 py-1 text-[11px] text-[#161513]/75">
                        {k}
                      </span>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Agence IA
// ---------------------------------------------------------------------------

export function AgencyPanel({ locale }: { locale: string }) {
  const { data, loading } = useApi<SiteData>("/api/admin/site");
  const providers = data?.providers || [];
  const ready = providers.filter((p) => p.configured).length;
  return (
    <div className="space-y-5">
      <PageTitle title="Agence IA" eyebrow="15 agents · marketing, SEO, contenu">
        <Button variant="primary" href={`/${locale}/admin/agency`}>
          Ouvrir l&apos;espace agence
        </Button>
      </PageTitle>
      <div className="relative overflow-hidden rounded-3xl bg-[#161513] p-6 text-[#faf8f5] sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#c5a059]/20" />
        <div className="absolute -right-4 top-10 h-40 w-40 rounded-full border border-[#c5a059]/10" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Command center</p>
        <h2 className="mt-3 max-w-xl font-serif text-[28px] leading-tight sm:text-[34px]">Confiez une mission : campagne, article, audit SEO.</h2>
        <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-white/60">
          Le directeur, les chefs de projet et les spécialistes se coordonnent, produisent les livrables et en gardent la trace. L&apos;espace agence s&apos;ouvre en plein écran.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="gold" href={`/${locale}/admin/agency`}>
            Lancer une mission
          </Button>
        </div>
      </div>
      <Card title="Moteurs IA" subtitle={loading ? "Chargement…" : `${ready} sur ${providers.length} configuré(s) — clés lues depuis les variables d'environnement`}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {providers.map((p) => (
            <li key={p.envVar} className="flex items-center justify-between gap-3 rounded-xl border border-[#efe9df] px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="font-mono text-[10px] text-[#161513]/45">{p.envVar}</span>
              </span>
              {p.configured ? <Badge tone="green">Connecté</Badge> : <Badge>Non configuré</Badge>}
            </li>
          ))}
        </ul>
        {!loading && ready === 0 && <p className="mt-3 text-[11px] text-[#9a7633]">Sans clé, l&apos;agence fonctionne en mode simulation (réponses d&apos;exemple).</p>}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Paramètres
// ---------------------------------------------------------------------------

type Settings = Record<string, string>;

const GROUPS: { title: string; subtitle: string; fields: { key: string; label: string; wide?: boolean; hint?: string; type?: string; area?: boolean }[] }[] = [
  {
    title: "Identité de la maison",
    subtitle: "Apparaît sur les factures et les e-mails",
    fields: [
      { key: "companyName", label: "Nom commercial" },
      { key: "legalName", label: "Raison sociale", hint: "ex. KANSOTEX SARL" },
      { key: "address", label: "Adresse", wide: true },
      { key: "city", label: "Ville" },
      { key: "country", label: "Pays" },
      { key: "phone", label: "Téléphone" },
      { key: "email", label: "E-mail" },
      { key: "website", label: "Site web" },
    ],
  },
  {
    title: "Mentions légales (Maroc)",
    subtitle: "Obligatoires sur les factures — DGI",
    fields: [
      { key: "ice", label: "ICE" },
      { key: "identifiantFiscal", label: "Identifiant fiscal (IF)" },
      { key: "rc", label: "Registre de commerce (RC)" },
      { key: "patente", label: "Taxe professionnelle (patente)" },
      { key: "cnss", label: "CNSS" },
    ],
  },
  {
    title: "Facturation",
    subtitle: "Numérotation, TVA et règlement",
    fields: [
      { key: "invoicePrefix", label: "Préfixe des factures", hint: "FA → FA-2026-0001" },
      { key: "tvaRate", label: "Taux de TVA (%)", type: "number" },
      { key: "paymentTermsDays", label: "Délai de paiement (jours)", type: "number" },
      { key: "bank", label: "Banque" },
      { key: "rib", label: "RIB", wide: true },
      { key: "invoiceFooter", label: "Mention de pied de facture", wide: true, area: true },
    ],
  },
  {
    title: "Stock & alertes",
    subtitle: "Seuils d'alerte du tableau de bord",
    fields: [
      { key: "lowStockMeters", label: "Seuil tissus (mètres)", type: "number" },
      { key: "lowStockUnits", label: "Seuil linge fini (unités)", type: "number" },
      { key: "orderNotifyEmail", label: "E-mail des alertes commandes", wide: true },
    ],
  },
];

export function SettingsPanel({ flags, onGo }: { flags: AdminFlags; onGo: (s: "account") => void }) {
  const { data, loading, setData } = useApi<{ settings: Settings; ready: boolean }>("/api/admin/settings");
  const toast = useToast();
  const [draft, setDraft] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const s = draft || data?.settings || null;
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(data?.settings);

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    const r = await send<{ settings: Settings }>("/api/admin/settings", "PUT", { settings: draft });
    setBusy(false);
    if (r.success) {
      toast("Paramètres enregistrés");
      setData({ settings: r.settings, ready: true });
      setDraft(null);
    } else toast(r.error || "Erreur", "error");
  };

  return (
    <div className="space-y-5">
      <PageTitle title="Configuration" eyebrow="Paramètres de la maison">
        <Button onClick={() => onGo("account")}>Compte & sécurité</Button>
        <Button variant="primary" onClick={save} disabled={!dirty || busy}>
          {busy ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </PageTitle>
      {data && !data.ready && <SetupNotice what="paramètres enregistrés" />}
      {!s && loading && <Skeleton className="h-[500px]" />}
      {s && (
        <div className="grid gap-4 xl:grid-cols-2">
          {GROUPS.map((g) => (
            <Card key={g.title} title={g.title} subtitle={g.subtitle}>
              <div className="grid gap-3 sm:grid-cols-2">
                {g.fields.map((f) => (
                  <Field key={f.key} label={f.label} hint={f.hint} className={f.wide ? "sm:col-span-2" : ""}>
                    {f.area ? (
                      <Textarea rows={2} value={s[f.key] || ""} onChange={(e) => setDraft({ ...s, [f.key]: e.target.value })} />
                    ) : (
                      <Input type={f.type || "text"} value={s[f.key] || ""} onChange={(e) => setDraft({ ...s, [f.key]: e.target.value })} />
                    )}
                  </Field>
                ))}
              </div>
            </Card>
          ))}
          <Card title="Services connectés" subtitle="Lecture seule — configurés par variables d'environnement">
            <ul className="space-y-2 text-[13px]">
              {[
                { label: "E-mails (SMTP)", ok: !!flags.smtp?.configured, detail: flags.smtp?.user || "non configuré" },
                { label: "Google Analytics 4", ok: flags.googleConfigured.ga4, detail: flags.googleConfigured.ga4 ? "connecté" : "non configuré" },
                { label: "Google Search Console", ok: flags.googleConfigured.gsc, detail: flags.googleConfigured.gsc ? "connecté" : "non configuré" },
                { label: "Suivi des visiteurs", ok: flags.trackingReady, detail: flags.trackingReady ? "actif" : "tables manquantes" },
                { label: "Sessions sécurisées", ok: flags.sessionSecretSet, detail: flags.sessionSecretSet ? "secret ≥ 32 caractères" : "SESSION_SECRET trop court" },
              ].map((x) => (
                <li key={x.label} className="flex items-center justify-between gap-3 rounded-xl bg-[#faf8f5] px-4 py-3">
                  <span>{x.label}</span>
                  <span className="flex items-center gap-2 text-[11px] text-[#161513]/55">
                    {x.detail}
                    <span className={`h-2 w-2 rounded-full ${x.ok ? "bg-[#2f7a45]" : "bg-[#c5a059]"}`} />
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
      {dirty && (
        <div className="sticky bottom-20 z-20 flex items-center justify-between gap-3 rounded-2xl bg-[#161513] px-5 py-3 text-[13px] text-[#faf8f5] shadow-2xl lg:bottom-6">
          <span>Modifications non enregistrées</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDraft(null)} className="px-3 text-xs text-white/60 hover:text-white cursor-pointer">
              Annuler
            </button>
            <Button variant="gold" onClick={save} disabled={busy}>
              Enregistrer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
