"use client";

import { useState } from "react";
import { AreaChart, BarChart, BarList, Funnel, SeriesTable } from "./charts";
import { useApi } from "./useApi";
import {
  Button,
  Card,
  countryName,
  Delta,
  deviceLabel,
  Empty,
  fmt,
  KpiTile,
  PageTitle,
  prettyPath,
  Segmented,
  Skeleton,
  SourceBadge,
  StatusPill,
  timeAgo,
  TYPE_META,
} from "./ui";
import { OrderStatusPill } from "./ui";
import { useMoney } from "./kit";
import type { Lead, Order, Overview } from "./types";

const RANGES = [
  { value: 7, label: "7 j" },
  { value: 30, label: "30 j" },
  { value: 90, label: "90 j" },
];

function sourceName(s: string) {
  const k = s.toLowerCase();
  return k === "facebook" ? "Facebook / Meta" : k === "instagram" ? "Instagram" : k === "google" ? "Google" : k === "direct" ? "Accès direct" : s;
}

export function OverviewPanel({
  onOpenLead,
  onOpenOrder,
  onGo,
  commerce,
  tools,
}: {
  commerce?: React.ReactNode;
  tools?: React.ReactNode;
  onOpenLead: (l: Lead) => void;
  onOpenOrder: (o: Order) => void;
  onGo: (s: "leads" | "orders" | "visitors" | "live") => void;
}) {
  const [days, setDays] = useState(30);
  const { fmt: money } = useMoney();
  const [tableView, setTableView] = useState(false);
  const { data, error, loading } = useApi<Overview>(`/api/admin/overview?days=${days}`, { refreshMs: 60_000 });

  return (
    <div className="space-y-5">
      <PageTitle title="Tableau de bord" eyebrow={`Vue d'ensemble · ${days} derniers jours`}>
        <Segmented options={RANGES} value={days} onChange={setDays} />
      </PageTitle>

      {tools}

      {commerce && (
        <>
          <PhaseDivider label="Phase e-commerce" hint="prix affichés · panier · paiement" />
          {commerce}
        </>
      )}

      <PhaseDivider label="Phase devis" hint="demande-lit & formulaires · sans prix ni checkout" />

      {error && !data && (
        <Empty title="Données indisponibles">
          {error} Si c&apos;est le premier lancement, exécutez <code className="rounded bg-[#f3eee5] px-1">npx prisma db update</code> pour créer les tables.
        </Empty>
      )}

      {!data && loading && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[118px]" />
          ))}
          <Skeleton className="col-span-2 h-[340px] lg:col-span-4" />
        </div>
      )}

      {data && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiTile
              label="Visiteurs"
              value={fmt(data.kpis.visitors)}
              delta={<Delta now={data.kpis.visitors} prev={data.kpis.prevVisitors} />}
              hint="vs période préc."
              spark={data.series.map((s) => s.visitors)}
            />
            <KpiTile
              accent
              label="Demandes de devis"
              value={fmt(data.kpis.leads)}
              delta={<Delta now={data.kpis.leads} prev={data.kpis.prevLeads} />}
              hint={`${fmt(data.kpis.won)} gagnées`}
              spark={data.series.map((s) => s.leads)}
            />
            <KpiTile
              label="Taux de conversion"
              value={fmt(data.kpis.conversion, 1)}
              unit="%"
              delta={<Delta now={data.kpis.conversion} prev={data.kpis.prevConversion} />}
              hint="visiteurs → demande"
            />
            <button type="button" onClick={() => onGo("leads")} className="text-left cursor-pointer">
              <KpiTile
                label="À traiter"
                value={fmt(data.kpis.newLeads)}
                hint={data.kpis.newLeads ? "demandes non contactées →" : "tout est traité"}
              />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { l: "Commandes", v: fmt(data.orders.count), go: true },
              { l: "Chiffre d'affaires", v: money(data.orders.revenue), go: true },
              { l: "Commandes à confirmer", v: fmt(data.orders.pending), go: true },
              { l: "Pages vues", v: fmt(data.kpis.pageViews) },
              { l: "Pages / visiteur", v: fmt(data.kpis.pagesPerVisitor, 1) },
              { l: "Clics WhatsApp", v: fmt(data.kpis.whatsapp) },
              { l: "Clics appel", v: fmt(data.kpis.calls) },
            ].map((k: { l: string; v: string; go?: boolean }) => (
              <button
                key={k.l}
                type="button"
                onClick={() => k.go && onGo("orders")}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left ${
                  k.go ? "border-[#c5a059]/40 bg-[#fbf7ee] cursor-pointer hover:border-[#c5a059]" : "border-[#e5dfd5] bg-white cursor-default"
                }`}
              >
                <span className="text-[11px] text-[#161513]/55">{k.l}</span>
                <span className="font-sans text-sm font-bold tabular-nums">{k.v}</span>
              </button>
            ))}
          </div>

          {/* Traffic & requests — two aligned charts, one scale each */}
          <Card
            title="Trafic et demandes"
            subtitle="Visiteurs uniques par jour, et demandes reçues sur la même période"
            action={
              <button type="button" onClick={() => setTableView((v) => !v)} className="text-[11px] font-medium text-[#161513]/55 underline underline-offset-4 hover:text-[#161513] cursor-pointer">
                {tableView ? "Voir le graphique" : "Voir le tableau"}
              </button>
            }
          >
            {tableView ? (
              <SeriesTable
                data={[...data.series].reverse()}
                columns={[
                  { key: "date", label: "Jour" },
                  { key: "visitors", label: "Visiteurs" },
                  { key: "pageViews", label: "Pages vues" },
                  { key: "leads", label: "Demandes" },
                ]}
              />
            ) : (
              <div>
                <p className="mb-1 text-[11px] font-semibold text-[#161513]/60">Visiteurs</p>
                <AreaChart data={data.series.map((s) => ({ date: s.date, value: s.visitors }))} label="Visiteurs" height={220} />
                <p className="mt-4 mb-1 text-[11px] font-semibold text-[#161513]/60">Demandes</p>
                <BarChart data={data.series.map((s) => ({ date: s.date, value: s.leads }))} label="Demandes" height={90} />
              </div>
            )}
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Sources du trafic" subtitle="D'où viennent vos visiteurs">
              <BarList items={data.sources} nameFormat={sourceName} valueLabel="Visit." secondaryLabel="Dem." />
            </Card>
            <Card title="Campagnes publicitaires" subtitle="Paramètre utm_campaign de vos annonces">
              <BarList items={data.campaigns} valueLabel="Visit." secondaryLabel="Dem." empty="Aucune campagne détectée (ajoutez les UTM à vos annonces)" />
            </Card>
            <Card title="Dimensions demandées" subtitle="Drap housse — tailles les plus demandées">
              <BarList items={data.sizes} valueLabel="Dem." empty="Aucune demande de lit sur la période" />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Entonnoir Demande de lit" subtitle="De la visite à la demande envoyée">
              <Funnel steps={data.funnel} />
            </Card>
            <Card title="Pages les plus vues">
              <BarList items={data.pages} nameFormat={prettyPath} valueLabel="Vues" />
            </Card>
            <Card title="Appareils et localisation">
              <div className="space-y-5">
                <BarList items={data.devices} nameFormat={deviceLabel} valueLabel="Visit." />
                <BarList items={data.cities.length ? data.cities : data.countries} nameFormat={(s) => (data.cities.length ? s : countryName(s))} />
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Navigateurs">
              <BarList items={data.browsers} valueLabel="Visit." />
            </Card>
            <Card title="Systèmes">
              <BarList items={data.systems} valueLabel="Visit." />
            </Card>
            <Card title="Modèles de téléphone" subtitle="Android : modèle exact · iPhone : modèle masqué par Apple">
              <BarList items={data.models} valueLabel="Visit." empty="Modèles collectés à partir de cette mise à jour" />
            </Card>
          </div>

          {data.orders.latest.length > 0 && (
            <Card title="Dernières commandes" padded={false} action={<Button onClick={() => onGo("orders")}>Toutes les commandes</Button>}>
              <ul className="divide-y divide-[#efe9df]">
                {data.orders.latest.map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => onOpenOrder(o)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {o.firstName} {o.lastName}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-[#161513]/50">
                          {o.reference} · {o.itemsCount} article{o.itemsCount > 1 ? "s" : ""}
                        </span>
                      </span>
                      <OrderStatusPill status={o.status} />
                      <span className="w-24 text-right text-sm font-semibold tabular-nums">{money(o.total, o.currency)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card
            title="Dernières demandes"
            padded={false}
            action={
              <Button onClick={() => onGo("leads")} variant="ghost">
                Toutes les demandes
              </Button>
            }
          >
            {data.latestLeads.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[#161513]/45">Aucune demande sur la période.</p>
            ) : (
              <ul className="divide-y divide-[#efe9df]">
                {data.latestLeads.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => onOpenLead(l)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3eee5] text-xs font-semibold text-[#161513]">
                        {l.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{l.name}</span>
                        <span className="block truncate text-[11px] text-[#161513]/55">
                          {TYPE_META[l.type]?.label} · {l.summary}
                        </span>
                      </span>
                      <span className="hidden sm:block">
                        <SourceBadge source={l.source} />
                      </span>
                      <StatusPill status={l.status} />
                      <span className="hidden w-20 text-right text-[11px] text-[#161513]/45 md:block">{timeAgo(l.createdAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {data.truncated && <p className="text-[11px] text-[#161513]/45">Période très chargée : les statistiques portent sur les 60 000 derniers événements.</p>}
        </>
      )}
    </div>
  );
}

function PhaseDivider({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">{label}</span>
      <span className="hidden whitespace-nowrap text-[11px] text-[#161513]/40 sm:inline">{hint}</span>
      <span className="h-px flex-1 bg-[#e5dfd5]" />
    </div>
  );
}
