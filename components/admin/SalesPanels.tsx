"use client";

import { useMemo, useState } from "react";
import { useApi } from "./useApi";
import { Button, Card, Empty, fmt, PageTitle, Skeleton, timeAgo } from "./ui";
import { BarList } from "./charts";
import { SegmentBar } from "./insights";
import { Badge, Chips, downloadCsv, Field, Input, Modal, rowCls, SearchInput, send, Stat, Table, tdCls, useMoney, useToast } from "./kit";

// ---------------------------------------------------------------------------
// Clients & B2B — one row per person across accounts, orders and requests
// ---------------------------------------------------------------------------

type Customer = {
  key: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  city: string | null;
  role: string;
  isPro: boolean;
  verified: boolean;
  discount: number;
  userId: string | null;
  orders: number;
  spent: number;
  leads: number;
  firstSeen: string;
  lastActivity: string;
};

const ROLE_LABEL: Record<string, string> = {
  HOTEL: "Hôtellerie",
  ARCHITECT: "Architecte",
  DECORATOR: "Décorateur",
  CUSTOMER: "Particulier",
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "·"
  );
}

export function CustomersPanel({ onGo }: { onGo: (s: "users") => void }) {
  const { data, loading, error } = useApi<{ customers: Customer[] }>("/api/admin/customers");
  const { fmt: money } = useMoney();
  const [seg, setSeg] = useState<"ALL" | "PRO" | "BUYERS" | "PROSPECTS">("ALL");
  const [q, setQ] = useState("");
  const all = useMemo(() => data?.customers || [], [data]);

  const list = useMemo(() => {
    const n = q.toLowerCase();
    return all
      .filter((c) => (seg === "PRO" ? c.isPro : seg === "BUYERS" ? c.orders > 0 : seg === "PROSPECTS" ? c.orders === 0 : true))
      .filter((c) => !n || [c.name, c.email, c.phone, c.company, c.city].some((f) => f && f.toLowerCase().includes(n)));
  }, [all, seg, q]);

  const buyers = all.filter((c) => c.orders > 0);
  const ltv = buyers.length ? buyers.reduce((s, c) => s + c.spent, 0) / buyers.length : 0;

  return (
    <div className="space-y-5">
      <PageTitle title="Clients" eyebrow="Particuliers & partenaires B2B">
        <Button
          onClick={() =>
            downloadCsv(`kansotex-clients-${new Date().toISOString().slice(0, 10)}.csv`, [
              ["Nom", "Société", "Email", "Téléphone", "Ville", "Profil", "Remise", "Commandes", "Total (EUR)", "Demandes", "Dernière activité"],
              ...list.map((c) => [
                c.name,
                c.company,
                c.email,
                c.phone,
                c.city,
                ROLE_LABEL[c.role] || c.role,
                c.discount ? `${Math.round(c.discount * 100)} %` : "",
                c.orders,
                c.spent.toFixed(2),
                c.leads,
                c.lastActivity,
              ]),
            ])
          }
          disabled={!list.length}
        >
          Exporter CSV
        </Button>
        <Button variant="primary" onClick={() => onGo("users")}>
          Gérer les accès pro
        </Button>
      </PageTitle>

      {error && !data && <Empty title="Clients indisponibles">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Contacts" value={fmt(all.length)} hint="comptes, commandes & demandes" />
            <Stat
              label="Clients acheteurs"
              value={fmt(buyers.length)}
              hint={`${all.length ? Math.round((buyers.length / all.length) * 100) : 0} % des contacts`}
            />
            <Stat
              label="Partenaires pro"
              value={fmt(all.filter((c) => c.isPro).length)}
              hint={`${all.filter((c) => c.verified).length} vérifié(s)`}
              tone="gold"
            />
            <Stat label="Panier cumulé moyen" value={money(ltv, "EUR", { compact: true })} hint="par client acheteur" />
          </div>

          <CustomerInsights all={all} />

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Chips
              value={seg}
              onChange={setSeg}
              items={[
                { value: "ALL", label: "Tous", count: all.length },
                {
                  value: "PRO",
                  label: "B2B pro",
                  count: all.filter((c) => c.isPro).length,
                },
                { value: "BUYERS", label: "Acheteurs", count: buyers.length },
                {
                  value: "PROSPECTS",
                  label: "Prospects",
                  count: all.length - buyers.length,
                },
              ]}
            />
            <SearchInput value={q} onChange={setQ} placeholder="Nom, société, téléphone…" />
          </div>

          {list.length === 0 ? (
            <Empty title="Aucun client">Les comptes, commandes et demandes du site alimentent automatiquement cette liste.</Empty>
          ) : (
            <Table
              head={[
                "Client",
                "Profil",
                { label: "Commandes", align: "right" },
                { label: "Total", align: "right" },
                { label: "Demandes", align: "right" },
                "Activité",
              ]}
              minWidth={860}
            >
              {list.map((c) => (
                <tr key={c.key} className={rowCls}>
                  <td className={tdCls}>
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${c.isPro ? "bg-[#161513] text-[#c5a059]" : "bg-[#f3eee5] text-[#161513]/60"}`}
                      >
                        {initials(c.company || c.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{c.company || c.name}</p>
                        <p className="truncate text-[11px] text-[#161513]/45">
                          {[c.company ? c.name : null, c.email || c.phone, c.city].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={c.isPro ? "gold" : "neutral"}>
                        {c.role === "ADMIN" ? "Équipe" : c.isPro ? (c.role !== "CUSTOMER" && ROLE_LABEL[c.role]) || "Pro · commande site" : "Particulier"}
                      </Badge>
                      {c.discount > 0 && <Badge tone="ink">−{Math.round(c.discount * 100)} %</Badge>}
                      {!c.userId && <Badge>Sans compte</Badge>}
                    </div>
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>{c.orders || "—"}</td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>{c.spent ? money(c.spent) : "—"}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{c.leads || "—"}</td>
                  <td className={`${tdCls} text-[12px] text-[#161513]/55`}>{timeAgo(c.lastActivity)}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </div>
  );
}

function CustomerInsights({ all }: { all: Customer[] }) {
  const { fmt: money } = useMoney();
  const [now] = useState(() => Date.now());
  const a = useMemo(() => {
    const buyers = all.filter((c) => c.orders > 0).sort((x, y) => y.spent - x.spent);
    const total = buyers.reduce((t, c) => t + c.spent, 0);
    const topN = Math.max(1, Math.ceil(buyers.length * 0.2));
    const topShare = total ? (buyers.slice(0, topN).reduce((t, c) => t + c.spent, 0) / total) * 100 : 0;
    const age = (c: Customer) => (c.lastActivity ? (now - new Date(c.lastActivity).getTime()) / 86_400_000 : Infinity);
    const recency = [
      {
        key: "a",
        name: "Actifs · < 30 j",
        color: "#161513",
        value: buyers.filter((c) => age(c) < 30).length,
      },
      {
        key: "b",
        name: "Tièdes · 30–90 j",
        color: "#c5a059",
        value: buyers.filter((c) => age(c) >= 30 && age(c) < 90).length,
      },
      {
        key: "c",
        name: "À relancer · 90–180 j",
        color: "#d9cbb3",
        value: buyers.filter((c) => age(c) >= 90 && age(c) < 180).length,
      },
      {
        key: "d",
        name: "Endormis · > 180 j",
        color: "#b4442a",
        value: buyers.filter((c) => age(c) >= 180).length,
      },
    ];
    const cities = new Map<string, number>();
    for (const c of all) {
      const k = (c.city || "").trim();
      if (k) cities.set(k.charAt(0).toUpperCase() + k.slice(1), (cities.get(k.charAt(0).toUpperCase() + k.slice(1)) || 0) + 1);
    }
    const mix = [
      {
        key: "pro",
        name: "Pro acheteurs",
        color: "#161513",
        value: buyers.filter((c) => c.isPro).length,
      },
      {
        key: "b2c",
        name: "Particuliers acheteurs",
        color: "#c5a059",
        value: buyers.filter((c) => !c.isPro).length,
      },
      {
        key: "prospect",
        name: "Prospects",
        color: "#e5dfd5",
        value: all.length - buyers.length,
      },
    ];
    return {
      buyers,
      topN,
      topShare,
      recency,
      mix,
      cities: [...cities.entries()]
        .map(([name, value]) => ({ name, value }))
        .sort((x, y) => y.value - x.value)
        .slice(0, 6),
      repeat: buyers.length ? (buyers.filter((c) => c.orders > 1).length / buyers.length) * 100 : 0,
    };
  }, [all, now]);

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <Card title="Composition du fichier" subtitle={`${a.repeat.toFixed(0)} % des acheteurs ont commandé plusieurs fois`}>
        <SegmentBar items={a.mix} format={(n) => String(n)} />
      </Card>
      <Card title="Fraîcheur des acheteurs" subtitle="Dernière activité · base de relance">
        <SegmentBar items={a.recency} format={(n) => String(n)} />
      </Card>
      <Card title="Concentration du CA" subtitle={`Les ${a.topN} premiers clients (20 %) pèsent ${a.topShare.toFixed(0)} % du CA`}>
        <BarList items={a.buyers.slice(0, 5).map((c) => ({ name: c.company || c.name, value: c.spent }))} format={(n) => money(n, "EUR", { compact: true })} />
        {a.cities.length > 0 && (
          <p className="mt-3 text-[11px] text-[#161513]/55">
            Villes principales :{" "}
            {a.cities
              .slice(0, 4)
              .map((c) => `${c.name} (${c.value})`)
              .join(" · ")}
          </p>
        )}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Promotions
// ---------------------------------------------------------------------------

type Promo = {
  id: string;
  code: string;
  discountPercent: number;
  description: string;
  uses: number;
  isActive: boolean;
  createdAt: string;
};

export function PromosPanel() {
  const { data, loading, error, reload } = useApi<{ promos: Promo[] }>("/api/promo");
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Promo | null>(null);
  const [f, setF] = useState({
    code: "",
    discountPercent: "10",
    description: "",
  });
  const [busy, setBusy] = useState(false);
  const promos = data?.promos || [];

  const create = async () => {
    setBusy(true);
    const r = await send("/api/promo", "POST", {
      ...f,
      code: f.code.toUpperCase().replace(/\s+/g, ""),
      discountPercent: Number(f.discountPercent),
    });
    setBusy(false);
    if (r.success) {
      toast(`Code ${f.code.toUpperCase()} activé`);
      setF({ code: "", discountPercent: "10", description: "" });
      setCreating(false);
      reload();
    } else toast(r.error || "Erreur", "error");
  };
  const toggle = async (p: Promo) => {
    const r = await send("/api/promo", "PUT", { id: p.id });
    if (r.success) {
      toast(p.isActive ? `${p.code} désactivé` : `${p.code} réactivé`);
      reload();
    } else toast(r.error || "Erreur", "error");
  };
  const remove = async () => {
    if (!confirmDel) return;
    setBusy(true);
    const res = await fetch(`/api/promo?id=${encodeURIComponent(confirmDel.id)}`, { method: "DELETE" })
      .then((r) => r.json())
      .catch(() => ({ success: false }));
    setBusy(false);
    if (res.success) {
      toast(`${confirmDel.code} supprimé`);
      setConfirmDel(null);
      reload();
    } else toast(res.error || "Erreur", "error");
  };

  return (
    <div className="space-y-5">
      <PageTitle title="Promotions" eyebrow="Codes de réduction">
        <Button variant="primary" onClick={() => setCreating(true)}>
          + Nouveau code
        </Button>
      </PageTitle>
      {error && !data && <Empty title="Promotions indisponibles">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[300px]" />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Codes actifs" value={fmt(promos.filter((p) => p.isActive).length)} hint={`sur ${promos.length}`} />
            <Stat label="Utilisations" value={fmt(promos.reduce((s, p) => s + (p.uses || 0), 0))} hint="tous codes confondus" />
            <Stat
              label="Remise moyenne"
              value={`${fmt(promos.length ? promos.reduce((s, p) => s + p.discountPercent, 0) / promos.length : 0)}%`}
              hint="moyenne des codes"
              tone="gold"
            />
            <Stat label="Le plus utilisé" value={[...promos].sort((a, b) => b.uses - a.uses)[0]?.code || "—"} hint="code favori" />
          </div>
          {promos.length === 0 ? (
            <Empty title="Aucun code promo" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {promos.map((p) => (
                <div
                  key={p.id}
                  className={`relative overflow-hidden rounded-2xl border p-5 transition ${p.isActive ? "border-[#e5dfd5] bg-white" : "border-dashed border-[#e5dfd5] bg-white/50"}`}
                >
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#c5a059]/10" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div>
                      <p className={`font-mono text-[17px] font-bold tracking-[0.12em] ${p.isActive ? "text-[#161513]" : "text-[#161513]/40 line-through"}`}>
                        {p.code}
                      </p>
                      <p className="mt-1 text-xs text-[#161513]/55">{p.description}</p>
                    </div>
                    <span className="font-termina text-[22px] text-[#9a7633]">−{p.discountPercent}</span>
                  </div>
                  <div className="relative mt-5 flex items-center justify-between">
                    <span className="text-[11px] text-[#161513]/45">
                      {fmt(p.uses)} utilisation{p.uses > 1 ? "s" : ""}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggle(p)}
                        className="rounded-full border border-[#e5dfd5] px-3 py-1 text-[11px] font-semibold hover:border-[#161513]/40 cursor-pointer"
                      >
                        {p.isActive ? "Désactiver" : "Activer"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDel(p)}
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#a3402a] hover:bg-[#f7e6e1] cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-[#161513]/45">Les remises pro par compte (architectes, hôtels) se règlent dans Administration › Utilisateurs.</p>
        </>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        eyebrow="Promotions"
        title="Nouveau code"
        footer={
          <>
            <Button onClick={() => setCreating(false)}>Annuler</Button>
            <Button variant="primary" onClick={create} disabled={busy || !f.code || !Number(f.discountPercent)}>
              Activer le code
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
          <Field label="Code">
            <Input
              value={f.code}
              onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })}
              placeholder="RIAD15"
              className="font-mono tracking-widest"
              autoFocus
            />
          </Field>
          <Field label="Remise %">
            <Input type="number" min="1" max="90" value={f.discountPercent} onChange={(e) => setF({ ...f, discountPercent: e.target.value })} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Offre riads partenaires" />
          </Field>
        </div>
      </Modal>
      <Modal
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        eyebrow="Confirmation"
        title={`Supprimer ${confirmDel?.code} ?`}
        footer={
          <>
            <Button onClick={() => setConfirmDel(null)}>Annuler</Button>
            <Button variant="primary" onClick={remove} disabled={busy} className="!bg-[#8a3220]">
              Supprimer définitivement
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#161513]/70">
          Le code ne sera plus accepté au panier et son compteur d&apos;utilisations sera perdu. Pour le suspendre seulement, utilisez « Désactiver ».
        </p>
      </Modal>
    </div>
  );
}
