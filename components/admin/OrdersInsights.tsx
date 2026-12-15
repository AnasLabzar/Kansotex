"use client";

import { useMemo, useState } from "react";
import { AreaChart, BarList } from "./charts";
import { Heatmap, lastDays, localDay, SegmentBar, WEEKDAYS } from "./insights";
import { Card, Delta, KpiTile, ORDER_STATUS_META, PAYMENT_LABEL, Segmented } from "./ui";
import { useMoney } from "./kit";
import type { Order } from "./types";

const WINDOWS = [
  { value: 7, label: "7 j" },
  { value: 30, label: "30 j" },
  { value: 90, label: "90 j" },
];

/** Shop-order analytics computed from the loaded list (≤ 500 most recent orders). */
export function OrdersInsights({ orders }: { orders: Order[] }) {
  const { fmt: money, convert, cur } = useMoney();
  const [days, setDays] = useState(30);
  const [open, setOpen] = useState(true);
  const [now] = useState(() => Date.now());

  const a = useMemo(() => {
    const span = days * 86_400_000;
    const inWin = (o: Order, from: number, to: number) => {
      const t = new Date(o.createdAt).getTime();
      return t >= from && t < to;
    };
    const cur0 = orders.filter((o) => inWin(o, now - span, now + 1));
    const prev = orders.filter((o) => inWin(o, now - 2 * span, now - span));
    const live = (l: Order[]) => l.filter((o) => o.status !== "CANCELLED");
    const sum = (l: Order[]) => live(l).reduce((t, o) => t + convert(o.total, o.currency), 0);
    const rev = sum(cur0);
    const prevRev = sum(prev);
    const n = live(cur0).length;
    const prevN = live(prev).length;
    const aov = n ? rev / n : 0;
    const prevAov = prevN ? prevRev / prevN : 0;
    const items = live(cur0).reduce((t, o) => t + (o.itemsCount || 0), 0);
    const cancelRate = cur0.length ? (cur0.filter((o) => o.status === "CANCELLED").length / cur0.length) * 100 : 0;
    const prevCancel = prev.length ? (prev.filter((o) => o.status === "CANCELLED").length / prev.length) * 100 : 0;

    const dayKeys = lastDays(days);
    const byDay = new Map(dayKeys.map((k) => [k, 0]));
    const countByDay = new Map(dayKeys.map((k) => [k, 0]));
    for (const o of live(cur0)) {
      const k = localDay(o.createdAt);
      if (byDay.has(k)) {
        byDay.set(k, byDay.get(k)! + convert(o.total, o.currency));
        countByDay.set(k, countByDay.get(k)! + 1);
      }
    }

    const statusItems = Object.entries(ORDER_STATUS_META).map(([k, m]) => ({
      key: k,
      name: m.label,
      color: m.dot,
      value: cur0.filter((o) => o.status === k).length,
    }));

    const group = (key: (o: Order) => string) => {
      const m = new Map<string, number>();
      for (const o of live(cur0)) m.set(key(o), (m.get(key(o)) || 0) + convert(o.total, o.currency));
      return [...m.entries()].map(([name, value]) => ({ name, value })).sort((x, y) => y.value - x.value);
    };
    const pay = group((o) => PAYMENT_LABEL[o.paymentMethod] || o.paymentMethod || "—");
    const cities = group((o) => (o.city || "—").trim().replace(/^./, (c) => c.toUpperCase())).slice(0, 6);
    const sources = group((o) => o.source || "direct").slice(0, 5);

    const heat = WEEKDAYS.map(() => Array.from({ length: 12 }, () => 0));
    for (const o of live(cur0)) {
      const d = new Date(o.createdAt);
      heat[(d.getDay() + 6) % 7][Math.floor(d.getHours() / 2)] += 1;
    }
    const peak = heat.flatMap((r, ri) => r.map((v, ci) => ({ v, ri, ci }))).sort((x, y) => y.v - x.v)[0];

    return {
      rev,
      prevRev,
      n,
      prevN,
      aov,
      prevAov,
      perOrder: n ? items / n : 0,
      cancelRate,
      prevCancel,
      revSeries: dayKeys.map((k) => ({
        date: k,
        value: Math.round(byDay.get(k)!),
      })),
      nSeries: dayKeys.map((k) => countByDay.get(k)!),
      statusItems,
      pay,
      cities,
      sources,
      heat,
      peak,
    };
  }, [orders, days, convert, now]);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#161513]/55 cursor-pointer hover:text-[#161513]"
        >
          <svg viewBox="0 0 12 12" className={`h-3 w-3 transition ${open ? "rotate-90" : ""}`} aria-hidden>
            <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          Analyse des ventes
        </button>
        {open && <Segmented options={WINDOWS} value={days} onChange={setDays} size="sm" />}
      </div>

      {open && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiTile
              accent
              label="Chiffre d'affaires"
              value={money(a.rev, cur, { compact: a.rev >= 100_000 })}
              delta={<Delta now={a.rev} prev={a.prevRev} />}
              hint={`${days} j vs préc.`}
              spark={a.revSeries.map((s) => s.value)}
            />
            <KpiTile label="Commandes valides" value={String(a.n)} delta={<Delta now={a.n} prev={a.prevN} />} hint="hors annulées" spark={a.nSeries} />
            <KpiTile
              label="Panier moyen"
              value={money(a.aov, cur)}
              delta={<Delta now={a.aov} prev={a.prevAov} />}
              hint={`${a.perOrder.toFixed(1).replace(".", ",")} articles / cde`}
            />
            <KpiTile
              label="Taux d'annulation"
              value={a.cancelRate.toFixed(1).replace(".", ",")}
              unit="%"
              hint={a.prevCancel ? `${a.prevCancel.toFixed(1).replace(".", ",")} % avant` : "aucune avant"}
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <Card title="Chiffre d'affaires par jour" subtitle={`Commandes non annulées · ${cur}`}>
              <AreaChart data={a.revSeries} label="CA" valueSuffix={cur} height={210} />
            </Card>
            <Card title="Pipeline des statuts" subtitle={`${a.statusItems.reduce((t, s) => t + s.value, 0)} commandes sur ${days} jours`}>
              <SegmentBar items={a.statusItems} format={(n) => String(n)} />
            </Card>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <Card title="Moyens de paiement" subtitle="Part du chiffre d'affaires">
              <BarList items={a.pay} format={(n) => money(n, cur, { compact: true })} />
            </Card>
            <Card title="Villes" subtitle="Top 6 en chiffre d'affaires">
              <BarList items={a.cities} format={(n) => money(n, cur, { compact: true })} />
            </Card>
            <Card
              title="Quand commandent-ils ?"
              subtitle={a.peak && a.peak.v ? `Pic : ${WEEKDAYS[a.peak.ri]} entre ${a.peak.ci * 2} h et ${a.peak.ci * 2 + 2} h` : "Jour × heure"}
              className="md:col-span-2 xl:col-span-1"
            >
              <Heatmap grid={a.heat} rows={WEEKDAYS} cols={Array.from({ length: 12 }, (_, h) => `${h * 2}h`)} colEvery={3} unit="commande(s)" />
            </Card>
          </div>
        </>
      )}
    </section>
  );
}
