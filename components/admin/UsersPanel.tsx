"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useApi } from "./useApi";
import { Button, dateTime, Empty, PageTitle, Skeleton, timeAgo } from "./ui";
import type { AdminUser } from "./types";
import { useSwipeToClose } from "./kit";

// =============================================================================
// Utilisateurs — every account, its role and what it can access.
// Admins: full dashboard access, no trade discount. Pro roles: discount.
// =============================================================================

type UsersResponse = { users: AdminUser[]; counts: Record<string, number> };

export const ROLE_META: Record<string, { label: string; short: string; dot: string; bg: string; text: string; access: string[] }> = {
  ADMIN: {
    label: "Administrateur",
    short: "Admin",
    dot: "#161513",
    bg: "#161513",
    text: "#c5a059",
    access: [
      "Accès complet au tableau de bord : demandes, commandes, visiteurs, en direct, Google",
      "Gestion des utilisateurs, rôles et remises",
      "Boutique & catalogue : produits, prix, catégories",
      "Connexion par mot de passe sur /admin (session 12 h)",
      "Pas de remise : voit les prix publics",
    ],
  },
  ARCHITECT: {
    label: "Architecte",
    short: "Architecte",
    dot: "#3d6b8c",
    bg: "#eaf1f6",
    text: "#2c5571",
    access: ["Espace Pro (connexion par code email, 30 jours)", "Prix professionnels avec sa remise", "Demandes de devis et nuanciers", "Aucun accès à l'administration"],
  },
  DECORATOR: {
    label: "Décorateur",
    short: "Décorateur",
    dot: "#7a5aa8",
    bg: "#f1ecf8",
    text: "#5b4385",
    access: ["Espace Pro (connexion par code email, 30 jours)", "Prix professionnels avec sa remise", "Demandes de devis et nuanciers", "Aucun accès à l'administration"],
  },
  HOTEL: {
    label: "Hôtellerie",
    short: "Hôtel",
    dot: "#a7792e",
    bg: "#f7efe0",
    text: "#7a5a1c",
    access: ["Espace Pro (connexion par code email, 30 jours)", "Prix professionnels avec sa remise", "Demandes de devis et nuanciers", "Aucun accès à l'administration"],
  },
  CUSTOMER: {
    label: "Client",
    short: "Client",
    dot: "#8c857a",
    bg: "#f3f0ea",
    text: "#5d574e",
    access: ["Compte client (connexion par code email)", "Prix publics, sans remise par défaut", "Aucun accès à l'administration"],
  },
};
const ROLES = Object.keys(ROLE_META);
const pct = (d: number) => `${Math.round((d || 0) * 100)} %`;

export function RolePill({ role }: { role: string }) {
  const m = ROLE_META[role] || ROLE_META.CUSTOMER;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: m.bg, color: m.text }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: role === "ADMIN" ? m.text : m.dot }} />
      {m.label}
    </span>
  );
}

function Avatar({ u }: { u: AdminUser }) {
  const initials = (u.name || u.email).split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const admin = u.role === "ADMIN";
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${admin ? "bg-[#161513] text-[#c5a059]" : "bg-[#f3eee5] text-[#161513]/70"}`}>
      {initials || "?"}
    </span>
  );
}

export function UsersPanel() {
  const [role, setRole] = useState("ALL");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<AdminUser | null>(null);
  const { data, loading, error, setData } = useApi<UsersResponse>("/api/admin/users");

  const users = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.users || []).filter(
      (u) =>
        (role === "ALL" || (role === "PRO" ? ["ARCHITECT", "DECORATOR", "HOTEL"].includes(u.role) : u.role === role)) &&
        (!term || [u.email, u.name, u.companyName].some((v) => (v || "").toLowerCase().includes(term)))
    );
  }, [data, role, q]);

  const counts = data?.counts || {};
  const total = data?.users.length || 0;
  const proCount = (counts.ARCHITECT || 0) + (counts.DECORATOR || 0) + (counts.HOTEL || 0);

  const onUpdated = (u: AdminUser) => {
    setData((d) => {
      if (!d) return d;
      const list = d.users.map((x) => (x.id === u.id ? u : x));
      const c: Record<string, number> = {};
      for (const x of list) c[x.role] = (c[x.role] || 0) + 1;
      return { users: list, counts: c };
    });
    setOpen(u);
  };

  const filters: { id: string; label: string; n: number }[] = [
    { id: "ALL", label: "Tous", n: total },
    { id: "ADMIN", label: "Administrateurs", n: counts.ADMIN || 0 },
    { id: "PRO", label: "Professionnels", n: proCount },
    { id: "CUSTOMER", label: "Clients", n: counts.CUSTOMER || 0 },
  ];

  return (
    <div className="space-y-5">
      <PageTitle title="Utilisateurs" eyebrow="Comptes, rôles et accès">
        {data && (
          <span className="rounded-full border border-[#e5dfd5] bg-white px-3.5 py-1.5 text-xs">
            <b className="tabular-nums">{total}</b> compte{total > 1 ? "s" : ""}
          </span>
        )}
      </PageTitle>

      {/* Access summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { k: "ADMIN", title: "Administrateurs", n: counts.ADMIN || 0, text: "Tout voir et tout modifier. Sans remise." },
          { k: "PRO", title: "Professionnels", n: proCount, text: "Espace Pro et prix avec remise." },
          { k: "CUSTOMER", title: "Clients", n: counts.CUSTOMER || 0, text: "Compte client, prix publics." },
        ].map((c) => (
          <button
            key={c.k}
            type="button"
            onClick={() => setRole(role === c.k ? "ALL" : c.k)}
            className={`rounded-2xl border p-4 text-left transition cursor-pointer ${role === c.k ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white hover:border-[#161513]/30"}`}
          >
            <p className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${role === c.k ? "text-[#c5a059]" : "text-[#161513]/45"}`}>{c.title}</p>
            <p className="mt-1 font-termina text-2xl tabular-nums">{c.n}</p>
            <p className={`mt-1 text-[11.5px] ${role === c.k ? "text-[#faf8f5]/70" : "text-[#161513]/55"}`}>{c.text}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-1.5">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRole(f.id)}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  role === f.id ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513]"
                }`}
              >
                {f.label}
                <span className={`tabular-nums ${role === f.id ? "text-[#c5a059]" : "text-[#161513]/40"}`}>{f.n}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="relative block flex-1">
          <span className="sr-only">Rechercher un utilisateur</span>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161513]/35" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, email, société…" className="h-10 w-full rounded-full border border-[#e5dfd5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#161513]" />
        </label>
      </div>

      {error && <Empty title="Impossible de charger les utilisateurs">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[360px]" />}
      {data && users.length === 0 && <Empty title="Aucun compte ne correspond">Modifiez le filtre ou la recherche.</Empty>}

      {data && users.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-[#faf8f5] text-[11px] text-[#161513]/50">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Utilisateur</th>
                <th className="px-4 py-2.5 text-left font-semibold">Rôle</th>
                <th className="px-4 py-2.5 text-left font-semibold">Accès</th>
                <th className="px-4 py-2.5 text-right font-semibold">Remise</th>
                <th className="px-4 py-2.5 text-right font-semibold">Créé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe9df]">
              {users.map((u) => (
                <tr key={u.id} onClick={() => setOpen(u)} className="cursor-pointer hover:bg-[#faf8f5]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar u={u} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {u.name || "—"} {u.isMe && <span className="ml-1 rounded-full bg-[#f3eee5] px-2 py-0.5 text-[10px] font-semibold text-[#7a5a1c]">Vous</span>}
                        </p>
                        <p className="truncate text-[11px] text-[#161513]/50">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <RolePill role={u.role} />
                  </td>
                  <td className="px-4 py-3 text-xs text-[#161513]/65">
                    {u.role === "ADMIN" ? "Administration complète" : ["ARCHITECT", "DECORATOR", "HOTEL"].includes(u.role) ? (u.isVerifiedPro ? "Espace Pro · vérifié" : "Espace Pro · en attente") : "Compte client"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{u.role === "ADMIN" ? <span className="text-[#161513]/35">—</span> : <b>{pct(u.tradeDiscount)}</b>}</td>
                  <td className="px-4 py-3 text-right text-[11px] text-[#161513]/50" title={dateTime(u.createdAt)}>
                    {timeAgo(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-[#efe9df] md:hidden">
            {users.map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => setOpen(u)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-[#faf8f5] cursor-pointer">
                  <Avatar u={u} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{u.name || u.email}</span>
                    <span className="block truncate text-[11px] text-[#161513]/50">{u.email}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <RolePill role={u.role} />
                    {u.role !== "ADMIN" && <span className="text-[11px] font-semibold tabular-nums">{pct(u.tradeDiscount)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <UserDrawer user={open} onClose={() => setOpen(null)} onUpdated={onUpdated} />
    </div>
  );
}

function UserDrawer({ user, onClose, onUpdated }: { user: AdminUser | null; onClose: () => void; onUpdated: (u: AdminUser) => void }) {
  const swipe = useSwipeToClose(onClose);
  const [role, setRole] = useState("CUSTOMER");
  const [discount, setDiscount] = useState(0);
  const [verified, setVerified] = useState(false);
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [activity, setActivity] = useState<{ leads: number; orders: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setRole(user.role);
      setDiscount(Math.round(user.tradeDiscount * 100));
      setVerified(user.isVerifiedPro);
      setCompany(user.companyName || "");
      setMsg(null);
      setActivity(null);
    });
    fetch(`/api/admin/users?id=${encodeURIComponent(user.id)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => j.success && setActivity(j.activity))
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isPro = ["ARCHITECT", "DECORATOR", "HOTEL"].includes(role);
  const dirty =
    !!user &&
    (role !== user.role ||
      (role !== "ADMIN" && discount !== Math.round(user.tradeDiscount * 100)) ||
      (isPro && verified !== user.isVerifiedPro) ||
      company !== (user.companyName || ""));

  const save = async () => {
    if (!user) return;
    if (role !== user.role && role === "ADMIN" && !window.confirm(`Donner l'accès administrateur complet à ${user.email} ?`)) return;
    if (role !== user.role && user.role === "ADMIN" && !window.confirm(`Retirer l'accès administrateur de ${user.email} ?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, role, tradeDiscount: discount / 100, isVerifiedPro: verified, companyName: company }),
      });
      const j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.error || "Erreur");
      onUpdated(j.user);
      setMsg({ ok: true, text: "Modifications enregistrées." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const meta = ROLE_META[role] || ROLE_META.CUSTOMER;

  return (
    <AnimatePresence>
      {user && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-[#161513]/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label={`Utilisateur ${user.email}`}
            className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-[540px] flex-col bg-[#f8f6f0] shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            {...swipe}
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#e5dfd5] bg-white px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar u={user} />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold">{user.name || user.email}</h2>
                  <p className="truncate text-[12px] text-[#161513]/55">{user.email}</p>
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#f3eee5] cursor-pointer">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="kx-scroll flex-1 space-y-4 overflow-y-auto p-5">
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-[11px] text-[#161513]/45">Rôle actuel</dt>
                    <dd className="mt-1">
                      <RolePill role={user.role} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#161513]/45">Connexion</dt>
                    <dd className="mt-1 font-medium">{user.login === "password" ? "Mot de passe (/admin)" : "Code par email (/pro)"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#161513]/45">Créé le</dt>
                    <dd className="mt-1 font-medium">{dateTime(user.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#161513]/45">Activité</dt>
                    <dd className="mt-1 font-medium">{activity ? `${activity.leads} demande${activity.leads > 1 ? "s" : ""} · ${activity.orders} commande${activity.orders > 1 ? "s" : ""}` : "…"}</dd>
                  </div>
                  {user.siret && (
                    <div className="col-span-2">
                      <dt className="text-[11px] text-[#161513]/45">ICE / SIRET</dt>
                      <dd className="mt-1 font-medium">{user.siret}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <p className="text-xs font-semibold">Rôle et accès</p>
                {user.isMe && <p className="mt-1 text-[11.5px] text-[#161513]/50">C&apos;est votre compte : votre rôle ne peut pas être modifié ici.</p>}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={user.isMe && r !== user.role}
                      onClick={() => setRole(r)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                        role === r ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                      }`}
                    >
                      {ROLE_META[r].label}
                    </button>
                  ))}
                </div>
                <ul className="mt-4 space-y-1.5 rounded-xl bg-[#faf8f5] p-3">
                  {meta.access.map((a) => (
                    <li key={a} className="flex items-start gap-2 text-[12px] text-[#161513]/70">
                      <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c5a059]" />
                      {a}
                    </li>
                  ))}
                </ul>
              </section>

              {role !== "ADMIN" ? (
                <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">Remise professionnelle</p>
                    <span className="text-xl font-bold tabular-nums">{discount} %</span>
                  </div>
                  <input type="range" min={0} max={60} step={1} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="mt-3 w-full accent-[#161513]" aria-label="Remise en pourcentage" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[0, 10, 15, 20, 25, 30, 35].map((v) => (
                      <button key={v} type="button" onClick={() => setDiscount(v)} className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${discount === v ? "border-[#161513] bg-[#161513] text-white" : "border-[#e5dfd5] hover:border-[#161513]/40"}`}>
                        {v} %
                      </button>
                    ))}
                  </div>
                  {isPro && (
                    <label className="mt-4 flex items-center gap-2 text-[12.5px]">
                      <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="h-4 w-4 accent-[#161513]" />
                      Professionnel vérifié (accès aux prix pro)
                    </label>
                  )}
                </section>
              ) : (
                <section className="rounded-2xl border border-[#161513] bg-[#161513] p-4 text-[#faf8f5]">
                  <p className="text-xs font-semibold text-[#c5a059]">Administrateur</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#faf8f5]/75">
                    Accès complet aux données et aux réglages. Les administrateurs n&apos;ont pas de remise : ils voient les prix publics.
                  </p>
                </section>
              )}

              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <label className="block text-xs font-semibold" htmlFor="ktx-user-company">
                  Société
                </label>
                <input id="ktx-user-company" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-2 h-10 w-full rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-3 text-sm outline-none focus:border-[#161513]" />
              </section>
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-[#e5dfd5] bg-white px-5 py-3.5">
              <span className={`text-xs ${msg?.ok ? "text-[#22593a]" : "text-[#a3402a]"}`}>{msg?.text}</span>
              <Button variant="primary" onClick={save} disabled={!dirty || busy}>
                {busy ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
