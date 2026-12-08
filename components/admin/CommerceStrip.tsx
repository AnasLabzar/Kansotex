"use client";

import { useApi } from "./useApi";
import { fmt, Skeleton, timeAgo } from "./ui";
import { Badge, useMoney } from "./kit";
import { B2B_META } from "./WorkshopPanel";
import { ORDER_STATUS_META } from "./ui";

type Snapshot = {
  revenue: number;
  ordersCount: number;
  pendingShop: number;
  pendingB2B: number;
  meters: number;
  units: number;
  activeProducts: number;
  proPartners: number;
  lowStock: { productId: string; variantId: string; name: string; variant: string; sku: string; stock: number; unit: string }[];
  lowStockCount: number;
  recent: { id: string; source: "SHOP" | "B2B"; reference: string; customer: string; company: string | null; status: string; total: number; currency: string; createdAt: string }[];
};

type Go = (s: "orders" | "workshop" | "stock" | "finance-revenue" | "customers") => void;

/** Commerce block of the dashboard: attention banner, sales KPIs and latest orders of both channels. */
export function CommerceStrip({ onGo }: { onGo: Go }) {
  const { data } = useApi<Snapshot>("/api/admin/commerce", { refreshMs: 120_000 });
  const { fmt: money } = useMoney();

  if (!data) return <Skeleton className="h-[148px]" />;
  const pending = data.pendingShop + data.pendingB2B;

  return (
    <div className="space-y-3">
      {(pending > 0 || data.lowStockCount > 0) && (
        <div className="relative overflow-hidden rounded-2xl bg-[#161513] px-5 py-4 text-[#faf8f5] sm:px-6">
          <div className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full border border-[#c5a059]/20" />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c5a059]" /> Atelier Marrakech · à traiter
              </p>
              <p className="mt-1.5 text-[15px] font-medium">
                {pending > 0 && (
                  <>
                    {pending} commande{pending > 1 ? "s" : ""} en attente
                  </>
                )}
                {pending > 0 && data.lowStockCount > 0 && <span className="text-white/35"> · </span>}
                {data.lowStockCount > 0 && (
                  <>
                    {data.lowStockCount} article{data.lowStockCount > 1 ? "s" : ""} sous le seuil de stock
                  </>
                )}
              </p>
              {data.lowStock.length > 0 && <p className="mt-1 line-clamp-1 text-[11px] text-white/45">{data.lowStock.slice(0, 4).map((l) => `${l.name} (${fmt(l.stock)} ${l.unit === "m" ? "m" : "u."})`).join(" · ")}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {data.pendingShop > 0 && (
                <button type="button" onClick={() => onGo("orders")} className="rounded-full bg-[#c5a059] px-4 py-2 text-xs font-semibold text-[#161513] hover:bg-[#d4b273] cursor-pointer">
                  Commandes site · {data.pendingShop}
                </button>
              )}
              {data.pendingB2B > 0 && (
                <button type="button" onClick={() => onGo("workshop")} className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/15 cursor-pointer">
                  Chantiers · {data.pendingB2B}
                </button>
              )}
              {data.lowStockCount > 0 && (
                <button type="button" onClick={() => onGo("stock")} className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/15 cursor-pointer">
                  Gérer les stocks
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Ventes cumulées", value: money(data.revenue, "EUR", { compact: true }), hint: `${data.ordersCount} commandes · site + B2B`, go: "finance-revenue" as const },
          { label: "Commandes à traiter", value: fmt(pending), hint: `${data.pendingShop} site · ${data.pendingB2B} atelier`, go: "orders" as const },
          { label: "Métrage en stock", value: `${fmt(data.meters)} m`, hint: `${fmt(data.units)} pièces de linge · ${data.activeProducts} réf.`, go: "stock" as const },
          { label: "Partenaires pro", value: fmt(data.proPartners), hint: "architectes & hôtellerie", go: "customers" as const },
        ].map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => onGo(k.go)}
            className="group rounded-2xl border border-[#e5dfd5] bg-white p-4 text-left transition hover:border-[#c5a059]/60 hover:shadow-[0_18px_36px_-26px_rgba(22,21,19,0.45)] sm:p-5 cursor-pointer"
          >
            <p className="flex items-center justify-between text-[11px] font-medium text-[#161513]/55">
              {k.label}
              <span className="text-[#c5a059] opacity-0 transition group-hover:opacity-100">→</span>
            </p>
            <p className="mt-2 font-termina text-[20px] leading-none tabular-nums sm:text-[24px]">{k.value}</p>
            <p className="mt-2 truncate text-[11px] text-[#161513]/45">{k.hint}</p>
          </button>
        ))}
      </div>

      {data.recent.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
          <div className="flex items-center justify-between border-b border-[#efe9df] px-5 py-3">
            <h3 className="text-[13px] font-semibold">Dernières commandes · tous canaux</h3>
            <button type="button" onClick={() => onGo("finance-revenue")} className="text-[11px] font-semibold text-[#9a7633] hover:underline cursor-pointer">
              Revenus →
            </button>
          </div>
          <ul className="divide-y divide-[#f1ece3]">
            {data.recent.map((o) => {
              const meta = o.source === "B2B" ? B2B_META[o.status] : ORDER_STATUS_META[o.status];
              return (
                <li key={`${o.source}-${o.id}`}>
                  <button type="button" onClick={() => onGo(o.source === "B2B" ? "workshop" : "orders")} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                    <Badge tone={o.source === "B2B" ? "ink" : "neutral"}>{o.source === "B2B" ? "B2B" : "Site"}</Badge>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{o.company || o.customer}</span>
                      <span className="block font-mono text-[10px] text-[#161513]/40">{o.reference}</span>
                    </span>
                    <span className="hidden items-center gap-1.5 text-[11px] text-[#161513]/60 sm:flex">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta?.dot || "#c5a059" }} />
                      {meta?.label || o.status}
                    </span>
                    <span className="hidden w-20 text-right text-[11px] text-[#161513]/40 md:block">{timeAgo(o.createdAt)}</span>
                    <span className="w-24 text-right text-[13px] font-semibold tabular-nums">{money(o.total, o.currency)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
