"use client";

import { useEffect, useMemo, useState } from "react";
import { useApi } from "./useApi";
import { Button, Empty, PageTitle, Skeleton, SourceBadge, STATUS_META, StatusPill, timeAgo, TYPE_META, dateTime } from "./ui";
import type { Lead } from "./types";

type LeadsResponse = { leads: Lead[]; counts: { status: string; n: number }[] };

function toCsv(rows: Lead[]): string {
  const cols = ["reference", "createdAt", "type", "status", "name", "phone", "email", "city", "summary", "source", "campaign", "adContent", "notes"] as const;
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(";"), ...rows.map((r) => cols.map((c) => esc(r[c])).join(";"))].join("\n");
}

export function LeadsPanel({
  onOpenLead,
  refreshKey,
  lastUpdated,
}: {
  onOpenLead: (l: Lead) => void;
  refreshKey: number;
  lastUpdated: Lead | null;
}) {
  const [status, setStatus] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const url = `/api/admin/leads?status=${status}&type=${type}&q=${encodeURIComponent(debounced)}&_=${refreshKey}`;
  const { data, loading, error, setData } = useApi<LeadsResponse>(url);

  // Reflect edits made in the drawer without refetching
  useEffect(() => {
    if (!lastUpdated) return;
    queueMicrotask(() =>
      setData((d) => (d ? { ...d, leads: d.leads.map((l) => (l.id === lastUpdated.id ? lastUpdated : l)) } : d))
    );
  }, [lastUpdated, setData]);

  const counts = useMemo(() => {
    const m: Record<string, number> = { ALL: 0 };
    for (const c of data?.counts || []) {
      m[c.status] = c.n;
      m.ALL += c.n;
    }
    return m;
  }, [data]);

  const exportCsv = () => {
    if (!data) return;
    const blob = new Blob(["﻿" + toCsv(data.leads)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kansotex-demandes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-5">
      <PageTitle title="Demandes de devis" eyebrow="Phase devis · sans prix ni checkout — demande-lit, devis, contact">
        <Button onClick={exportCsv} disabled={!data?.leads.length}>
          Exporter CSV
        </Button>
      </PageTitle>

      {/* Status tabs */}
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max gap-1.5">
          {["ALL", ...Object.keys(STATUS_META)].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                status === s ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513]"
              }`}
            >
              {s === "ALL" ? "Toutes" : STATUS_META[s].label}
              <span className={`tabular-nums ${status === s ? "text-[#c5a059]" : "text-[#161513]/40"}`}>{counts[s] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher</span>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161513]/35" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nom, téléphone, référence, dimension, campagne…"
            className="h-10 w-full rounded-full border border-[#e5dfd5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#161513]"
          />
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="h-10 rounded-full border border-[#e5dfd5] bg-white px-4 text-sm outline-none focus:border-[#161513] cursor-pointer"
          aria-label="Type de demande"
        >
          <option value="ALL">Tous les formulaires</option>
          {Object.entries(TYPE_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {error && <Empty title="Impossible de charger les demandes">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}

      {data && data.leads.length === 0 && (
        <Empty title="Aucune demande">
          Les demandes envoyées depuis le site (demande de lit, devis, contact, newsletter) apparaîtront ici en temps réel.
        </Empty>
      )}

      {data && data.leads.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
          {/* Desktop table */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-[#faf8f5] text-[11px] text-[#161513]/50">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Client</th>
                <th className="px-4 py-2.5 text-left font-semibold">Demande</th>
                <th className="px-4 py-2.5 text-left font-semibold">Source</th>
                <th className="px-4 py-2.5 text-left font-semibold">Statut</th>
                <th className="px-4 py-2.5 text-right font-semibold">Reçue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe9df]">
              {data.leads.map((l) => (
                <tr key={l.id} onClick={() => onOpenLead(l)} className="cursor-pointer hover:bg-[#faf8f5]">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{l.name}</p>
                    <p className="text-[11px] tabular-nums text-[#161513]/50">{l.phone || l.email || "—"}</p>
                  </td>
                  <td className="max-w-[320px] px-4 py-3">
                    <p className="text-[11px] font-semibold text-[#c5a059]">{TYPE_META[l.type]?.label}</p>
                    <p className="truncate text-xs text-[#161513]/75">{l.summary}</p>
                  </td>
                  <td className="px-4 py-3">
                    <SourceBadge source={l.source} />
                    {l.campaign && <p className="mt-1 max-w-[160px] truncate text-[10px] text-[#161513]/45">{l.campaign}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={l.status} />
                  </td>
                  <td className="px-4 py-3 text-right text-[11px] text-[#161513]/50" title={dateTime(l.createdAt)}>
                    {timeAgo(l.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="divide-y divide-[#efe9df] md:hidden">
            {data.leads.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => onOpenLead(l)} className="w-full px-4 py-3.5 text-left active:bg-[#faf8f5] cursor-pointer">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{l.name}</span>
                    <StatusPill status={l.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-[#161513]/70">
                    <span className="font-semibold text-[#c5a059]">{TYPE_META[l.type]?.short}</span> · {l.summary}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#161513]/45">
                    <span className="tabular-nums">{l.phone || l.email}</span>
                    <span>{timeAgo(l.createdAt)}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
