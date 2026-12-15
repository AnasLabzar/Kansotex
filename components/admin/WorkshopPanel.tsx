"use client";

import { useState } from "react";
import { useApi } from "./useApi";
import { Button, dateTime, Empty, PageTitle, Segmented, Skeleton, timeAgo } from "./ui";
import { Badge, Drawer, rowCls, send, Stat, Table, tdCls, useMoney, useToast } from "./kit";
import { SegmentBar } from "./insights";

type B2BOrder = {
  id: string;
  reference: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string;
    company: string | null;
    email: string | null;
    role: string | null;
    ice: string | null;
    discount: number;
  } | null;
  lines: {
    variantId: string;
    quantity: number;
    unitPrice: number;
    label: string;
  }[];
  segment?: "B2B" | "B2C";
  test?: boolean;
};
type Quote = {
  id: string;
  reference: string;
  status: string;
  pdfUrl: string | null;
  createdAt: string;
  customer: B2BOrder["customer"];
};
type Workshop = { orders: B2BOrder[]; quotes: Quote[] };

export const B2B_META: Record<string, { label: string; dot: string; hint: string }> = {
  PENDING: {
    label: "En attente",
    dot: "#c5a059",
    hint: "à valider avec le client",
  },
  PAID: { label: "Acompte reçu", dot: "#2f7a45", hint: "prêt à lancer" },
  PROCESSING: {
    label: "En confection",
    dot: "#3d6b8c",
    hint: "coupe & couture atelier",
  },
  SHIPPED: { label: "Expédiée", dot: "#6d5aa8", hint: "Amana / Chronopost" },
  DELIVERED: { label: "Livrée", dot: "#161513", hint: "chantier terminé" },
  CANCELLED: { label: "Annulée", dot: "#b4442a", hint: "" },
};
const FLOW = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];
const QUOTE_META: Record<string, { label: string; tone: "neutral" | "blue" | "green" | "red" }> = {
  DRAFT: { label: "Brouillon", tone: "neutral" },
  SENT: { label: "Envoyé", tone: "blue" },
  ACCEPTED: { label: "Accepté", tone: "green" },
  REJECTED: { label: "Refusé", tone: "red" },
};
const ROLE_LABEL: Record<string, string> = {
  HOTEL: "Hôtellerie",
  ARCHITECT: "Architecte",
  DECORATOR: "Décorateur",
  CUSTOMER: "Particulier",
};

export function WorkshopPanel({ onGo }: { onGo: (s: "finance-invoices") => void }) {
  const { data, loading, error, reload, setData } = useApi<Workshop & { success: boolean }>("/api/admin/workshop");
  const { fmt: money } = useMoney();
  const toast = useToast();
  const [view, setView] = useState<"board" | "quotes">("board");
  const [open, setOpen] = useState<B2BOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const setStatus = async (kind: "order" | "quote", id: string, status: string) => {
    setBusy(true);
    const r = await send("/api/admin/workshop", "PATCH", { kind, id, status });
    setBusy(false);
    if (!r.success) return toast(r.error || "Erreur", "error");
    toast(`Statut : ${kind === "order" ? B2B_META[status]?.label : QUOTE_META[status]?.label}`);
    if (data && kind === "order") {
      const orders = data.orders.map((o) => (o.id === id ? { ...o, status } : o));
      setData({ ...data, orders });
      if (open?.id === id) setOpen({ ...open, status });
    } else reload();
  };

  const invoice = async (o: B2BOrder) => {
    setBusy(true);
    const r = await send<{ invoice: { number: string } }>("/api/admin/finance", "POST", { action: "create_invoice", source: "B2B", orderId: o.id });
    setBusy(false);
    if (r.success) {
      toast(`Facture ${r.invoice.number} émise`);
      onGo("finance-invoices");
    } else toast(r.error || "Erreur", "error");
  };

  const orders = data?.orders || [];
  const active = orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status));
  const backlog = active.reduce((t, o) => t + o.totalAmount, 0);
  const live = orders.filter((o) => o.status !== "CANCELLED");
  const ticket = live.length ? live.reduce((t, o) => t + o.totalAmount, 0) / live.length : 0;
  const delivered = orders.filter((o) => o.status === "DELIVERED");
  const leadDays = delivered.length
    ? delivered.reduce((t, o) => t + Math.max(0, new Date(o.updatedAt).getTime() - new Date(o.createdAt).getTime()), 0) / delivered.length / 86_400_000
    : 0;
  const quotes = data?.quotes || [];
  const decided = quotes.filter((q) => q.status === "ACCEPTED" || q.status === "REJECTED");
  const winRate = decided.length ? (quotes.filter((q) => q.status === "ACCEPTED").length / decided.length) * 100 : 0;

  return (
    <div className="space-y-5">
      <PageTitle title="Chantiers" eyebrow="Confection & commandes B2B">
        <Segmented
          options={[
            { value: "board", label: `Atelier · ${active.length}` },
            { value: "quotes", label: `Devis · ${data?.quotes.length ?? 0}` },
          ]}
          value={view}
          onChange={setView}
        />
      </PageTitle>

      {error && !data && <Empty title="Atelier indisponible">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}

      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Carnet en cours" value={money(backlog, "EUR", { compact: true })} hint={`${active.length} chantier(s) ouverts`} tone="gold" />
          <Stat label="Ticket moyen" value={money(ticket, "EUR", { compact: true })} hint="par commande B2B" />
          <Stat label="Délai moyen" value={leadDays ? `${Math.round(leadDays)} j` : "—"} hint="commande → livraison" />
          <Stat
            label="Devis gagnés"
            value={decided.length ? `${Math.round(winRate)} %` : "—"}
            hint={`${decided.length} devis tranché(s)`}
            tone={winRate >= 50 ? "green" : undefined}
          />
        </div>
      )}

      {data && view === "board" && active.length > 0 && (
        <div className="rounded-2xl border border-[#e5dfd5] bg-white p-4 sm:p-5">
          <p className="mb-3 text-[13px] font-semibold">Valeur du carnet par étape</p>
          <SegmentBar
            items={FLOW.filter((s) => s !== "DELIVERED").map((s) => ({
              key: s,
              name: B2B_META[s].label,
              color: B2B_META[s].dot,
              value: orders.filter((o) => o.status === s).reduce((t, o) => t + o.totalAmount, 0),
            }))}
            format={(n) => money(n, "EUR", { compact: true })}
          />
        </div>
      )}

      {data && view === "board" && (
        <>
          <div className="kx-scroll -mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
            <div className="grid min-w-[1040px] grid-cols-5 gap-3">
              {FLOW.map((s) => {
                const col = orders.filter((o) => o.status === s);
                const meta = B2B_META[s];
                return (
                  <div key={s} className="flex flex-col rounded-2xl border border-[#e5dfd5] bg-[#f3efe7]/60">
                    <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
                      <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/70">
                        <span className="h-2 w-2 rounded-full" style={{ background: meta.dot }} />
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-[#161513]/40">{col.length}</span>
                    </div>
                    <p className="flex items-center justify-between gap-2 px-4 pb-3 text-[10px] text-[#161513]/40">
                      <span className="truncate">{meta.hint}</span>
                      {col.length > 0 && (
                        <b className="shrink-0 tabular-nums text-[#161513]/60">
                          {money(
                            col.reduce((t, o) => t + o.totalAmount, 0),
                            "EUR",
                            { compact: true },
                          )}
                        </b>
                      )}
                    </p>
                    <div className="flex-1 space-y-2 px-2.5 pb-3">
                      {col.length === 0 && (
                        <div className="rounded-xl border border-dashed border-[#e0d8ca] py-6 text-center text-[11px] text-[#161513]/30">—</div>
                      )}
                      {col.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setOpen(o)}
                          className="block w-full rounded-xl border border-[#e5dfd5] bg-white p-3.5 text-left shadow-[0_1px_0_rgba(22,21,19,0.04)] transition hover:-translate-y-0.5 hover:border-[#c5a059]/60 hover:shadow-[0_14px_30px_-20px_rgba(22,21,19,0.4)] cursor-pointer"
                        >
                          <p className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold text-[#161513]/45">
                            {o.reference}
                            <span className="flex gap-1 font-sans">
                              {o.test && (
                                <span className="rounded bg-[#f7e6e1] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#8a3220]">
                                  Démo
                                </span>
                              )}
                              {o.segment && <span className="rounded bg-[#f3eee5] px-1.5 py-0.5 text-[9px] font-semibold text-[#161513]/60">{o.segment}</span>}
                            </span>
                          </p>
                          <p className="mt-1 truncate text-[13px] font-semibold">{o.customer?.company || o.customer?.name || "Client"}</p>
                          {o.customer?.company && <p className="truncate text-[11px] text-[#161513]/50">{o.customer.name}</p>}
                          <div className="mt-3 flex items-end justify-between">
                            <span className="font-termina text-[13px] tabular-nums">{money(o.totalAmount, "EUR", { compact: true })}</span>
                            <span className="text-[10px] text-[#161513]/40">{timeAgo(o.createdAt)}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {orders.some((o) => o.status === "CANCELLED") && (
            <p className="text-[11px] text-[#161513]/45">
              {orders.filter((o) => o.status === "CANCELLED").length} commande(s) annulée(s) masquée(s) du tableau.
            </p>
          )}
        </>
      )}

      {data && view === "quotes" && (
        <>
          {data.quotes.length === 0 ? (
            <Empty title="Aucun devis en base">
              Les devis atelier enregistrés apparaîtront ici. Les demandes de devis envoyées depuis le site sont dans Ventes › Demandes.
            </Empty>
          ) : (
            <Table head={["Devis", "Client", "Créé", "Statut", ""]}>
              {data.quotes.map((q) => (
                <tr key={q.id} className={rowCls}>
                  <td className={`${tdCls} font-mono text-[12px] font-semibold`}>{q.reference}</td>
                  <td className={tdCls}>
                    <p className="font-medium">{q.customer?.company || q.customer?.name || "—"}</p>
                    <p className="text-[11px] text-[#161513]/45">{q.customer?.email}</p>
                  </td>
                  <td className={`${tdCls} text-[12px] text-[#161513]/55`}>{dateTime(q.createdAt)}</td>
                  <td className={tdCls}>
                    <select
                      value={q.status}
                      disabled={busy}
                      onChange={(e) => setStatus("quote", q.id, e.target.value)}
                      className="rounded-full border border-[#e5dfd5] bg-white px-3 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      {Object.entries(QUOTE_META).map(([v, m]) => (
                        <option key={v} value={v}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={`${tdCls} text-right`}>{q.pdfUrl && <Button href={q.pdfUrl}>PDF</Button>}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}

      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        eyebrow="Commande atelier B2B"
        title={open?.reference}
        footer={
          open && (
            <>
              <Button onClick={() => invoice(open)} disabled={busy} className="mr-auto">
                Émettre la facture
              </Button>
              {open.status !== "CANCELLED" && open.status !== "DELIVERED" && (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() => setStatus("order", open.id, FLOW[Math.min(FLOW.indexOf(open.status) + 1, FLOW.length - 1)])}
                >
                  Étape suivante → {B2B_META[FLOW[Math.min(FLOW.indexOf(open.status) + 1, FLOW.length - 1)]]?.label}
                </Button>
              )}
            </>
          )
        }
      >
        {open && (
          <>
            <div className="rounded-2xl bg-[#161513] p-5 text-[#faf8f5]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5a059]">Montant TTC</p>
              <p className="mt-2 font-termina text-[26px] tabular-nums">{money(open.totalAmount)}</p>
              <p className="mt-1 text-[11px] text-white/50">Créée {dateTime(open.createdAt)}</p>
            </div>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Avancement</h3>
              <ol className="space-y-1">
                {FLOW.map((s, i) => {
                  const idx = FLOW.indexOf(open.status);
                  const done = open.status !== "CANCELLED" && i <= idx;
                  return (
                    <li key={s}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus("order", open.id, s)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition cursor-pointer ${s === open.status ? "bg-white ring-1 ring-[#c5a059]/60" : "hover:bg-white"}`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${done ? "bg-[#161513] text-[#c5a059]" : "border border-[#e5dfd5] text-[#161513]/35"}`}
                        >
                          {done ? "✓" : i + 1}
                        </span>
                        <span className="flex-1">
                          <span className={`block font-medium ${done ? "" : "text-[#161513]/55"}`}>{B2B_META[s].label}</span>
                          <span className="block text-[11px] text-[#161513]/40">{B2B_META[s].hint}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button
                type="button"
                onClick={() => setStatus("order", open.id, "CANCELLED")}
                disabled={busy || open.status === "CANCELLED"}
                className="mt-2 text-[11px] text-[#a3402a] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
              >
                {open.status === "CANCELLED" ? "Commande annulée" : "Annuler la commande"}
              </button>
            </section>

            <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-[13px]">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Client</h3>
              {open.customer ? (
                <div className="space-y-1">
                  <p className="font-semibold">{open.customer.name}</p>
                  {open.customer.company && <p>{open.customer.company}</p>}
                  <p className="text-[#161513]/60">{open.customer.email}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {open.customer.role && <Badge tone="gold">{ROLE_LABEL[open.customer.role] || open.customer.role}</Badge>}
                    {open.customer.discount > 0 && <Badge tone="ink">Remise {Math.round(open.customer.discount * 100)} %</Badge>}
                    {open.customer.ice && <Badge>ICE {open.customer.ice}</Badge>}
                  </div>
                </div>
              ) : (
                <p className="text-[#161513]/50">Aucun compte lié.</p>
              )}
            </section>

            <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-[13px]">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Lignes</h3>
              {open.lines.length === 0 ? (
                <p className="text-[#161513]/50">Pas de détail de lignes enregistré pour cette commande.</p>
              ) : (
                <ul className="divide-y divide-[#efe9df]">
                  {open.lines.map((l, i) => (
                    <li key={i} className="flex justify-between gap-3 py-2">
                      <span>
                        {l.label} <span className="text-[#161513]/45">× {l.quantity}</span>
                      </span>
                      <span className="tabular-nums">{money(l.quantity * l.unitPrice)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </Drawer>
    </div>
  );
}
