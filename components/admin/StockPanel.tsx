"use client";

import { useMemo, useState } from "react";
import { useApi } from "./useApi";
import { Button, dateTime, Empty, fmt, PageTitle, Segmented, Skeleton } from "./ui";
import { Badge, Chips, Field, Input, Modal, rowCls, SearchInput, Select, send, SetupNotice, Stat, Table, tdCls, useMoney, useToast, downloadCsv } from "./kit";
import { ProductThumb, type CatProduct, type CatVariant } from "./CatalogPanel";
import { StockFlows, StockInsights } from "./StockInsights";

type Movement = {
  id: string;
  productId: string;
  variantId: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  lotNumber: string | null;
  location: string | null;
  reference: string | null;
  note: string | null;
  author: string | null;
  createdAt: string;
};
type StockData = {
  products: CatProduct[];
  movements: Movement[];
  movementsReady: boolean;
  thresholds: { m: number; u: number };
};

export const MOVE_META: Record<string, { label: string; tone: "green" | "red" | "blue" | "gold" | "neutral" }> = {
  RECEIPT: { label: "Réception", tone: "green" },
  RETURN: { label: "Retour", tone: "blue" },
  SALE: { label: "Sortie vente", tone: "gold" },
  LOSS: { label: "Perte / chute", tone: "red" },
  ADJUSTMENT: { label: "Ajustement", tone: "neutral" },
};

type Row = { p: CatProduct; v: CatVariant; low: boolean; out: boolean };

export function StockPanel() {
  const { data, loading, error, reload } = useApi<StockData>("/api/admin/stock");
  const { fmt: money } = useMoney();
  const [view, setView] = useState<"stock" | "moves">("stock");
  const [filter, setFilter] = useState<"ALL" | "LOW" | "OUT" | "m" | "u">("ALL");
  const [q, setQ] = useState("");
  const [move, setMove] = useState<{ row?: Row; type: string } | null>(null);

  const rows: Row[] = useMemo(() => {
    if (!data) return [];
    return data.products.flatMap((p) =>
      p.variants.map((v) => ({
        p,
        v,
        out: v.stockLevel <= 0,
        low: v.stockLevel < (p.unit === "m" ? data.thresholds.m : data.thresholds.u),
      })),
    );
  }, [data]);

  const shown = useMemo(() => {
    const n = q.toLowerCase();
    return rows
      .filter((r) => (filter === "ALL" ? true : filter === "LOW" ? r.low : filter === "OUT" ? r.out : r.p.unit === filter))
      .filter((r) => !n || [r.p.nameFr, r.v.sku, r.v.colorNameFr, r.v.size, ...r.v.lots.map((l) => l.lotNumber)].some((f) => f && f.toLowerCase().includes(n)))
      .sort((a, b) => Number(b.low) - Number(a.low) || a.p.nameFr.localeCompare(b.p.nameFr));
  }, [rows, filter, q]);

  const meters = rows.filter((r) => r.p.unit === "m").reduce((s, r) => s + r.v.stockLevel, 0);
  const units = rows.filter((r) => r.p.unit === "u").reduce((s, r) => s + r.v.stockLevel, 0);
  const value = rows.reduce((s, r) => s + r.v.stockLevel * r.p.basePrice, 0);
  const lots = rows.reduce((s, r) => s + r.v.lots.filter((l) => !l.isExhausted).length, 0);
  const byVariant = new Map(rows.map((r) => [r.v.id, r]));

  return (
    <div className="space-y-5">
      <PageTitle title="Stocks" eyebrow="Rouleaux, bains & linge fini">
        <Segmented
          options={[
            { value: "stock", label: "Inventaire" },
            { value: "moves", label: "Mouvements" },
          ]}
          value={view}
          onChange={setView}
        />
        <Button variant="primary" onClick={() => setMove({ type: "RECEIPT" })}>
          + Réception
        </Button>
      </PageTitle>

      {error && !data && <Empty title="Stock indisponible">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}
      {data && !data.movementsReady && <SetupNotice what="historique des mouvements de stock" />}

      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Métrage tissu" value={`${fmt(meters)} m`} hint={`${lots} bain${lots > 1 ? "s" : ""} de teinture actif${lots > 1 ? "s" : ""}`} />
          <Stat label="Linge fini" value={`${fmt(units)} u.`} hint="pièces confectionnées" />
          <Stat label="Valeur publique" value={money(value, "EUR", { compact: true })} hint="stock × prix public TTC" tone="gold" />
          <Stat
            label="Alertes"
            value={fmt(rows.filter((r) => r.low).length)}
            hint={`seuils : ${data.thresholds.m} m · ${data.thresholds.u} u.`}
            tone={rows.some((r) => r.low) ? "red" : "green"}
          />
        </div>
      )}

      {data && view === "stock" && (
        <>
          <StockInsights rows={rows} movements={data.movements} onRestock={(row) => setMove({ row, type: "RECEIPT" })} />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Chips
              value={filter}
              onChange={setFilter}
              items={[
                { value: "ALL", label: "Tout", count: rows.length },
                {
                  value: "LOW",
                  label: "Stock faible",
                  count: rows.filter((r) => r.low).length,
                },
                {
                  value: "OUT",
                  label: "Rupture",
                  count: rows.filter((r) => r.out).length,
                },
                {
                  value: "m",
                  label: "Tissus (m)",
                  count: rows.filter((r) => r.p.unit === "m").length,
                },
                {
                  value: "u",
                  label: "Linge (u.)",
                  count: rows.filter((r) => r.p.unit === "u").length,
                },
              ]}
            />
            <SearchInput value={q} onChange={setQ} placeholder="Produit, SKU, bain…" />
          </div>
          {shown.length === 0 ? (
            <Empty title="Rien à afficher" />
          ) : (
            <>
              <ul className="divide-y divide-[#efe9df] overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white md:hidden">
                {shown.map((r) => {
                  const threshold = r.p.unit === "m" ? data.thresholds.m : data.thresholds.u;
                  const pct = Math.min(100, (r.v.stockLevel / Math.max(threshold * 3, 1)) * 100);
                  return (
                    <li key={r.v.id} className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductThumb src={r.p.image} alt={r.p.nameFr} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold">{r.p.nameFr}</p>
                          <p className="truncate text-[11px] text-[#161513]/50">{[r.v.colorNameFr, r.v.size].filter(Boolean).join(" · ") || r.v.sku}</p>
                        </div>
                        <span className={`shrink-0 text-right font-semibold tabular-nums ${r.out ? "text-[#a3402a]" : r.low ? "text-[#9a7633]" : ""}`}>
                          {fmt(r.v.stockLevel, r.v.stockLevel % 1 ? 1 : 0)}{" "}
                          <span className="text-[10px] font-normal text-[#161513]/40">{r.p.unit === "m" ? "m" : "u."}</span>
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#efe9df]">
                        <div
                          className={`h-full rounded-full ${r.out ? "bg-[#b4442a]" : r.low ? "bg-[#c5a059]" : "bg-[#161513]"}`}
                          style={{ width: `${Math.max(3, pct)}%` }}
                        />
                      </div>
                      <div className="mt-2.5 flex gap-1.5">
                        {(["RECEIPT", "SALE", "ADJUSTMENT"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setMove({ row: r, type: t })}
                            className="flex-1 rounded-full border border-[#e5dfd5] py-1.5 text-[11px] font-semibold active:bg-[#faf8f5] cursor-pointer"
                          >
                            {t === "RECEIPT" ? "+ Entrée" : t === "SALE" ? "− Sortie" : "Inventaire"}
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden md:block">
                <Table head={["Article", "SKU", "Bains / lots", { label: "Niveau", align: "right" }, { label: "", align: "right" }]} minWidth={880}>
                  {shown.map((r) => {
                    const threshold = r.p.unit === "m" ? data.thresholds.m : data.thresholds.u;
                    const pct = Math.min(100, (r.v.stockLevel / Math.max(threshold * 3, 1)) * 100);
                    return (
                      <tr key={r.v.id} className={rowCls}>
                        <td className={tdCls}>
                          <div className="flex items-center gap-3">
                            <ProductThumb src={r.p.image} alt={r.p.nameFr} size={40} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{r.p.nameFr}</p>
                              <p className="flex items-center gap-1.5 truncate text-[11px] text-[#161513]/50">
                                {r.v.colorHex && <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ background: r.v.colorHex }} />}
                                {[r.v.colorNameFr, r.v.size].filter(Boolean).join(" · ") || "Standard"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className={`${tdCls} whitespace-nowrap font-mono text-[11px] text-[#161513]/60`}>{r.v.sku}</td>
                        <td className={tdCls}>
                          <div className="flex max-w-[220px] flex-wrap gap-1 whitespace-nowrap">
                            {r.v.lots.length === 0 && <span className="text-[11px] text-[#161513]/35">—</span>}
                            {r.v.lots.map((l) => (
                              <span
                                key={l.id}
                                title={`${l.lotNumber} · ${fmt(l.stockLength)} m${l.isExhausted ? " · épuisé" : ""}`}
                                className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${l.isExhausted ? "border-[#e5dfd5] text-[#161513]/30 line-through" : "border-[#c5a059]/40 bg-[#faf6ec] text-[#7a5a1c]"}`}
                              >
                                {l.lotNumber}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className={`${tdCls} w-[220px]`}>
                          <div className="flex items-center justify-end gap-3">
                            <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#efe9df] sm:block">
                              <div
                                className={`h-full rounded-full ${r.out ? "bg-[#b4442a]" : r.low ? "bg-[#c5a059]" : "bg-[#161513]"}`}
                                style={{ width: `${Math.max(3, pct)}%` }}
                              />
                            </div>
                            <span className={`min-w-[70px] text-right font-semibold tabular-nums ${r.out ? "text-[#a3402a]" : r.low ? "text-[#9a7633]" : ""}`}>
                              {fmt(r.v.stockLevel, r.v.stockLevel % 1 ? 1 : 0)}{" "}
                              <span className="text-[10px] font-normal text-[#161513]/40">{r.p.unit === "m" ? "m" : "u."}</span>
                            </span>
                          </div>
                        </td>
                        <td className={`${tdCls} text-right`}>
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setMove({ row: r, type: "RECEIPT" })}
                              className="rounded-full border border-[#e5dfd5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#161513]/40 cursor-pointer"
                            >
                              + Entrée
                            </button>
                            <button
                              type="button"
                              onClick={() => setMove({ row: r, type: "SALE" })}
                              className="rounded-full border border-[#e5dfd5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#161513]/40 cursor-pointer"
                            >
                              − Sortie
                            </button>
                            <button
                              type="button"
                              onClick={() => setMove({ row: r, type: "ADJUSTMENT" })}
                              className="rounded-full border border-[#e5dfd5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#161513]/40 cursor-pointer"
                            >
                              Inventaire
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </Table>
              </div>
            </>
          )}
        </>
      )}

      {data && view === "moves" && (
        <>
          {data.movements.length > 0 && <StockFlows rows={rows} movements={data.movements} />}
          <div className="flex justify-end">
            <Button
              onClick={() =>
                downloadCsv(`kansotex-mouvements-stock-${new Date().toISOString().slice(0, 10)}.csv`, [
                  ["Date", "Type", "Produit", "SKU", "Quantité", "Solde", "Lot", "Emplacement", "Référence", "Note", "Auteur"],
                  ...data.movements.map((m) => {
                    const r = byVariant.get(m.variantId);
                    return [
                      m.createdAt,
                      MOVE_META[m.type]?.label || m.type,
                      r?.p.nameFr,
                      r?.v.sku,
                      m.quantity,
                      m.balanceAfter,
                      m.lotNumber,
                      m.location,
                      m.reference,
                      m.note,
                      m.author,
                    ];
                  }),
                ])
              }
              disabled={!data.movements.length}
            >
              Exporter CSV
            </Button>
          </div>
          {data.movements.length === 0 ? (
            <Empty title="Aucun mouvement enregistré">
              Chaque réception, sortie ou inventaire apparaîtra ici avec son auteur, pour une traçabilité complète des bains.
            </Empty>
          ) : (
            <Table
              head={["Date", "Type", "Article", "Lot / emplacement", { label: "Quantité", align: "right" }, { label: "Solde", align: "right" }, "Par"]}
              minWidth={900}
            >
              {data.movements.map((m) => {
                const r = byVariant.get(m.variantId);
                const meta = MOVE_META[m.type] || MOVE_META.ADJUSTMENT;
                const unit = r?.p.unit === "m" ? "m" : "u.";
                return (
                  <tr key={m.id} className={rowCls}>
                    <td className={`${tdCls} whitespace-nowrap text-[12px] text-[#161513]/60`}>{dateTime(m.createdAt)}</td>
                    <td className={tdCls}>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                    <td className={tdCls}>
                      <p className="font-medium">{r?.p.nameFr || "Article supprimé"}</p>
                      <p className="font-mono text-[10px] text-[#161513]/45">{r?.v.sku}</p>
                      {(m.reference || m.note) && <p className="mt-0.5 text-[11px] text-[#161513]/50">{[m.reference, m.note].filter(Boolean).join(" — ")}</p>}
                    </td>
                    <td className={`${tdCls} text-[12px] text-[#161513]/60`}>{[m.lotNumber, m.location].filter(Boolean).join(" · ") || "—"}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${m.quantity < 0 ? "text-[#a3402a]" : "text-[#2f6b3f]"}`}>
                      {m.quantity > 0 ? "+" : "−"}
                      {fmt(Math.abs(m.quantity), Math.abs(m.quantity) % 1 ? 1 : 0)} {unit}
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>
                      {fmt(m.balanceAfter, m.balanceAfter % 1 ? 1 : 0)} {unit}
                    </td>
                    <td className={`${tdCls} text-[12px] text-[#161513]/55`}>{m.author || "—"}</td>
                  </tr>
                );
              })}
            </Table>
          )}
        </>
      )}

      <MoveModal state={move} rows={rows} onClose={() => setMove(null)} onDone={reload} />
    </div>
  );
}

function MoveModal({ state, rows, onClose, onDone }: { state: { row?: Row; type: string } | null; rows: Row[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [variantId, setVariantId] = useState("");
  const [type, setType] = useState("RECEIPT");
  const [qty, setQty] = useState("");
  const [lot, setLot] = useState("");
  const [location, setLocation] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  const stateKey = state ? `${state.row?.v.id || ""}:${state.type}` : null;
  if (stateKey !== key) {
    setKey(stateKey);
    if (state) {
      setVariantId(state.row?.v.id || rows[0]?.v.id || "");
      setType(state.type);
      setQty(state.type === "ADJUSTMENT" && state.row ? String(state.row.v.stockLevel) : "");
      setLot("");
      setLocation("");
      setReference("");
      setNote("");
    }
  }

  const row = rows.find((r) => r.v.id === variantId);
  const unit = row?.p.unit === "m" ? "m" : "u.";
  const isCount = type === "ADJUSTMENT";
  const n = parseFloat(qty.replace(",", "."));
  const after =
    row && Number.isFinite(n) ? (isCount ? n : type === "SALE" || type === "LOSS" ? row.v.stockLevel - Math.abs(n) : row.v.stockLevel + Math.abs(n)) : null;

  const submit = async () => {
    setBusy(true);
    const r = await send<{ balance: number; logged: boolean }>("/api/admin/stock", "POST", {
      action: "move",
      variantId,
      type,
      mode: isCount ? "set" : "delta",
      quantity: n,
      lotNumber: lot,
      location,
      reference,
      note,
    });
    setBusy(false);
    if (r.success) {
      toast(`Stock mis à jour : ${fmt(r.balance, r.balance % 1 ? 1 : 0)} ${unit}${r.logged ? "" : " (historique non activé)"}`);
      onDone();
      onClose();
    } else toast(r.error || "Erreur", "error");
  };

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      eyebrow="Mouvement de stock"
      title={
        type === "RECEIPT" ? "Réceptionner du stock" : type === "ADJUSTMENT" ? "Inventaire physique" : type === "RETURN" ? "Retour en stock" : "Sortie de stock"
      }
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={busy || !variantId || !Number.isFinite(n)}>
            {busy ? "Enregistrement…" : "Valider"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Article">
          <Select
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            options={rows.map((r) => ({
              value: r.v.id,
              label: `${r.p.nameFr} — ${[r.v.colorNameFr, r.v.size].filter(Boolean).join(" · ") || r.v.sku} (${fmt(r.v.stockLevel)} ${r.p.unit === "m" ? "m" : "u."})`,
            }))}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={Object.entries(MOVE_META).map(([value, m]) => ({
                value,
                label: m.label,
              }))}
            />
          </Field>
          <Field label={isCount ? `Stock compté (${unit})` : `Quantité (${unit})`}>
            <Input type="number" min="0" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          </Field>
        </div>
        {type === "RECEIPT" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="N° de bain / lot" hint={unit === "m" ? "Crée le bain de teinture." : undefined}>
              <Input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="L-2026-014" />
            </Field>
            <Field label="Emplacement">
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Rack A-02" />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Référence">
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={type === "RECEIPT" ? "BL fournisseur" : "N° commande"} />
          </Field>
          <Field label="Note">
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        {row && after !== null && (
          <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-4 py-3 text-[13px]">
            <span className="text-[#161513]/55">
              {fmt(row.v.stockLevel, 1)} {unit} →{" "}
              <b className={after < 0 ? "text-[#a3402a]" : "text-[#161513]"}>
                {fmt(Math.max(0, after), 1)} {unit}
              </b>
            </span>
            {after < 0 && <Badge tone="red">Stock insuffisant</Badge>}
          </div>
        )}
      </div>
    </Modal>
  );
}
