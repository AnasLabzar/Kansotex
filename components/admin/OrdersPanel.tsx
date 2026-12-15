"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useApi } from "./useApi";
import {
  Button,
  dateTime,
  Empty,
  money as originalMoney,
  ORDER_STATUS_META,
  OrderStatusPill,
  PageTitle,
  PAYMENT_LABEL,
  Skeleton,
  SourceBadge,
  timeAgo,
} from "./ui";
import type { Order } from "./types";
import { useMoney, useSwipeToClose } from "./kit";
import { OrdersInsights } from "./OrdersInsights";

type OrdersResponse = { orders: Order[]; counts: { status: string; n: number }[] };

const fullName = (o: Order) => `${o.firstName} ${o.lastName}`.trim() || "Client";

function waLink(o: Order) {
  const digits = (o.phone || "").replace(/\D/g, "");
  const intl = digits.startsWith("0") && digits.length === 10 ? `212${digits.slice(1)}` : digits;
  const text = encodeURIComponent(`Bonjour ${o.firstName}, ici Kansotex. Nous avons bien reçu votre commande ${o.reference} (${originalMoney(o.total, o.currency)}). `);
  return `https://wa.me/${intl}?text=${text}`;
}

export function OrdersPanel({
  onOpenOrder,
  refreshKey,
  lastUpdated,
}: {
  onOpenOrder: (o: Order) => void;
  refreshKey: number;
  lastUpdated: Order | null;
}) {
  const { fmt: money } = useMoney();
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, loading, error, setData } = useApi<OrdersResponse>(
    `/api/admin/orders?status=${status}&q=${encodeURIComponent(debounced)}&_=${refreshKey}`
  );

  useEffect(() => {
    if (!lastUpdated) return;
    queueMicrotask(() => setData((d) => (d ? { ...d, orders: d.orders.map((o) => (o.id === lastUpdated.id ? lastUpdated : o)) } : d)));
  }, [lastUpdated, setData]);

  // Analytics always read the whole (unfiltered) list; reuse the main payload when it is already unfiltered.
  const needAll = status !== "ALL" || !!debounced;
  const allApi = useApi<OrdersResponse>(needAll ? `/api/admin/orders?status=ALL&q=&_=${refreshKey}` : null);
  const allOrders = needAll ? allApi.data?.orders : data?.orders;

  const counts = useMemo(() => {
    const m: Record<string, number> = { ALL: 0 };
    for (const c of data?.counts || []) {
      m[c.status] = c.n;
      m.ALL += c.n;
    }
    return m;
  }, [data]);

  const revenue = (data?.orders || []).filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-5">
      <PageTitle title="Commandes" eyebrow="Commandes passées depuis le panier du site">
        {data && (
          <span className="rounded-full border border-[#e5dfd5] bg-white px-3.5 py-1.5 text-xs">
            Total affiché <b className="ml-1 tabular-nums">{money(revenue)}</b>
          </span>
        )}
      </PageTitle>

      {allOrders && allOrders.length > 0 && <OrdersInsights orders={allOrders} />}

      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max gap-1.5">
          {["ALL", ...Object.keys(ORDER_STATUS_META)].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                status === s ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513]"
              }`}
            >
              {s === "ALL" ? "Toutes" : ORDER_STATUS_META[s].label}
              <span className={`tabular-nums ${status === s ? "text-[#c5a059]" : "text-[#161513]/40"}`}>{counts[s] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      <label className="relative block">
        <span className="sr-only">Rechercher une commande</span>
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161513]/35" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Référence, nom, téléphone, ville…"
          className="h-10 w-full rounded-full border border-[#e5dfd5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#161513]"
        />
      </label>

      {error && <Empty title="Impossible de charger les commandes">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}
      {data && data.orders.length === 0 && (
        <Empty title="Aucune commande enregistrée">
          Les commandes passées depuis le panier apparaissent ici en temps réel, avec une notification sonore. Les commandes antérieures à cette mise à jour ne
          sont pas en base : elles ne figurent que dans les journaux Vercel.
        </Empty>
      )}

      {data && data.orders.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-[#faf8f5] text-[11px] text-[#161513]/50">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Commande</th>
                <th className="px-4 py-2.5 text-left font-semibold">Client</th>
                <th className="px-4 py-2.5 text-left font-semibold">Paiement</th>
                <th className="px-4 py-2.5 text-left font-semibold">Statut</th>
                <th className="px-4 py-2.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe9df]">
              {data.orders.map((o) => (
                <tr key={o.id} onClick={() => onOpenOrder(o)} className="cursor-pointer hover:bg-[#faf8f5]">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold">{o.reference}</p>
                    <p className="text-[11px] text-[#161513]/45" title={dateTime(o.createdAt)}>
                      {timeAgo(o.createdAt)} · {o.itemsCount} article{o.itemsCount > 1 ? "s" : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{fullName(o)}</p>
                    <p className="text-[11px] text-[#161513]/50">{[o.city, o.phone].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#161513]/70">{PAYMENT_LABEL[o.paymentMethod] || o.paymentMethod}</td>
                  <td className="px-4 py-3">
                    <OrderStatusPill status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{money(o.total, o.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-[#efe9df] md:hidden">
            {data.orders.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => onOpenOrder(o)} className="w-full px-4 py-3.5 text-left active:bg-[#faf8f5] cursor-pointer">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{fullName(o)}</span>
                    <span className="font-semibold tabular-nums">{money(o.total, o.currency)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#161513]/50">
                    <span className="font-mono">{o.reference}</span>
                    <OrderStatusPill status={o.status} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#161513]/45">
                    {timeAgo(o.createdAt)} · {o.city || "—"}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function OrderDrawer({
  order,
  onClose,
  onUpdated,
  onOpenVisitor,
}: {
  order: Order | null;
  onClose: () => void;
  onUpdated: (o: Order) => void;
  onOpenVisitor: (id: string) => void;
}) {
  const swipe = useSwipeToClose(onClose);
  const { fmt: money } = useMoney();
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  const [sentInfo, setSentInfo] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setNotes(order?.adminNotes || "");
      setError(null);
      setSentInfo(null);
    });
  }, [order]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = async (body: { status?: string; adminNotes?: string; notify?: boolean }, label: string) => {
    if (!order) return;
    setSaving(label);
    setError(null);
    setSentInfo(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, ...body }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erreur");
      if (json.emailed) setSentInfo(`Email de suivi envoyé à ${order.email}`);
      const { notify: _n, ...changes } = body;
      void _n;
      onUpdated({ ...order, ...changes, updatedAt: new Date().toISOString() } as Order);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <AnimatePresence>
      {order && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-[#161513]/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label={`Commande ${order.reference}`}
            className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-[540px] flex-col bg-[#f8f6f0] shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            {...swipe}
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#e5dfd5] bg-white px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-[#c5a059]">{order.reference}</p>
                <h2 className="mt-1 truncate text-lg font-bold">{fullName(order)}</h2>
                <p className="text-[11px] text-[#161513]/50">
                  Passée le {dateTime(order.createdAt)} · {order.customerType === "pro" ? "Professionnel" : "Particulier"}
                </p>
              </div>
              <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#f3eee5] cursor-pointer">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="kx-scroll flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-3 gap-2">
                <Button href={order.phone ? waLink(order) : undefined} variant="primary" disabled={!order.phone}>
                  WhatsApp
                </Button>
                <Button href={order.phone ? `tel:${order.phone.replace(/\s/g, "")}` : undefined} disabled={!order.phone}>
                  Appeler
                </Button>
                <Button href={order.email ? `mailto:${order.email}?subject=${encodeURIComponent(`Votre commande Kansotex ${order.reference}`)}` : undefined} disabled={!order.email}>
                  Email
                </Button>
              </div>

              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold">Statut</span>
                  <OrderStatusPill status={order.status} />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.entries(ORDER_STATUS_META).map(([key, m]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={!!saving}
                      onClick={() => key !== order.status && patch({ status: key, notify: notify && !!order.email }, key)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        order.status === key ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
                      {saving === key ? "…" : m.label}
                    </button>
                  ))}
                </div>
                {order.email && (
                  <label className="mt-3 flex items-center gap-2 text-[11px] text-[#161513]/70 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={notify}
                      onChange={(e) => setNotify(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#d6cfc2] accent-[#161513]"
                    />
                    Notifier le client par email ({order.email})
                  </label>
                )}
                {sentInfo && (
                  <p className="mt-2 rounded-lg bg-[#edf5ef] px-2.5 py-1.5 text-[11px] text-[#235334]">
                    {sentInfo}
                  </p>
                )}
              </section>

              <section className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
                <p className="px-4 pt-4 text-xs font-semibold">Articles</p>
                <ul className="divide-y divide-[#efe9df]">
                  {order.items.map((it, i) => (
                    <li key={i} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                      <span className="min-w-0">
                        <span className="block font-medium">{it.name}</span>
                        <span className="block text-[11px] text-[#161513]/50">
                          {it.quantity} {it.isFabric ? "m" : "×"} {it.color ? `· ${it.color}` : ""}
                        </span>
                      </span>
                      <span className="tabular-nums">{money((it.price || 0) * (it.quantity || 1), order.currency)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="space-y-1 border-t border-[#efe9df] bg-[#faf8f5] px-4 py-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#161513]/55">Sous-total</dt>
                    <dd className="tabular-nums">{money(order.subtotal, order.currency)}</dd>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-[#161513]/55">Remise</dt>
                      <dd className="tabular-nums">− {money(order.discount, order.currency)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#161513]/55">Livraison ({order.shippingMethod || "—"})</dt>
                    <dd className="tabular-nums">{money(order.shippingCost, order.currency)}</dd>
                  </div>
                  <div className="flex justify-between pt-1 text-base font-bold">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{money(order.total, order.currency)}</dd>
                  </div>
                </dl>
                <p className="px-4 pb-3 text-[10px] text-[#161513]/40">Montants calculés par le panier du navigateur : vérifiez-les avant confirmation.</p>
              </section>

              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-sm">
                <dl className="grid grid-cols-[110px_1fr] gap-y-2">
                  <dt className="text-xs text-[#161513]/50">Téléphone</dt>
                  <dd className="tabular-nums">{order.phone || "—"}</dd>
                  <dt className="text-xs text-[#161513]/50">Email</dt>
                  <dd className="break-all">{order.email || "—"}</dd>
                  {order.company && (
                    <>
                      <dt className="text-xs text-[#161513]/50">Société</dt>
                      <dd>
                        {order.company} {order.iceNumber ? `· ICE ${order.iceNumber}` : ""}
                      </dd>
                    </>
                  )}
                  <dt className="text-xs text-[#161513]/50">Adresse</dt>
                  <dd>{[order.address, order.apartment, order.city, order.country].filter(Boolean).join(", ") || "—"}</dd>
                  <dt className="text-xs text-[#161513]/50">Paiement</dt>
                  <dd>{PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod}</dd>
                  <dt className="text-xs text-[#161513]/50">Source</dt>
                  <dd className="flex flex-wrap items-center gap-1.5">
                    <SourceBadge source={order.source} />
                    <span className="text-xs text-[#161513]/60">{order.campaign || ""}</span>
                  </dd>
                </dl>
                {order.notes && <p className="mt-3 rounded-xl bg-[#faf8f5] p-3 text-sm whitespace-pre-wrap">{order.notes}</p>}
                {order.visitorId && (
                  <button type="button" onClick={() => onOpenVisitor(order.visitorId!)} className="mt-3 text-xs font-semibold underline underline-offset-4 cursor-pointer">
                    Voir le parcours du client →
                  </button>
                )}
              </section>

              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <label className="mb-2 block text-xs font-semibold" htmlFor="order-notes">
                  Notes internes
                </label>
                <textarea
                  id="order-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Numéro de suivi Amana, date de livraison…"
                  className="w-full resize-none rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#161513]"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-[#a3402a]">{error}</span>
                  <Button variant="primary" onClick={() => patch({ adminNotes: notes }, "notes")} disabled={saving === "notes" || notes === (order.adminNotes || "")}>
                    {saving === "notes" ? "Enregistrement…" : "Enregistrer"}
                  </Button>
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
