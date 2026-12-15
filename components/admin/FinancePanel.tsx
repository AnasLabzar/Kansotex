"use client";

import { useMemo, useState } from "react";
import { useApi } from "./useApi";
import { BarList } from "./charts";
import { Columns, Ring, SegmentBar } from "./insights";
import { Button, Card, dateTime, Empty, PageTitle, PAYMENT_LABEL, Segmented, Skeleton, timeAgo } from "./ui";
import {
  Badge,
  Chips,
  downloadCsv,
  Field,
  Input,
  Modal,
  rowCls,
  SearchInput,
  Select,
  send,
  SetupNotice,
  Stat,
  Table,
  tdCls,
  Textarea,
  useMoney,
  useToast,
} from "./kit";

type Sale = {
  id: string;
  source: "SHOP" | "B2B";
  reference: string;
  customer: string;
  company: string | null;
  status: string;
  paid: boolean;
  cancelled: boolean;
  paymentMethod: string | null;
  total: number;
  currency: string;
  createdAt: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
};
type Invoice = {
  id: string;
  number: string;
  source: "SHOP" | "B2B";
  orderId: string;
  orderRef: string;
  customerName: string;
  customerCompany: string | null;
  customerIce: string | null;
  totalHt: number;
  tva: number;
  totalTtc: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
};
type Expense = {
  id: string;
  date: string;
  category: string;
  label: string;
  supplier: string | null;
  amount: number;
  currency: string;
  note: string | null;
  author: string | null;
};
type Finance = {
  sales: Sale[];
  invoices: Invoice[];
  expenses: Expense[];
  ready: boolean;
  tvaRate: number;
};

export type FinanceTab = "revenue" | "invoices" | "payments" | "expenses";

const CAT_LABEL: Record<string, string> = {
  FOURNISSEUR: "Fournisseurs tissus",
  ATELIER: "Atelier & confection",
  MARKETING: "Marketing & pub",
  SALAIRES: "Salaires",
  LOGISTIQUE: "Logistique & envois",
  LOYER: "Loyer & charges",
  AUTRE: "Autre",
};
const INV_META: Record<string, { label: string; tone: "gold" | "green" | "red" }> = {
  ISSUED: { label: "À encaisser", tone: "gold" },
  PAID: { label: "Payée", tone: "green" },
  CANCELLED: { label: "Annulée", tone: "red" },
};
const PERIODS = [
  { value: 3, label: "3 mois" },
  { value: 12, label: "12 mois" },
  { value: 0, label: "Tout" },
];

function monthKey(d: string) {
  return d.slice(0, 7);
}
function monthLabel(k: string) {
  return new Date(`${k}-15T12:00:00`).toLocaleDateString("fr-FR", {
    month: "short",
    year: "2-digit",
  });
}

export function FinancePanel({ tab, onTab }: { tab: FinanceTab; onTab: (t: FinanceTab) => void }) {
  const { data, loading, error, reload } = useApi<Finance>("/api/admin/finance");

  return (
    <div className="space-y-5">
      <PageTitle title="Finances" eyebrow="Revenus · factures · encaissements · charges">
        <Segmented
          options={[
            { value: "revenue", label: "Revenus" },
            { value: "invoices", label: "Factures" },
            { value: "payments", label: "Paiements" },
            { value: "expenses", label: "Charges" },
          ]}
          value={tab}
          onChange={onTab}
        />
      </PageTitle>
      {error && !data && <Empty title="Finances indisponibles">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[460px]" />}
      {data && !data.ready && <SetupNotice what="factures numérotées et suivi des charges" />}
      {data && tab === "revenue" && <Revenue data={data} />}
      {data && tab === "invoices" && <Invoices data={data} reload={reload} />}
      {data && tab === "payments" && <Payments data={data} reload={reload} />}
      {data && tab === "expenses" && <Expenses data={data} reload={reload} />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Revenue({ data }: { data: Finance }) {
  const { fmt, convert, cur } = useMoney();
  const [months, setMonths] = useState(12);
  const since = months ? new Date(new Date().getFullYear(), new Date().getMonth() - months + 1, 1).toISOString().slice(0, 10) : "";
  const sales = data.sales.filter((s) => !s.cancelled && (!since || s.createdAt >= since));
  const expenses = data.expenses.filter((e) => !since || e.date >= since);

  const inEur = (amount: number, cur: string) => convert(amount, cur) / convert(1, "EUR"); // normalise to EUR
  const revenue = sales.reduce((s, x) => s + inEur(x.total, x.currency), 0);
  const cashed = sales.filter((x) => x.paid).reduce((s, x) => s + inEur(x.total, x.currency), 0);
  const spent = expenses.reduce((s, x) => s + inEur(x.amount, x.currency), 0);
  const aov = sales.length ? revenue / sales.length : 0;

  const series = useMemo(() => {
    const keys: string[] = [];
    const n = months || 12;
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) keys.push(new Date(now.getFullYear(), now.getMonth() - i, 15).toISOString().slice(0, 7));
    const m = new Map(keys.map((k) => [k, { site: 0, b2b: 0, cashed: 0, exp: 0 }]));
    for (const s of data.sales) {
      const b = m.get(monthKey(s.createdAt));
      if (!b || s.cancelled) continue;
      const v = inEur(s.total, s.currency);
      if (s.source === "B2B") b.b2b += v;
      else b.site += v;
      if (s.paid) b.cashed += v;
    }
    for (const e of data.expenses) if (m.has(monthKey(e.date))) m.get(monthKey(e.date))!.exp += inEur(e.amount, e.currency);
    return keys.map((k) => ({
      k,
      ...m.get(k)!,
      rev: m.get(k)!.site + m.get(k)!.b2b,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, months]);
  const disp = (eur: number) => convert(eur, "EUR");
  const compactDisp = (n: number) => fmt(n, cur, { compact: true });
  const byCat = Object.entries(
    expenses.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + inEur(e.amount, e.currency);
      return acc;
    }, {}),
  )
    .map(([k, v]) => ({ name: CAT_LABEL[k] || k, value: v }))
    .sort((a, b) => b.value - a.value);
  const margin = revenue ? ((revenue - spent) / revenue) * 100 : 0;
  const best = [...series].sort((a, b) => b.rev - a.rev)[0];

  const byChannel = [
    {
      name: "Boutique en ligne",
      value: sales.filter((s) => s.source === "SHOP").reduce((t, s) => t + inEur(s.total, s.currency), 0),
    },
    {
      name: "Atelier B2B",
      value: sales.filter((s) => s.source === "B2B").reduce((t, s) => t + inEur(s.total, s.currency), 0),
    },
  ];
  const topClients = Object.values(
    sales.reduce<Record<string, { name: string; value: number }>>((acc, s) => {
      const k = s.company || s.customer;
      acc[k] = acc[k] || { name: k, value: 0 };
      acc[k].value += inEur(s.total, s.currency);
      return acc;
    }, {}),
  )
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return (
    <>
      <div className="flex justify-end">
        <Segmented options={PERIODS} value={months} onChange={setMonths} size="sm" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#161513] p-4 text-[#faf8f5] sm:p-5">
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full border border-[#c5a059]/25" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Chiffre d&apos;affaires</p>
          <p className="mt-2.5 font-termina text-[20px] leading-none tabular-nums sm:text-[22px]">{fmt(revenue, "EUR", { compact: true })}</p>
          <p className="mt-2 text-[11px] text-white/50">{sales.length} commandes TTC</p>
        </div>
        <Stat
          label="Encaissé"
          value={fmt(cashed, "EUR", { compact: true })}
          hint={`${revenue ? Math.round((cashed / revenue) * 100) : 0} % du CA`}
          tone="green"
        />
        <Stat label="Charges" value={fmt(spent, "EUR", { compact: true })} hint={`${expenses.length} dépense(s)`} />
        <Stat
          label="Résultat (encaissé − charges)"
          value={fmt(cashed - spent, "EUR", { compact: true })}
          hint={`panier moyen ${fmt(aov)}`}
          tone={cashed - spent >= 0 ? "gold" : "red"}
        />
      </div>

      <Card
        title="Chiffre d'affaires par mois"
        subtitle={`Commandé hors annulations, en ${cur} · boutique et atelier B2B empilés, charges en pointillé`}
        action={
          best && best.rev > 0 ? (
            <span className="hidden rounded-full bg-[#faf8f5] px-2.5 py-1 text-[11px] text-[#161513]/60 sm:inline">
              Meilleur mois <b className="capitalize text-[#161513]">{monthLabel(best.k)}</b>
            </span>
          ) : null
        }
      >
        <Columns
          label="Chiffre d'affaires par mois"
          data={series.map((x) => ({
            label: monthLabel(x.k),
            values: { site: disp(x.site), b2b: disp(x.b2b), exp: disp(x.exp) },
          }))}
          series={[
            { key: "b2b", name: "Atelier B2B", color: "#161513" },
            { key: "site", name: "Boutique en ligne", color: "#c5a059" },
          ]}
          line={{ key: "exp", name: "Charges", color: "#a3402a" }}
          format={compactDisp}
          height={250}
        />
        <div className="mt-3">
          <Legend3 />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Santé financière" subtitle="Sur la période sélectionnée">
          <div className="flex items-center gap-5">
            <Ring value={revenue ? cashed / revenue : 0} color="#2f6b3f">
              <span className="font-termina text-[17px] leading-none tabular-nums">{revenue ? Math.round((cashed / revenue) * 100) : 0}%</span>
              <span className="mt-1 text-[9px] uppercase tracking-wider text-[#161513]/45">encaissé</span>
            </Ring>
            <Ring value={Math.max(0, margin) / 100} color="#c5a059">
              <span className="font-termina text-[17px] leading-none tabular-nums">{Math.round(margin)}%</span>
              <span className="mt-1 text-[9px] uppercase tracking-wider text-[#161513]/45">marge</span>
            </Ring>
          </div>
          <dl className="mt-4 space-y-1.5 text-[12px]">
            <div className="flex justify-between">
              <dt className="text-[#161513]/55">Reste à encaisser</dt>
              <dd className="font-semibold tabular-nums">{fmt(revenue - cashed, "EUR", { compact: true })}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#161513]/55">Panier moyen</dt>
              <dd className="font-semibold tabular-nums">{fmt(aov)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#161513]/55">Charges / CA</dt>
              <dd className="font-semibold tabular-nums">{revenue ? Math.round((spent / revenue) * 100) : 0} %</dd>
            </div>
          </dl>
        </Card>
        <Card title="Par canal" subtitle="Part du chiffre d'affaires">
          <SegmentBar
            items={[
              {
                key: "b2b",
                name: "Atelier B2B",
                color: "#161513",
                value: disp(byChannel[1].value),
              },
              {
                key: "site",
                name: "Boutique en ligne",
                color: "#c5a059",
                value: disp(byChannel[0].value),
              },
            ]}
            format={compactDisp}
          />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#161513]/45">Charges par poste</p>
          <div className="mt-2">
            <BarList items={byCat.slice(0, 4)} format={(n) => fmt(n, "EUR", { compact: true })} empty="Aucune dépense" />
          </div>
        </Card>
        <Card title="Meilleurs clients">
          <BarList items={topClients} format={(n) => fmt(n, "EUR", { compact: true })} empty="Aucune vente sur la période" />
        </Card>
      </div>

      <Card title="Compte de résultat mensuel" subtitle="Encaissé = commandes payées ou facturées payées · résultat = encaissé − charges" padded={false}>
        <div className="kx-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead>
              <tr className="border-b border-[#efe9df] bg-[#faf8f5] text-[10px] uppercase tracking-[0.14em] text-[#161513]/45">
                <th className="px-5 py-2.5 text-left font-semibold">Mois</th>
                <th className="px-4 py-2.5 text-right font-semibold">Boutique</th>
                <th className="px-4 py-2.5 text-right font-semibold">B2B</th>
                <th className="px-4 py-2.5 text-right font-semibold">CA total</th>
                <th className="px-4 py-2.5 text-right font-semibold">Encaissé</th>
                <th className="px-4 py-2.5 text-right font-semibold">Charges</th>
                <th className="px-5 py-2.5 text-right font-semibold">Résultat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1ece3]">
              {[...series]
                .reverse()
                .filter((x) => x.rev || x.exp)
                .map((x) => {
                  const res = x.cashed - x.exp;
                  return (
                    <tr key={x.k} className="hover:bg-[#faf8f5]">
                      <td className="px-5 py-2.5 capitalize">{monthLabel(x.k)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#161513]/70">{x.site ? fmt(x.site) : "—"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#161513]/70">{x.b2b ? fmt(x.b2b) : "—"}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{x.rev ? fmt(x.rev) : "—"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#2f6b3f]">{x.cashed ? fmt(x.cashed) : "—"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#a3402a]">{x.exp ? fmt(x.exp) : "—"}</td>
                      <td className={`px-5 py-2.5 text-right font-semibold tabular-nums ${res >= 0 ? "text-[#161513]" : "text-[#a3402a]"}`}>
                        {x.rev || x.exp ? fmt(res) : "—"}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#e5dfd5] bg-[#faf8f5] font-semibold">
                <td className="px-5 py-3">Total</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(series.reduce((t, x) => t + x.site, 0))}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(series.reduce((t, x) => t + x.b2b, 0))}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(series.reduce((t, x) => t + x.rev, 0))}</td>
                <td className="px-4 py-3 text-right tabular-nums text-[#2f6b3f]">{fmt(series.reduce((t, x) => t + x.cashed, 0))}</td>
                <td className="px-4 py-3 text-right tabular-nums text-[#a3402a]">{fmt(series.reduce((t, x) => t + x.exp, 0))}</td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(series.reduce((t, x) => t + x.cashed - x.exp, 0))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </>
  );
}

function Legend3() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#161513]/60">
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-[3px] bg-[#161513]" /> Atelier B2B
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-[3px] bg-[#c5a059]" /> Boutique en ligne
      </li>
      <li className="flex items-center gap-1.5">
        <svg width="16" height="8" aria-hidden>
          <path d="M0 4 H16" stroke="#a3402a" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        Charges
      </li>
    </ul>
  );
}

// ---------------------------------------------------------------------------

function Invoices({ data, reload }: { data: Finance; reload: () => void }) {
  const { fmt } = useMoney();
  const toast = useToast();
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const toInvoice = data.sales.filter((s) => !s.cancelled && !s.invoiceId);

  const list = data.invoices.filter(
    (i) =>
      (status === "ALL" || i.status === status) &&
      (!q || [i.number, i.orderRef, i.customerName, i.customerCompany].some((f) => f && f.toLowerCase().includes(q.toLowerCase()))),
  );

  const issue = async (s: Sale) => {
    setBusy(s.id);
    const r = await send<{ invoice: { number: string } }>("/api/admin/finance", "POST", { action: "create_invoice", source: s.source, orderId: s.id });
    setBusy(null);
    if (r.success) {
      toast(`Facture ${r.invoice.number} émise`);
      reload();
    } else toast(r.error || "Erreur", "error");
  };
  const update = async (i: Invoice, patch: Record<string, unknown>, msg: string) => {
    setBusy(i.id);
    const r = await send("/api/admin/finance", "POST", {
      action: "update_invoice",
      id: i.id,
      ...patch,
    });
    setBusy(null);
    if (r.success) {
      toast(msg);
      reload();
    } else toast(r.error || "Erreur", "error");
  };

  return (
    <>
      {toInvoice.length > 0 && data.ready && (
        <Card
          title={`Commandes à facturer · ${toInvoice.length}`}
          subtitle="Numérotation chronologique continue, TVA calculée depuis les montants TTC"
          padded={false}
        >
          <ul className="divide-y divide-[#efe9df]">
            {toInvoice.slice(0, 8).map((s) => (
              <li key={`${s.source}-${s.id}`} className="flex items-center gap-3 px-5 py-3">
                <Badge tone={s.source === "B2B" ? "ink" : "neutral"}>{s.source === "B2B" ? "B2B" : "Site"}</Badge>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{s.company || s.customer}</span>
                  <span className="block font-mono text-[10px] text-[#161513]/45">
                    {s.reference} · {timeAgo(s.createdAt)}
                  </span>
                </span>
                <span className="text-[13px] font-semibold tabular-nums">{fmt(s.total, s.currency)}</span>
                <Button onClick={() => issue(s)} disabled={busy === s.id}>
                  {busy === s.id ? "…" : "Émettre"}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips
          value={status}
          onChange={setStatus}
          items={[
            { value: "ALL", label: "Toutes", count: data.invoices.length },
            {
              value: "ISSUED",
              label: "À encaisser",
              count: data.invoices.filter((i) => i.status === "ISSUED").length,
            },
            {
              value: "PAID",
              label: "Payées",
              count: data.invoices.filter((i) => i.status === "PAID").length,
            },
            {
              value: "CANCELLED",
              label: "Annulées",
              count: data.invoices.filter((i) => i.status === "CANCELLED").length,
            },
          ]}
        />
        <div className="flex gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="N°, client, commande…" />
          <Button
            onClick={() =>
              downloadCsv(`kansotex-factures-${new Date().toISOString().slice(0, 10)}.csv`, [
                ["Numéro", "Date", "Client", "Société", "ICE", "Commande", "HT", "TVA", "TTC", "Devise", "Statut", "Paiement", "Payée le"],
                ...list.map((i) => [
                  i.number,
                  i.createdAt.slice(0, 10),
                  i.customerName,
                  i.customerCompany,
                  i.customerIce,
                  i.orderRef,
                  i.totalHt,
                  i.tva,
                  i.totalTtc,
                  i.currency,
                  INV_META[i.status]?.label,
                  i.paymentMethod,
                  i.paidAt?.slice(0, 10),
                ]),
              ])
            }
            disabled={!list.length}
          >
            CSV comptable
          </Button>
        </div>
      </div>

      {list.length === 0 ? (
        <Empty title="Aucune facture">
          {data.ready ? "Émettez une facture depuis une commande ci-dessus ou depuis l'atelier." : "Activez les tables financières pour émettre des factures."}
        </Empty>
      ) : (
        <Table
          head={["Facture", "Client", { label: "HT", align: "right" }, { label: "TVA", align: "right" }, { label: "TTC", align: "right" }, "Statut", ""]}
          minWidth={920}
        >
          {list.map((i) => (
            <tr key={i.id} className={rowCls}>
              <td className={tdCls}>
                <p className="font-mono text-[12px] font-bold">{i.number}</p>
                <p className="text-[11px] text-[#161513]/45">
                  {dateTime(i.createdAt)} · {i.orderRef}
                </p>
              </td>
              <td className={tdCls}>
                <p className="font-medium">{i.customerCompany || i.customerName}</p>
                {i.customerIce && <p className="font-mono text-[10px] text-[#161513]/45">ICE {i.customerIce}</p>}
              </td>
              <td className={`${tdCls} text-right tabular-nums text-[#161513]/70`}>{fmt(i.totalHt, i.currency)}</td>
              <td className={`${tdCls} text-right tabular-nums text-[#161513]/50`}>{fmt(i.tva, i.currency)}</td>
              <td className={`${tdCls} text-right font-semibold tabular-nums`}>{fmt(i.totalTtc, i.currency)}</td>
              <td className={tdCls}>
                <Badge tone={INV_META[i.status]?.tone || "gold"}>{INV_META[i.status]?.label || i.status}</Badge>
              </td>
              <td className={`${tdCls} text-right`}>
                <div className="flex justify-end gap-1.5">
                  <Button href={`/fr/admin/factures/${i.id}`} className="!h-8 !px-3">
                    Imprimer
                  </Button>
                  {i.status === "ISSUED" && (
                    <Button className="!h-8 !px-3" disabled={busy === i.id} onClick={() => update(i, { status: "PAID" }, `${i.number} marquée payée`)}>
                      Payée
                    </Button>
                  )}
                  {i.status !== "CANCELLED" && (
                    <button
                      type="button"
                      disabled={busy === i.id}
                      onClick={() => update(i, { status: "CANCELLED" }, `${i.number} annulée`)}
                      className="px-2 text-[11px] text-[#a3402a] underline-offset-4 hover:underline cursor-pointer"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

function Payments({ data, reload }: { data: Finance; reload: () => void }) {
  const { fmt, convert } = useMoney();
  const toast = useToast();
  const [view, setView] = useState<"due" | "cashed">("due");
  const [pay, setPay] = useState<Invoice | null>(null);
  const [method, setMethod] = useState("transfer");
  const live = data.sales.filter((s) => !s.cancelled);
  const due = live.filter((s) => !s.paid);
  const cashed = live.filter((s) => s.paid);
  const inEur = (a: number, c: string) => convert(a, c) / convert(1, "EUR");
  const sum = (l: Sale[]) => l.reduce((t, s) => t + inEur(s.total, s.currency), 0);
  const [now] = useState(() => Date.now());
  const age = (d: string) => Math.floor((now - new Date(d).getTime()) / 86400000);
  const late = due.filter((s) => age(s.createdAt) > 30);

  const methods = Object.values(
    cashed.reduce<Record<string, { name: string; value: number }>>((acc, s) => {
      const k = PAYMENT_LABEL[s.paymentMethod || ""] || (s.source === "B2B" ? "Facture pro" : "Non précisé");
      acc[k] = acc[k] || { name: k, value: 0 };
      acc[k].value += inEur(s.total, s.currency);
      return acc;
    }, {}),
  ).sort((a, b) => b.value - a.value);

  const markPaid = async () => {
    if (!pay) return;
    const r = await send("/api/admin/finance", "POST", {
      action: "update_invoice",
      id: pay.id,
      status: "PAID",
      paymentMethod: method,
    });
    if (r.success) {
      toast(`Encaissement enregistré — ${pay.number}`);
      setPay(null);
      reload();
    } else toast(r.error || "Erreur", "error");
  };

  const list = view === "due" ? due : cashed;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="À encaisser" value={fmt(sum(due), "EUR", { compact: true })} hint={`${due.length} commande(s)`} tone="gold" />
        <Stat
          label="En retard (> 30 j)"
          value={fmt(sum(late), "EUR", { compact: true })}
          hint={`${late.length} commande(s)`}
          tone={late.length ? "red" : undefined}
        />
        <Stat label="Encaissé" value={fmt(sum(cashed), "EUR", { compact: true })} hint={`${cashed.length} commande(s)`} tone="green" />
        <Stat label="Factures ouvertes" value={data.invoices.filter((i) => i.status === "ISSUED").length} hint="émises, non réglées" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <Segmented
            options={[
              { value: "due", label: `À encaisser · ${due.length}` },
              { value: "cashed", label: `Encaissé · ${cashed.length}` },
            ]}
            value={view}
            onChange={setView}
          />
          {list.length === 0 ? (
            <Empty title={view === "due" ? "Tout est encaissé" : "Aucun encaissement"} />
          ) : (
            <Table head={["Commande", "Client", "Mode", { label: "Montant", align: "right" }, ""]} minWidth={680}>
              {list.map((s) => {
                const inv = data.invoices.find((i) => i.id === s.invoiceId);
                const a = age(s.createdAt);
                return (
                  <tr key={`${s.source}-${s.id}`} className={rowCls}>
                    <td className={tdCls}>
                      <p className="font-mono text-[12px] font-semibold">{s.reference}</p>
                      <p className={`text-[11px] ${view === "due" && a > 30 ? "font-semibold text-[#a3402a]" : "text-[#161513]/45"}`}>
                        {s.source === "B2B" ? "Atelier B2B" : "Site"} · {view === "due" ? `${a} j` : timeAgo(s.createdAt)}
                      </p>
                    </td>
                    <td className={tdCls}>{s.company || s.customer}</td>
                    <td className={`${tdCls} text-[12px] text-[#161513]/60`}>
                      {PAYMENT_LABEL[s.paymentMethod || ""] || (s.source === "B2B" ? "Facture pro" : "—")}
                    </td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}>{fmt(s.total, s.currency)}</td>
                    <td className={`${tdCls} text-right`}>
                      {view === "due" && inv && inv.status === "ISSUED" && (
                        <Button className="!h-8 !px-3" onClick={() => setPay(inv)}>
                          Encaisser
                        </Button>
                      )}
                      {view === "due" && !inv && <span className="text-[11px] text-[#161513]/40">non facturée</span>}
                      {inv && view === "cashed" && <span className="font-mono text-[10px] text-[#161513]/45">{inv.number}</span>}
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </div>
        <Card title="Encaissé par mode de paiement">
          <BarList items={methods} format={(n) => fmt(n, "EUR", { compact: true })} empty="Aucun encaissement" />
          <p className="mt-4 text-[11px] leading-relaxed text-[#161513]/45">
            Une commande du site est comptée encaissée au statut « Payée », « Expédiée » ou « Livrée », ou quand sa facture est marquée payée.
          </p>
        </Card>
      </div>

      <Modal
        open={!!pay}
        onClose={() => setPay(null)}
        eyebrow="Encaissement"
        title={`Facture ${pay?.number}`}
        footer={
          <>
            <Button onClick={() => setPay(null)}>Annuler</Button>
            <Button variant="primary" onClick={markPaid}>
              Confirmer l&apos;encaissement
            </Button>
          </>
        }
      >
        {pay && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#faf8f5] px-4 py-3 text-[13px]">
              {pay.customerCompany || pay.customerName} — <b>{fmt(pay.totalTtc, pay.currency)}</b>
            </div>
            <Field label="Mode de paiement">
              <Select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                options={[
                  { value: "transfer", label: "Virement bancaire" },
                  { value: "cheque", label: "Chèque" },
                  { value: "cash", label: "Espèces" },
                  { value: "cod", label: "Paiement à la livraison" },
                  { value: "card", label: "Carte bancaire" },
                ]}
              />
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}

// ---------------------------------------------------------------------------

function Expenses({ data, reload }: { data: Finance; reload: () => void }) {
  const { fmt, convert } = useMoney();
  const toast = useToast();
  const [now] = useState(() => Date.now());
  const today = new Date(now).toISOString().slice(0, 10);
  const blank = {
    date: today,
    category: "FOURNISSEUR",
    label: "",
    supplier: "",
    amount: "",
    currency: "MAD",
    note: "",
  };
  const [f, setF] = useState(blank);
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<Expense | null>(null);
  const [cat, setCat] = useState("ALL");
  const inEur = (a: number, c: string) => convert(a, c) / convert(1, "EUR");

  const save = async () => {
    const r = await send("/api/admin/finance", "POST", {
      action: "add_expense",
      ...f,
    });
    if (r.success) {
      toast("Dépense enregistrée");
      setF(blank);
      setOpen(false);
      reload();
    } else toast(r.error || "Erreur", "error");
  };
  const remove = async () => {
    if (!del) return;
    const r = await send("/api/admin/finance", "POST", {
      action: "delete_expense",
      id: del.id,
    });
    if (r.success) {
      toast("Dépense supprimée");
      setDel(null);
      reload();
    } else toast(r.error || "Erreur", "error");
  };

  const list = data.expenses.filter((e) => cat === "ALL" || e.category === cat);
  const month = today.slice(0, 7);
  const byCat = Object.entries(CAT_LABEL)
    .map(([k, name]) => ({
      name,
      value: data.expenses.filter((e) => e.category === k).reduce((t, e) => t + inEur(e.amount, e.currency), 0),
    }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Ce mois-ci"
          value={fmt(
            data.expenses.filter((e) => e.date.startsWith(month)).reduce((t, e) => t + inEur(e.amount, e.currency), 0),
            "EUR",
            { compact: true },
          )}
        />
        <Stat
          label="12 derniers mois"
          value={fmt(
            data.expenses.filter((e) => e.date >= new Date(now - 365 * 864e5).toISOString().slice(0, 10)).reduce((t, e) => t + inEur(e.amount, e.currency), 0),
            "EUR",
            { compact: true },
          )}
        />
        <Stat label="Postes" value={byCat.length} hint="catégories utilisées" />
        <div className="flex items-center justify-center rounded-2xl border border-dashed border-[#c5a059]/60 bg-[#faf6ec] p-4">
          <Button variant="primary" onClick={() => setOpen(true)} disabled={!data.ready}>
            + Saisir une dépense
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <Chips
            value={cat}
            onChange={setCat}
            items={[
              { value: "ALL", label: "Toutes", count: data.expenses.length },
              ...Object.entries(CAT_LABEL).map(([value, label]) => ({
                value,
                label,
                count: data.expenses.filter((e) => e.category === value).length,
              })),
            ]}
          />
          {list.length === 0 ? (
            <Empty title="Aucune dépense">Saisissez achats de tissus, façon atelier, campagnes et frais d&apos;envoi pour suivre votre marge réelle.</Empty>
          ) : (
            <Table head={["Date", "Libellé", "Catégorie", { label: "Montant", align: "right" }, ""]} minWidth={640}>
              {list.map((e) => (
                <tr key={e.id} className={rowCls}>
                  <td className={`${tdCls} whitespace-nowrap text-[12px] text-[#161513]/60`}>
                    {new Date(`${e.date}T12:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className={tdCls}>
                    <p className="font-medium">{e.label}</p>
                    <p className="text-[11px] text-[#161513]/45">{[e.supplier, e.note, e.author && `par ${e.author}`].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className={tdCls}>
                    <Badge>{CAT_LABEL[e.category] || e.category}</Badge>
                  </td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                    {new Intl.NumberFormat("fr-FR", {
                      maximumFractionDigits: 2,
                    }).format(e.amount)}{" "}
                    {e.currency}
                  </td>
                  <td className={`${tdCls} text-right`}>
                    <button type="button" onClick={() => setDel(e)} className="text-[11px] text-[#a3402a] hover:underline cursor-pointer">
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </div>
        <Card title="Répartition des charges">
          <BarList items={byCat} format={(n) => fmt(n, "EUR", { compact: true })} empty="Aucune dépense saisie" />
        </Card>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Charges"
        title="Nouvelle dépense"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={save} disabled={!f.label || !Number(f.amount)}>
              Enregistrer
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Libellé" className="sm:col-span-2">
            <Input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Achat lin lavé — 120 m" autoFocus />
          </Field>
          <Field label="Catégorie">
            <Select
              value={f.category}
              onChange={(e) => setF({ ...f, category: e.target.value })}
              options={Object.entries(CAT_LABEL).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </Field>
          <Field label="Date">
            <Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Montant">
            <Input type="number" min="0" step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          </Field>
          <Field label="Devise">
            <Select
              value={f.currency}
              onChange={(e) => setF({ ...f, currency: e.target.value })}
              options={["MAD", "EUR", "USD"].map((c) => ({
                value: c,
                label: c,
              }))}
            />
          </Field>
          <Field label="Fournisseur">
            <Input value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} />
          </Field>
          <Field label="Note">
            <Textarea rows={1} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          </Field>
        </div>
      </Modal>
      <Modal
        open={!!del}
        onClose={() => setDel(null)}
        eyebrow="Confirmation"
        title="Supprimer cette dépense ?"
        footer={
          <>
            <Button onClick={() => setDel(null)}>Annuler</Button>
            <Button variant="primary" onClick={remove} className="!bg-[#8a3220]">
              Supprimer définitivement
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#161513]/70">
          « {del?.label} » — {del?.amount} {del?.currency}. Cette suppression est définitive.
        </p>
      </Modal>
    </>
  );
}
