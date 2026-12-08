"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useApi } from "./useApi";
import {
  regionName,
  localTime,
  countryName,
  dateTime,
  deviceLabel,
  Empty,
  eventLabel,
  fmt,
  PageTitle,
  prettyPath,
  Segmented,
  Skeleton,
  SourceBadge,
  StatusPill,
  timeAgo,
  TYPE_META,
} from "./ui";
import type { Lead, TrackEvent, Visitor } from "./types";
import { useSwipeToClose } from "./kit";

export function visitorName(v: Pick<Visitor, "id" | "name">) {
  return v.name || `Visiteur ${v.id.slice(0, 4).toUpperCase()}`;
}

function DeviceIcon({ device }: { device: string | null }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#161513]/45" fill="none" stroke="currentColor" strokeWidth="1.6" aria-label={deviceLabel(device)}>
      {device === "mobile" ? (
        <rect x="7" y="2.5" width="10" height="19" rx="2" />
      ) : device === "tablet" ? (
        <rect x="4.5" y="3" width="15" height="18" rx="2" />
      ) : (
        <>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="M8 20h8M12 16v4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function VisitorsPanel({ onOpenVisitor }: { onOpenVisitor: (id: string) => void }) {
  const [filter, setFilter] = useState<"all" | "identified">("all");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [limit, setLimit] = useState(100);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, loading, error } = useApi<{ visitors: Visitor[] }>(
    `/api/admin/visitors?identified=${filter === "identified" ? 1 : 0}&q=${encodeURIComponent(debounced)}&limit=${limit}`,
    { refreshMs: 30_000 }
  );

  return (
    <div className="space-y-5">
      <PageTitle title="Visiteurs" eyebrow="Parcours des visiteurs ayant accepté les cookies">
        <Segmented
          options={[
            { value: "all", label: "Tous" },
            { value: "identified", label: "Identifiés" },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </PageTitle>

      <label className="relative block">
        <span className="sr-only">Rechercher un visiteur</span>
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161513]/35" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nom, téléphone, ville, source, campagne…"
          className="h-10 w-full rounded-full border border-[#e5dfd5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#161513]"
        />
      </label>

      {error && <Empty title="Impossible de charger les visiteurs">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}
      {data && data.visitors.length === 0 && (
        <Empty title="Aucun visiteur suivi pour l'instant">
          Seuls les visiteurs qui acceptent les cookies sont suivis. Dès qu&apos;un visiteur envoie un formulaire, son nom apparaît ici avec tout son parcours.
        </Empty>
      )}

      {data && data.visitors.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
          <ul className="divide-y divide-[#efe9df]">
            {data.visitors.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => onOpenVisitor(v.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      v.leadCount ? "bg-[#161513] text-[#c5a059]" : "bg-[#f3eee5] text-[#161513]/60"
                    }`}
                  >
                    {v.name ? v.name.slice(0, 1).toUpperCase() : "?"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{visitorName(v)}</span>
                      {v.leadCount > 0 && (
                        <span className="rounded-full bg-[#f6eedc] px-2 py-0.5 text-[10px] font-semibold text-[#7a5a1c]">
                          {v.leadCount} demande{v.leadCount > 1 ? "s" : ""}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-[11px] text-[#161513]/50">
                      <DeviceIcon device={v.device} />
                      <span className="truncate">
                        {[v.city, countryName(v.country)].filter(Boolean).join(", ")} · {v.deviceModel || deviceLabel(v.device)}
                        {v.os ? ` · ${v.os}${v.osVersion ? ` ${v.osVersion}` : ""}` : ""} · {fmt(v.sessions)} visite{v.sessions > 1 ? "s" : ""}
                      </span>
                    </span>
                  </span>
                  <span className="hidden flex-col items-end gap-1 sm:flex">
                    <SourceBadge source={v.lastSource || v.firstSource} />
                    {(v.lastCampaign || v.firstCampaign) && (
                      <span className="max-w-[160px] truncate text-[10px] text-[#161513]/45">{v.lastCampaign || v.firstCampaign}</span>
                    )}
                  </span>
                  <span className="w-20 text-right text-[11px] text-[#161513]/45">{timeAgo(v.lastSeenAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          {data.visitors.length >= limit && (
            <div className="border-t border-[#efe9df] p-3 text-center">
              <button type="button" onClick={() => setLimit((l) => l + 100)} className="text-xs font-semibold underline underline-offset-4 cursor-pointer">
                Afficher 100 visiteurs de plus
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Journey drawer
// ---------------------------------------------------------------------------

type Journey = { visitor: Visitor; events: TrackEvent[]; leads: Lead[] };

function eventDetail(e: TrackEvent): string {
  if (e.type === "form_step") {
    const s = e.data.step;
    return s === "submit" ? "Clic sur « Envoyer ma demande »" : `Passage à l'étape ${s}`;
  }
  if (e.type === "whatsapp" || e.type === "call" || e.type === "click") return String(e.data.label || "");
  if (e.type === "lead") return String(e.data.summary || e.title || "");
  return e.title || "";
}

export function VisitorDrawer({ visitorId, onClose, onOpenLead }: { visitorId: string | null; onClose: () => void; onOpenLead: (l: Lead) => void }) {
  const swipe = useSwipeToClose(onClose);
  const { data, loading, error } = useApi<Journey>(visitorId ? `/api/admin/visitors?id=${encodeURIComponent(visitorId)}` : null);

  // Group events by session (most recent first)
  const sessions = useMemo(() => {
    if (!data) return [];
    const map = new Map<string, TrackEvent[]>();
    for (const e of data.events) {
      const key = e.sessionId === "server" ? `lead-${e.id}` : e.sessionId;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return [...map.values()].map((evs) => [...evs].reverse());
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const v = data?.visitor;

  return (
    <AnimatePresence>
      {visitorId && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-[#161513]/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label="Parcours du visiteur"
            className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-[560px] flex-col bg-[#f8f6f0] shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            {...swipe}
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#e5dfd5] bg-white px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5a059]">Parcours visiteur</p>
                <h2 className="mt-1 truncate text-lg font-bold">{v ? visitorName(v) : "…"}</h2>
                {v && (
                  <p className="text-[11px] text-[#161513]/50">
                    Première visite {dateTime(v.createdAt)} · vu {timeAgo(v.lastSeenAt)}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#f3eee5] cursor-pointer">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="kx-scroll flex-1 space-y-4 overflow-y-auto p-5">
              {loading && !data && <Skeleton className="h-64" />}
              {error && <Empty title="Parcours indisponible">{error}</Empty>}
              {v && (
                <>
                  <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { l: "Visites", v: fmt(v.sessions) },
                      { l: "Pages vues", v: fmt(v.pageViews) },
                      { l: "Demandes", v: fmt(v.leadCount) },
                      { l: "Appareil", v: deviceLabel(v.device) },
                    ].map((k) => (
                      <div key={k.l} className="rounded-xl border border-[#e5dfd5] bg-white px-3 py-2.5">
                        <p className="text-[10px] text-[#161513]/50">{k.l}</p>
                        <p className="mt-0.5 text-sm font-semibold">{k.v}</p>
                      </div>
                    ))}
                  </section>

                  <VisitorLocation v={v} />
                  <VisitorDevice v={v} />

                  <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-sm">
                    <p className="mb-2 text-xs font-semibold">Contact et provenance</p>
                    <dl className="grid grid-cols-[120px_1fr] gap-y-2">
                      <dt className="text-xs text-[#161513]/50">Contact</dt>
                      <dd className="tabular-nums">{[v.phone, v.email].filter(Boolean).join(" · ") || "Anonyme"}</dd>
                      <dt className="text-xs text-[#161513]/50">1re source</dt>
                      <dd className="flex flex-wrap items-center gap-1.5">
                        <SourceBadge source={v.firstSource} />
                        <span className="text-xs text-[#161513]/60">{[v.firstMedium, v.firstCampaign, v.firstContent].filter(Boolean).join(" · ")}</span>
                      </dd>
                      <dt className="text-xs text-[#161513]/50">Dernière source</dt>
                      <dd className="flex flex-wrap items-center gap-1.5">
                        <SourceBadge source={v.lastSource} />
                        <span className="text-xs text-[#161513]/60">{v.lastCampaign || ""}</span>
                      </dd>
                      <dt className="text-xs text-[#161513]/50">Page d&apos;arrivée</dt>
                      <dd className="break-words">{v.landingPage ? prettyPath(v.landingPage) : "—"}</dd>
                    </dl>
                  </section>

                  {data!.leads.length > 0 && (
                    <section className="space-y-2">
                      <p className="text-xs font-semibold">Demandes envoyées</p>
                      {data!.leads.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => onOpenLead(l)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#e5dfd5] bg-white px-4 py-3 text-left hover:border-[#161513]/40 cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block text-[11px] font-semibold text-[#c5a059]">
                              {TYPE_META[l.type]?.label} · {l.reference}
                            </span>
                            <span className="block truncate text-sm">{l.summary}</span>
                          </span>
                          <StatusPill status={l.status} />
                        </button>
                      ))}
                    </section>
                  )}

                  <section>
                    <p className="mb-2 text-xs font-semibold">Chronologie</p>
                    {sessions.length === 0 && <p className="text-xs text-[#161513]/45">Aucun événement.</p>}
                    <div className="space-y-4">
                      {sessions.map((evs, i) => (
                        <div key={i} className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                          <p className="mb-3 text-[11px] font-semibold text-[#161513]/50">
                            {evs[0].sessionId === "server" ? "Demande" : `Visite du ${dateTime(evs[0].createdAt)}`}
                          </p>
                          <ol className="relative ml-1.5 space-y-3 border-l border-[#e5dfd5] pl-4">
                            {evs.map((e) => (
                              <li key={e.id} className="relative">
                                <span
                                  className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white ${
                                    e.type === "lead" ? "bg-[#161513]" : e.type === "page_view" ? "bg-[#d8cbb6]" : "bg-[#c5a059]"
                                  }`}
                                />
                                <div className="flex items-baseline justify-between gap-3">
                                  <span className="text-xs font-semibold">{eventLabel(e.type)}</span>
                                  <span className="text-[10px] tabular-nums text-[#161513]/40">
                                    {new Date(e.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" })}
                                  </span>
                                </div>
                                <p className="break-words text-[11px] text-[#161513]/60">
                                  {prettyPath(e.path)}
                                  {eventDetail(e) && e.type !== "page_view" ? ` — ${eventDetail(e)}` : ""}
                                </p>
                              </li>
                            ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Advanced visitor blocks
// ---------------------------------------------------------------------------

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <>
      <dt className="text-xs text-[#161513]/50">{label}</dt>
      <dd className="break-words">{value}</dd>
    </>
  );
}

function VisitorLocation({ v }: { v: Visitor }) {
  const hasCoords = typeof v.latitude === "number" && typeof v.longitude === "number";
  const d = 0.08;
  const map = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${v.longitude! - d},${v.latitude! - d / 1.6},${v.longitude! + d},${v.latitude! + d / 1.6}&layer=mapnik&marker=${v.latitude},${v.longitude}`
    : null;
  const lt = localTime(v.timezone);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white text-sm">
      {map && (
        <iframe
          title="Localisation approximative"
          src={map}
          className="h-44 w-full border-0 grayscale-[35%]"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
      <div className="p-4">
        <p className="mb-2 flex items-center justify-between text-xs font-semibold">
          Localisation
          <span className="font-normal text-[#161513]/45">précision : ville (adresse IP)</span>
        </p>
        <dl className="grid grid-cols-[120px_1fr] gap-y-2">
          <Row label="Ville" value={[v.city, v.postalCode].filter(Boolean).join(" ") || null} />
          <Row label="Région" value={regionName(v.country, v.region)} />
          <Row label="Pays" value={countryName(v.country)} />
          <Row label="Fuseau" value={v.timezone ? `${v.timezone}${lt ? ` · il est ${lt}` : ""}` : null} />
          <Row label="Coordonnées" value={hasCoords ? `${v.latitude!.toFixed(3)}, ${v.longitude!.toFixed(3)}` : null} />
          <Row label="Adresse IP" value={v.ip ? <span className="font-mono text-xs">{v.ip}</span> : null} />
        </dl>
      </div>
    </section>
  );
}

function VisitorDevice({ v }: { v: Visitor }) {
  return (
    <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-sm">
      <p className="mb-2 text-xs font-semibold">Appareil</p>
      <dl className="grid grid-cols-[120px_1fr] gap-y-2">
        <Row label="Type" value={deviceLabel(v.device)} />
        <Row label="Modèle" value={v.deviceModel} />
        <Row label="Système" value={[v.os, v.osVersion].filter(Boolean).join(" ") || null} />
        <Row label="Navigateur" value={[v.browser, v.browserVersion].filter(Boolean).join(" ") || null} />
        <Row label="Écran" value={v.screen} />
        <Row label="Connexion" value={v.connection ? v.connection.toUpperCase() : null} />
        <Row label="Langue" value={v.language} />
      </dl>
      {v.userAgent && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11px] text-[#161513]/50">User-agent complet</summary>
          <p className="mt-1 break-all rounded-lg bg-[#faf8f5] p-2 font-mono text-[10px] text-[#161513]/70">{v.userAgent}</p>
        </details>
      )}
    </section>
  );
}
