"use client";

// One focused analytics block per work profile, shown on the dashboard right
// under the profile tools. Each profile sees the chart and the four figures
// that drive its own day; the rest of the dashboard stays shared.

import { useState, type ReactNode } from "react";
import type { Profile } from "@/lib/adminInsights";
import { useApi } from "./useApi";
import { AreaChart } from "./charts";
import { Columns, lastMonths } from "./insights";
import { StockFlows } from "./StockInsights";
import { Card, Delta, fmt, Skeleton } from "./ui";
import { useMoney } from "./kit";
import type { Overview, Section } from "./types";
import type { CatProduct } from "./CatalogPanel";

type Sale = {
  source: "SHOP" | "B2B";
  status: string;
  paid: boolean;
  cancelled: boolean;
  total: number;
  currency: string;
  createdAt: string;
  invoiceId: string | null;
  customer: string;
  company: string | null;
};
type Expense = { date: string; amount: number; currency: string };
type Finance = {
  sales: Sale[];
  expenses: Expense[];
  invoices: { status: string; createdAt: string }[];
};
type Stock = {
  products: CatProduct[];
  movements: {
    variantId: string;
    type: string;
    quantity: number;
    createdAt: string;
  }[];
  thresholds: { m: number; u: number };
};
type Workshop = {
  orders: { status: string; totalAmount: number; createdAt: string }[];
  quotes: { status: string }[];
};

const TITLE: Record<Profile, { eyebrow: string; title: string }> = {
  direction: { eyebrow: "Direction", title: "Le pouls de la maison" },
  commercial: { eyebrow: "Commercial", title: "Prises de commande" },
  atelier: { eyebrow: "Atelier & stock", title: "Flux de l'atelier" },
  finance: { eyebrow: "Comptabilité", title: "Trésorerie" },
  marketing: { eyebrow: "Marketing & site", title: "Audience & conversion" },
};

function Figure({
  label,
  value,
  hint,
  onClick,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  onClick?: () => void;
  tone?: "red" | "green" | "gold";
}) {
  const color = tone === "red" ? "text-[#a3402a]" : tone === "green" ? "text-[#2f6b3f]" : tone === "gold" ? "text-[#9a7633]" : "text-[#161513]";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition enabled:hover:bg-[#faf8f5] enabled:cursor-pointer"
    >
      <span className="min-w-0">
        <span className="block text-[11px] text-[#161513]/55">{label}</span>
        {hint && <span className="mt-0.5 block text-[10px] text-[#161513]/40">{hint}</span>}
      </span>
      <span className={`shrink-0 font-termina text-[17px] tabular-nums ${color}`}>{value}</span>
    </button>
  );
}

function monthOf(iso: string) {
  return iso.slice(0, 7);
}

export function ProfileFocus({ profile, onGo }: { profile: Profile; onGo: (s: Section) => void }) {
  const needFinance = profile === "direction" || profile === "finance" || profile === "commercial";
  const needWorkshop = profile === "direction" || profile === "commercial" || profile === "atelier";
  const needStock = profile === "direction" || profile === "atelier";
  const needOverview = profile === "marketing" || profile === "commercial";
  const fin = useApi<Finance>(needFinance ? "/api/admin/finance" : null);
  const ws = useApi<Workshop>(needWorkshop ? "/api/admin/workshop" : null);
  const st = useApi<Stock>(needStock ? "/api/admin/stock" : null);
  const ov = useApi<Overview>(needOverview ? "/api/admin/overview?days=30" : null);
  const { fmt: money, convert, cur } = useMoney();
  const [now] = useState(() => Date.now());

  const ready = (!needFinance || fin.data) && (!needWorkshop || ws.data) && (!needStock || st.data) && (!needOverview || ov.data);
  const t = TITLE[profile];
  if (!ready) return <Skeleton className="h-[300px]" />;

  const months = lastMonths(6);
  const nowKey = months[months.length - 1].key;
  const prevKey = months[months.length - 2].key;
  const sales = (fin.data?.sales || []).filter((s) => !s.cancelled);
  const disp = (s: { total: number; currency: string }) => convert(s.total, s.currency);
  const sumBy = (l: Sale[], key: string) => l.filter((s) => monthOf(s.createdAt) === key).reduce((x, s) => x + disp(s), 0);
  // Month-to-date vs the same days of last month, so a young month is not read as a drop.
  const today = new Date(now).getDate();
  const sumPrevMtd = (l: Sale[]) =>
    l.filter((s) => monthOf(s.createdAt) === prevKey && new Date(s.createdAt).getDate() <= today).reduce((x, s) => x + disp(s), 0);
  const expBy = (key: string) => (fin.data?.expenses || []).filter((e) => monthOf(e.date) === key).reduce((x, e) => x + convert(e.amount, e.currency), 0);
  const compactMoney = (n: number) => money(n, cur, { compact: true });
  const fmtShort = (n: number) => money(n, cur, { compact: n >= 10_000 });

  const wsOrders = ws.data?.orders || [];
  const backlog = wsOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).reduce((x, o) => x + o.totalAmount, 0);

  const rows = st.data
    ? st.data.products.flatMap((p) =>
        p.variants.map((v) => ({
          p,
          v,
          out: v.stockLevel <= 0,
          low: v.stockLevel < (p.unit === "m" ? st.data!.thresholds.m : st.data!.thresholds.u),
        })),
      )
    : [];

  let chart: ReactNode = null;
  let figures: ReactNode = null;

  if (profile === "direction" || profile === "finance") {
    const data = months.map((m) => ({
      label: m.label,
      values: (profile === "direction"
        ? {
            b2b: sumBy(
              sales.filter((s) => s.source === "B2B"),
              m.key,
            ),
            site: sumBy(
              sales.filter((s) => s.source === "SHOP"),
              m.key,
            ),
            exp: expBy(m.key),
          }
        : {
            cashed: sumBy(
              sales.filter((s) => s.paid),
              m.key,
            ),
            open: sumBy(
              sales.filter((s) => !s.paid),
              m.key,
            ),
            exp: expBy(m.key),
          }) as Record<string, number>,
    }));
    chart = (
      <Columns
        label={t.title}
        data={data}
        series={
          profile === "direction"
            ? [
                { key: "b2b", name: "Atelier B2B", color: "#161513" },
                { key: "site", name: "Boutique", color: "#c5a059" },
              ]
            : [
                { key: "cashed", name: "Encaissé", color: "#2f6b3f" },
                { key: "open", name: "À encaisser", color: "#c5a059" },
              ]
        }
        line={{ key: "exp", name: "Charges", color: "#a3402a" }}
        format={compactMoney}
        height={230}
      />
    );
    const rev = sumBy(sales, nowKey);
    const prevRev = sumPrevMtd(sales);
    const open = sales.filter((s) => !s.paid);
    const late = open.filter((s) => now - new Date(s.createdAt).getTime() > 30 * 86_400_000);
    figures =
      profile === "direction" ? (
        <>
          <Figure
            label="CA du mois"
            value={fmtShort(rev)}
            hint={<Delta now={rev} prev={prevRev} suffix={` vs 1–${today} du mois préc.`} />}
            onClick={() => onGo("finance-revenue")}
          />
          <Figure
            label="Résultat du mois"
            value={fmtShort(
              sumBy(
                sales.filter((s) => s.paid),
                nowKey,
              ) - expBy(nowKey),
            )}
            hint="encaissé − charges"
            tone="gold"
            onClick={() => onGo("finance-revenue")}
          />
          <Figure
            label="Carnet atelier"
            value={money(backlog, "EUR", { compact: true })}
            hint={`${wsOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length} chantiers ouverts`}
            onClick={() => onGo("workshop")}
          />
          <Figure
            label="Alertes stock"
            value={rows.filter((r) => r.low).length}
            hint={`${rows.filter((r) => r.out).length} rupture(s)`}
            tone={rows.some((r) => r.out) ? "red" : undefined}
            onClick={() => onGo("stock")}
          />
        </>
      ) : (
        <>
          <Figure
            label="Encaissé ce mois"
            value={fmtShort(
              sumBy(
                sales.filter((s) => s.paid),
                nowKey,
              ),
            )}
            hint={
              <Delta
                now={sumBy(
                  sales.filter((s) => s.paid),
                  nowKey,
                )}
                prev={sumPrevMtd(sales.filter((s) => s.paid))}
                suffix={` vs 1–${today} du mois préc.`}
              />
            }
            tone="green"
            onClick={() => onGo("finance-payments")}
          />
          <Figure
            label="À encaisser"
            value={fmtShort(open.reduce((x, s) => x + disp(s), 0))}
            hint={`${open.length} commande(s)`}
            tone="gold"
            onClick={() => onGo("finance-payments")}
          />
          <Figure
            label="En retard (> 30 j)"
            value={fmtShort(late.reduce((x, s) => x + disp(s), 0))}
            hint={`${late.length} commande(s) à relancer`}
            tone={late.length ? "red" : "green"}
            onClick={() => onGo("finance-payments")}
          />
          <Figure label="À facturer" value={sales.filter((s) => !s.invoiceId).length} hint="commandes sans facture" onClick={() => onGo("finance-invoices")} />
        </>
      );
  }

  if (profile === "commercial") {
    const b2b = sales.filter((s) => s.source === "B2B");
    chart = (
      <Columns
        label={t.title}
        data={months.map((m) => ({
          label: m.label,
          values: {
            b2b: sumBy(b2b, m.key),
            site: sumBy(
              sales.filter((s) => s.source === "SHOP"),
              m.key,
            ),
          },
        }))}
        series={[
          { key: "b2b", name: "Commandes B2B", color: "#161513" },
          { key: "site", name: "Boutique", color: "#c5a059" },
        ]}
        format={compactMoney}
        height={230}
      />
    );
    const quotes = ws.data?.quotes || [];
    const decided = quotes.filter((q) => q.status === "ACCEPTED" || q.status === "REJECTED");
    const k = ov.data?.kpis;
    const activePros = new Set(b2b.filter((s) => now - new Date(s.createdAt).getTime() < 90 * 86_400_000).map((s) => s.company || s.customer)).size;
    figures = (
      <>
        <Figure
          label="Demandes à rappeler"
          value={k?.newLeads ?? 0}
          hint={`${k?.leads ?? 0} demandes sur 30 j`}
          tone={k?.newLeads ? "red" : "green"}
          onClick={() => onGo("leads")}
        />
        <Figure
          label="Devis gagnés"
          value={decided.length ? `${Math.round((quotes.filter((q) => q.status === "ACCEPTED").length / decided.length) * 100)} %` : "—"}
          hint={`${decided.length} devis tranché(s)`}
          onClick={() => onGo("workshop")}
        />
        <Figure label="Carnet B2B" value={money(backlog, "EUR", { compact: true })} hint="chantiers non livrés" tone="gold" onClick={() => onGo("workshop")} />
        <Figure label="Partenaires actifs" value={activePros} hint="ont commandé sur 90 j" onClick={() => onGo("customers")} />
      </>
    );
  }

  if (profile === "atelier") {
    const by = (s: string) => wsOrders.filter((o) => o.status === s).length;
    chart =
      st.data && st.data.movements.length > 0 ? (
        <StockFlows bare rows={rows} movements={st.data.movements} />
      ) : (
        <p className="py-16 text-center text-xs text-[#161513]/40">Aucun mouvement de stock enregistré.</p>
      );
    figures = (
      <>
        <Figure label="Prêts à lancer" value={by("PAID")} hint="acompte reçu" tone="gold" onClick={() => onGo("workshop")} />
        <Figure label="En confection" value={by("PROCESSING")} hint="coupe & couture" onClick={() => onGo("workshop")} />
        <Figure
          label="Alertes stock"
          value={rows.filter((r) => r.low).length}
          hint={`${rows.filter((r) => r.out).length} rupture(s)`}
          tone={rows.some((r) => r.low) ? "red" : "green"}
          onClick={() => onGo("stock")}
        />
        <Figure
          label="Métrage disponible"
          value={`${fmt(rows.filter((r) => r.p.unit === "m").reduce((x, r) => x + r.v.stockLevel, 0))} m`}
          hint="tous bains confondus"
          onClick={() => onGo("stock")}
        />
      </>
    );
  }

  if (profile === "marketing" && ov.data) {
    const k = ov.data.kpis;
    chart = <AreaChart data={ov.data.series.map((s) => ({ date: s.date, value: s.visitors }))} label="Visiteurs" valueSuffix="visiteurs" height={230} />;
    const topSource = [...ov.data.sources].sort((a, b) => b.value - a.value)[0];
    figures = (
      <>
        <Figure label="Visiteurs · 30 j" value={fmt(k.visitors)} hint={<Delta now={k.visitors} prev={k.prevVisitors} />} onClick={() => onGo("visitors")} />
        <Figure
          label="Conversion"
          value={`${fmt(k.conversion, 1)} %`}
          hint={<Delta now={k.conversion} prev={k.prevConversion} />}
          tone="gold"
          onClick={() => onGo("stats")}
        />
        <Figure label="Demandes de devis" value={fmt(k.leads)} hint={<Delta now={k.leads} prev={k.prevLeads} />} onClick={() => onGo("leads")} />
        <Figure label="Première source" value={topSource ? fmt(topSource.value) : "—"} hint={topSource?.name || "aucune"} onClick={() => onGo("visitors")} />
      </>
    );
  }

  const legend =
    profile === "direction"
      ? [
          ["#161513", "Atelier B2B"],
          ["#c5a059", "Boutique"],
        ]
      : profile === "finance"
        ? [
            ["#2f6b3f", "Encaissé"],
            ["#c5a059", "À encaisser"],
          ]
        : profile === "commercial"
          ? [
              ["#161513", "Commandes B2B"],
              ["#c5a059", "Boutique"],
            ]
          : [];

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5a059]">{t.eyebrow}</span>
          <span>{t.title}</span>
        </span>
      }
      subtitle={
        profile === "atelier"
          ? "Entrées et sorties de stock, semaine par semaine"
          : profile === "marketing"
            ? "Visiteurs uniques par jour · 30 jours"
            : `6 derniers mois · ${cur}`
      }
      padded={false}
    >
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="p-5">
          {chart}
          {legend.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#161513]/60">
              {legend.map(([c, n]) => (
                <li key={n} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} /> {n}
                </li>
              ))}
              {(profile === "direction" || profile === "finance") && (
                <li className="flex items-center gap-1.5">
                  <svg width="16" height="8" aria-hidden>
                    <path d="M0 4 H16" stroke="#a3402a" strokeWidth="2" strokeDasharray="4 3" />
                  </svg>
                  Charges
                </li>
              )}
            </ul>
          )}
        </div>
        <div className="divide-y divide-[#f1ece3] border-t border-[#efe9df] p-2 lg:border-l lg:border-t-0">{figures}</div>
      </div>
    </Card>
  );
}
