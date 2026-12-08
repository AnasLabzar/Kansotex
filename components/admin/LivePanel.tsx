"use client";

import { Card, localTime, countryName, deviceLabel, Empty, eventLabel, PageTitle, prettyPath, SourceBadge, StatusPill, timeAgo, TYPE_META } from "./ui";
import { visitorName } from "./VisitorsPanel";
import type { Lead, Live } from "./types";

export function LivePanel({
  live,
  onOpenVisitor,
  onOpenLead,
}: {
  live: Live | null;
  onOpenVisitor: (id: string) => void;
  onOpenLead: (l: Lead) => void;
}) {
  return (
    <div className="space-y-5">
      <PageTitle title="En direct" eyebrow="Actualisé automatiquement toutes les 10 secondes" />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#161513] bg-[#161513] p-5 text-[#faf8f5]">
          <p className="flex items-center gap-2 text-[11px] text-[#faf8f5]/60">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5fbf7a] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5fbf7a]" />
            </span>
            Sur le site maintenant
          </p>
          <p className="mt-2 font-termina text-[32px] leading-none tabular-nums">{live ? live.online.length : "–"}</p>
          <p className="mt-2 text-[11px] text-[#faf8f5]/50">actifs ces 5 dernières minutes</p>
        </div>
        <div className="rounded-2xl border border-[#e5dfd5] bg-white p-5">
          <p className="text-[11px] text-[#161513]/55">Sur la page Demande de lit</p>
          <p className="mt-2 font-termina text-[32px] leading-none tabular-nums">
            {live ? live.online.filter((o) => o.current?.path.includes("/demande-lit")).length : "–"}
          </p>
          <p className="mt-2 text-[11px] text-[#161513]/40">en train de remplir ou de consulter</p>
        </div>
        <div className="rounded-2xl border border-[#e5dfd5] bg-white p-5">
          <p className="text-[11px] text-[#161513]/55">Demandes à traiter</p>
          <p className="mt-2 font-termina text-[32px] leading-none tabular-nums">{live ? live.newLeadCount : "–"}</p>
          <p className="mt-2 text-[11px] text-[#161513]/40">statut « Nouvelle »</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Visiteurs en ligne" className="lg:col-span-3" padded={false}>
          {!live || live.online.length === 0 ? (
            <div className="p-5">
              <Empty title="Personne en ce moment">Les visiteurs ayant accepté les cookies apparaissent ici dès qu&apos;ils naviguent.</Empty>
            </div>
          ) : (
            <ul className="divide-y divide-[#efe9df]">
              {live.online.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => onOpenVisitor(o.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5fbf7a] opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5fbf7a]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{visitorName(o)}</span>
                      <span className="block truncate text-[11px] text-[#161513]/55">
                        {o.current ? prettyPath(o.current.path) : "—"} · {o.model || deviceLabel(o.device)} · {[o.city, countryName(o.country)].filter(Boolean).join(", ")}
                        {localTime(o.timezone) ? ` · ${localTime(o.timezone)} chez lui` : ""}
                      </span>
                    </span>
                    <SourceBadge source={o.source} />
                    <span className="hidden w-20 text-right text-[11px] text-[#161513]/45 sm:block">{timeAgo(o.lastSeenAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Activité récente" subtitle="30 dernières minutes" className="lg:col-span-2" padded={false}>
          {!live || live.recent.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#161513]/45">Aucune activité.</p>
          ) : (
            <ol className="kx-scroll max-h-[520px] divide-y divide-[#efe9df] overflow-y-auto">
              {live.recent.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => onOpenVisitor(e.visitorId)} className="flex w-full items-start gap-3 px-5 py-2.5 text-left hover:bg-[#faf8f5] cursor-pointer">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.type === "lead" ? "bg-[#161513]" : e.type === "page_view" ? "bg-[#d8cbb6]" : "bg-[#c5a059]"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold">{eventLabel(e.type)}</span>
                      <span className="block truncate text-[11px] text-[#161513]/55">{prettyPath(e.path)}</span>
                    </span>
                    <span className="text-[10px] text-[#161513]/40">{timeAgo(e.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      {live && live.newLeads.length > 0 && (
        <Card title="Nouvelles demandes" padded={false}>
          <ul className="divide-y divide-[#efe9df]">
            {live.newLeads.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => onOpenLead(l)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{l.name}</span>
                    <span className="block truncate text-[11px] text-[#161513]/55">
                      {TYPE_META[l.type]?.label} · {l.summary}
                    </span>
                  </span>
                  <StatusPill status={l.status} />
                  <span className="w-20 text-right text-[11px] text-[#161513]/45">{timeAgo(l.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
