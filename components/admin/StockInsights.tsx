"use client";

import { useMemo, useState } from "react";
import { BarList } from "./charts";
import { Columns, lastWeeks, SegmentBar } from "./insights";
import { Card, fmt, Segmented } from "./ui";
import { useMoney } from "./kit";
import { ProductThumb, type CatProduct, type CatVariant } from "./CatalogPanel";

type Row = { p: CatProduct; v: CatVariant; low: boolean; out: boolean };
type Movement = {
  variantId: string;
  type: string;
  quantity: number;
  createdAt: string;
};

/** Inventory health: value by collection, health split, days of cover and restock priorities. */
export function StockInsights({ rows, movements, onRestock }: { rows: Row[]; movements: Movement[]; onRestock: (r: Row) => void }) {
  const { fmt: money } = useMoney();
  const [now] = useState(() => Date.now());

  const a = useMemo(() => {
    const valueBy = new Map<string, number>();
    for (const r of rows)
      valueBy.set(r.p.categoryName || "Sans collection", (valueBy.get(r.p.categoryName || "Sans collection") || 0) + r.v.stockLevel * r.p.basePrice);
    const value = [...valueBy.entries()].map(([name, value]) => ({ name, value })).sort((x, y) => y.value - x.value);

    // Average daily outflow over 60 days → days of cover per variant.
    const since = now - 60 * 86_400_000;
    const out = new Map<string, number>();
    for (const m of movements)
      if (m.quantity < 0 && (m.type === "SALE" || m.type === "LOSS") && new Date(m.createdAt).getTime() >= since)
        out.set(m.variantId, (out.get(m.variantId) || 0) + -m.quantity);
    const cover = rows
      .map((r) => {
        const perDay = (out.get(r.v.id) || 0) / 60;
        return {
          r,
          perDay,
          days: perDay > 0 ? r.v.stockLevel / perDay : Infinity,
        };
      })
      .filter((c) => c.r.low || c.days < 45)
      .sort((x, y) => Number(y.r.out) - Number(x.r.out) || x.days - y.days || x.r.v.stockLevel - y.r.v.stockLevel)
      .slice(0, 6);

    const ok = rows.filter((r) => !r.low).length;
    const low = rows.filter((r) => r.low && !r.out).length;
    const ruptured = rows.filter((r) => r.out).length;
    const dormant = rows.filter((r) => !out.get(r.v.id) && r.v.stockLevel > 0).length;
    return { value, cover, ok, low, ruptured, dormant };
  }, [rows, movements, now]);

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <Card title="Santé de l'inventaire" subtitle={`${rows.length} références suivies`}>
        <SegmentBar
          items={[
            {
              key: "ok",
              name: "Au-dessus du seuil",
              value: a.ok,
              color: "#161513",
            },
            {
              key: "low",
              name: "Stock faible",
              value: a.low,
              color: "#c5a059",
            },
            {
              key: "out",
              name: "Rupture",
              value: a.ruptured,
              color: "#b4442a",
            },
          ]}
          format={(n) => String(n)}
        />
        <p className="mt-4 rounded-xl bg-[#faf8f5] px-3 py-2 text-[11px] leading-relaxed text-[#161513]/60">
          <b className="text-[#161513]">{a.dormant}</b> référence
          {a.dormant > 1 ? "s" : ""} sans aucune sortie depuis 60 jours — à pousser en vitrine ou en promotion.
        </p>
      </Card>
      <Card title="Valeur par collection" subtitle="Stock × prix public">
        <BarList items={a.value} format={(n) => money(n, "EUR", { compact: true })} />
      </Card>
      <Card title="À réapprovisionner" subtitle="Couverture estimée sur le rythme des 60 derniers jours" padded={false}>
        {a.cover.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-[#161513]/40">Aucune référence sous tension.</p>
        ) : (
          <ul className="divide-y divide-[#f1ece3]">
            {a.cover.map(({ r, days }) => (
              <li key={r.v.id} className="flex items-center gap-3 px-4 py-2.5">
                <ProductThumb src={r.p.image} alt={r.p.nameFr} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold">{r.p.nameFr}</p>
                  <p className="truncate text-[10px] text-[#161513]/50">
                    {[r.v.colorNameFr, r.v.size].filter(Boolean).join(" · ") || r.v.sku} · {fmt(r.v.stockLevel, r.v.stockLevel % 1 ? 1 : 0)}{" "}
                    {r.p.unit === "m" ? "m" : "u."}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                    r.out ? "bg-[#f7e6e1] text-[#8a3220]" : days < 15 ? "bg-[#f6eedc] text-[#7a5a1c]" : "bg-[#f3f0ea] text-[#161513]/60"
                  }`}
                >
                  {r.out ? "rupture" : Number.isFinite(days) ? `${Math.max(1, Math.round(days))} j` : "seuil"}
                </span>
                <button
                  type="button"
                  onClick={() => onRestock(r)}
                  className="shrink-0 rounded-full border border-[#e5dfd5] px-2 py-0.5 text-[11px] font-semibold hover:border-[#161513]/40 cursor-pointer"
                >
                  + Entrée
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/** Weekly in/out flows for the movements tab, split by unit so metres and pieces never share an axis. */
export function StockFlows({ rows, movements, bare = false }: { rows: Row[]; movements: Movement[]; bare?: boolean }) {
  const [unit, setUnit] = useState<"m" | "u">("m");
  const byVariant = useMemo(() => new Map(rows.map((r) => [r.v.id, r])), [rows]);
  const data = useMemo(() => {
    const weeks = lastWeeks(12);
    return weeks.map((w) => {
      const v = { in: 0, out: 0 };
      for (const m of movements) {
        const t = new Date(m.createdAt).getTime();
        if (t < w.start || t >= w.end) continue;
        if ((byVariant.get(m.variantId)?.p.unit || "u") !== unit) continue;
        if (m.quantity > 0) v.in += m.quantity;
        else v.out += -m.quantity;
      }
      return { label: w.label, values: v };
    });
  }, [movements, byVariant, unit]);
  const tin = data.reduce((t, d) => t + d.values.in, 0);
  const tout = data.reduce((t, d) => t + d.values.out, 0);
  const u = unit === "m" ? "m" : "u.";
  const subtitle = `Entrées ${fmt(tin)} ${u} · sorties ${fmt(tout)} ${u} · solde ${tin - tout >= 0 ? "+" : "−"}${fmt(Math.abs(tin - tout))} ${u}`;
  const toggle = (
    <Segmented
      size="sm"
      options={[
        { value: "m", label: "Tissus (m)" },
        { value: "u", label: "Linge (u.)" },
      ]}
      value={unit}
      onChange={setUnit}
    />
  );
  const content = (
    <>
      <Columns
        mode="group"
        label="Flux de stock"
        data={data}
        series={[
          { key: "in", name: "Entrées", color: "#161513" },
          { key: "out", name: "Sorties", color: "#c5a059" },
        ]}
        format={(n) => `${fmt(n, n % 1 && n < 10 ? 1 : 0)}`}
        height={210}
      />
      <ul className="mt-3 flex gap-5 text-[11px] text-[#161513]/60">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#161513]" /> Entrées
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#c5a059]" /> Sorties
        </li>
      </ul>
    </>
  );
  if (bare)
    return (
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-[#161513]/55">{subtitle}</p>
          {toggle}
        </div>
        {content}
      </div>
    );
  return (
    <Card title="Flux hebdomadaires · 12 semaines" subtitle={subtitle} action={toggle}>
      {content}
    </Card>
  );
}
