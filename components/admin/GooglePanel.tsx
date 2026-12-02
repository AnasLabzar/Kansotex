"use client";

import { useState } from "react";
import { AreaChart, BarList } from "./charts";
import { useApi } from "./useApi";
import { Card, countryName, Empty, fmt, KpiTile, PageTitle, Segmented, Skeleton } from "./ui";

type Row = { name: string; value: number; secondary?: number };
type GscRow = { name: string; clicks: number; impressions: number; ctr: number; position: number };
type GoogleResponse = {
  config: { serviceAccountEmail: string | null; ga4: boolean; gsc: boolean; propertyId: string | null; siteUrl: string | null };
  ga4:
    | null
    | { ok: false; error: string }
    | {
        ok: true;
        data: {
          totals: { users: number; sessions: number; pageViews: number; engagementRate: number; avgSessionSeconds: number };
          realtimeUsers: number;
          series: { date: string; users: number; sessions: number }[];
          sources: Row[];
          pages: Row[];
          countries: Row[];
        };
      };
  gsc:
    | null
    | { ok: false; error: string }
    | {
        ok: true;
        data: {
          totals: { clicks: number; impressions: number; ctr: number; position: number };
          series: { date: string; clicks: number; impressions: number }[];
          queries: GscRow[];
          pages: GscRow[];
        };
      };
};

function duration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m} min ${String(s).padStart(2, "0")}`;
}

function SetupGuide({ email }: { email: string | null }) {
  return (
    <Card title="Connecter Google Analytics et Search Console" subtitle="Une seule fois, environ 10 minutes">
      <ol className="space-y-4 text-sm leading-relaxed">
        <li>
          <p className="font-semibold">1. Créer un compte de service Google Cloud</p>
          <p className="text-[#161513]/65">
            console.cloud.google.com → nouveau projet « Kansotex Admin » → API et services : activez <b>Google Analytics Data API</b> et{" "}
            <b>Google Search Console API</b> → Identifiants → Créer un compte de service → onglet Clés → Ajouter une clé JSON.
          </p>
        </li>
        <li>
          <p className="font-semibold">2. Donner l&apos;accès en lecture</p>
          <p className="text-[#161513]/65">
            GA4 : Administration → Gestion des accès à la propriété → ajoutez l&apos;email du compte de service avec le rôle <b>Lecteur</b>. Search Console :
            Paramètres → Utilisateurs et autorisations → ajoutez le même email (accès restreint).
          </p>
          {email && <p className="mt-1 rounded-lg bg-[#faf8f5] px-3 py-2 font-mono text-xs">{email}</p>}
        </li>
        <li>
          <p className="font-semibold">3. Ajouter 3 variables dans Vercel</p>
          <div className="mt-1 overflow-hidden rounded-xl border border-[#e5dfd5] font-mono text-xs">
            {[
              ["GOOGLE_SERVICE_ACCOUNT_JSON", "contenu du fichier JSON téléchargé"],
              ["GA4_PROPERTY_ID", "ID numérique de la propriété (Administration → Détails)"],
              ["GSC_SITE_URL", "sc-domain:kansotex.com"],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 border-b border-[#efe9df] px-3 py-2 last:border-0 sm:flex-row sm:gap-3">
                <span className="font-semibold">{k}</span>
                <span className="font-sans text-[#161513]/55">{v}</span>
              </div>
            ))}
          </div>
          <p className="mt-1 text-[#161513]/65">Puis redéployez le site : les chiffres apparaissent ici.</p>
        </li>
      </ol>
    </Card>
  );
}

export function GooglePanel() {
  const [days, setDays] = useState(28);
  const { data, loading, error } = useApi<GoogleResponse>(`/api/admin/google?days=${days}`);

  const ga = data?.ga4 && data.ga4.ok ? data.ga4.data : null;
  const gsc = data?.gsc && data.gsc.ok ? data.gsc.data : null;

  return (
    <div className="space-y-5">
      <PageTitle title="Google" eyebrow="Analytics 4 et Search Console">
        <Segmented
          options={[
            { value: 7, label: "7 j" },
            { value: 28, label: "28 j" },
            { value: 90, label: "90 j" },
          ]}
          value={days}
          onChange={setDays}
        />
      </PageTitle>

      {loading && !data && <Skeleton className="h-[360px]" />}
      {error && <Empty title="Google indisponible">{error}</Empty>}

      {data && !data.config.ga4 && !data.config.gsc && <SetupGuide email={data.config.serviceAccountEmail} />}

      {data?.ga4 && !data.ga4.ok && <Empty title="Erreur Google Analytics">{data.ga4.error}</Empty>}
      {ga && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <KpiTile accent label="En ligne (GA4)" value={fmt(ga.realtimeUsers)} hint="30 dernières min" />
            <KpiTile label="Utilisateurs" value={fmt(ga.totals.users)} spark={ga.series.map((s) => s.users)} />
            <KpiTile label="Sessions" value={fmt(ga.totals.sessions)} />
            <KpiTile label="Engagement" value={fmt(ga.totals.engagementRate, 1)} unit="%" />
            <KpiTile label="Durée moyenne" value={duration(ga.totals.avgSessionSeconds)} />
          </div>
          <Card title="Utilisateurs par jour" subtitle="Google Analytics 4">
            <AreaChart data={ga.series.map((s) => ({ date: s.date, value: s.users }))} label="Utilisateurs" />
          </Card>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Source / support">
              <BarList items={ga.sources} valueLabel="Sess." />
            </Card>
            <Card title="Pages">
              <BarList items={ga.pages} valueLabel="Vues" />
            </Card>
            <Card title="Pays">
              <BarList items={ga.countries} nameFormat={(n) => countryName(n.length === 2 ? n : null) === "Inconnu" ? n : countryName(n)} valueLabel="Util." />
            </Card>
          </div>
        </>
      )}

      {data?.gsc && !data.gsc.ok && <Empty title="Erreur Search Console">{data.gsc.error}</Empty>}
      {gsc && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiTile label="Clics Google" value={fmt(gsc.totals.clicks)} spark={gsc.series.map((s) => s.clicks)} />
            <KpiTile label="Impressions" value={fmt(gsc.totals.impressions)} />
            <KpiTile label="CTR moyen" value={fmt(gsc.totals.ctr, 1)} unit="%" />
            <KpiTile label="Position moyenne" value={fmt(gsc.totals.position, 1)} />
          </div>
          <Card title="Clics depuis la recherche Google" subtitle="Search Console (données avec ~2 jours de décalage)">
            <AreaChart data={gsc.series.map((s) => ({ date: s.date, value: s.clicks }))} label="Clics" />
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Requêtes principales" padded={false}>
              <table className="w-full text-xs">
                <thead className="bg-[#faf8f5] text-[#161513]/50">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold">Requête</th>
                    <th className="px-2 py-2 text-right font-semibold">Clics</th>
                    <th className="px-2 py-2 text-right font-semibold">Impr.</th>
                    <th className="px-4 py-2 text-right font-semibold">Pos.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9df]">
                  {gsc.queries.map((r) => (
                    <tr key={r.name}>
                      <td className="max-w-[220px] truncate px-4 py-2">{r.name}</td>
                      <td className="px-2 py-2 text-right tabular-nums font-semibold">{fmt(r.clicks)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{fmt(r.impressions)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{fmt(r.position, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="Pages dans Google">
              <BarList
                items={gsc.pages.map((p) => ({ name: p.name.replace(/^https?:\/\/[^/]+/, "") || "/", value: p.clicks, secondary: Math.round(p.impressions) }))}
                valueLabel="Clics"
                secondaryLabel="Impr."
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
