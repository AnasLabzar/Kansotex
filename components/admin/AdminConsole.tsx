"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { OverviewPanel } from "./OverviewPanel";
import { LeadsPanel } from "./LeadsPanel";
import { LeadDrawer } from "./LeadDrawer";
import { VisitorDrawer, VisitorsPanel } from "./VisitorsPanel";
import { LivePanel } from "./LivePanel";
import { GooglePanel } from "./GooglePanel";
import { AccountPanel } from "./AccountPanel";
import { timeAgo, TYPE_META } from "./ui";
import type { AdminFlags, Lead, Live, Section } from "./types";

// =============================================================================
// KANSOTEX COMMAND CENTER — shell, navigation and live notifications
// =============================================================================

const POLL_MS = 10_000;
const SEEN_KEY = "ktx_admin_seen_at";
const SOUND_KEY = "ktx_admin_sound";

type Notif = { id: string; lead: Lead; at: string; read: boolean };

// --- icons -------------------------------------------------------------------
const I = {
  overview: <path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" />,
  leads: <path d="M4 6h16M4 12h10M4 18h7m9-3-3 3-1.5-1.5" />,
  visitors: <path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m18 0v-1a4 4 0 0 0-3-3.87M13 4.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />,
  live: <path d="M5 12a7 7 0 0 1 14 0M8.5 12a3.5 3.5 0 0 1 7 0M12 12v.01M3 18h18" />,
  google: <path d="M3 3v18h18M7 15l4-4 3 3 6-6" />,
  account: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />,
  shop: <path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2" />,
  bell: <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />,
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />,
  site: <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6m4-3h6v6m-11 5L21 3" />,
  sound: <path d="M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />,
  mute: <path d="M11 5 6 9H2v6h4l5 4V5Zm12 4-6 6m0-6 6 6" />,
};

function Icon({ d, className = "h-[18px] w-[18px]" }: { d: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d}
    </svg>
  );
}

// --- sound: short two-note chime, generated (no audio file) -------------------
function playChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new Ctx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    [
      { f: 987.77, t: 0 },
      { f: 1318.51, t: 0.12 },
    ].forEach(({ f, t }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, now + t);
      gain.gain.exponentialRampToValueAtTime(0.25, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.65);
    });
  } catch {
    // audio not available
  }
}

const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Tableau de bord", icon: I.overview },
  { id: "leads", label: "Demandes", icon: I.leads },
  { id: "visitors", label: "Visiteurs", icon: I.visitors },
  { id: "live", label: "En direct", icon: I.live },
  { id: "google", label: "Google", icon: I.google },
  { id: "account", label: "Compte", icon: I.account },
];

export function AdminConsole({ flags, locale }: { flags: AdminFlags; locale: string }) {
  const [section, setSection] = useState<Section>("overview");
  const [live, setLive] = useState<Live | null>(null);
  const [openLead, setOpenLead] = useState<Lead | null>(null);
  const [openVisitor, setOpenVisitor] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Lead | null>(null);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [toasts, setToasts] = useState<Notif[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [browserNotif, setBrowserNotif] = useState<NotificationPermission | "unsupported">("default");
  const [leadsRefresh, setLeadsRefresh] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const seenAt = useRef<string | null>(null);
  const firstPoll = useRef(true);

  // --- routing through the URL hash (back button + shareable) -------------
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as Section;
      if (NAV.some((n) => n.id === h)) setSection(h);
    };
    queueMicrotask(read);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = useCallback((s: Section) => {
    setSection(s);
    if (window.location.hash !== `#${s}`) history.pushState(null, "", `#${s}`);
    window.scrollTo({ top: 0 });
  }, []);

  // --- preferences ----------------------------------------------------------
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setSound(localStorage.getItem(SOUND_KEY) !== "off");
        seenAt.current = localStorage.getItem(SEEN_KEY);
      } catch {
        // ignore
      }
      setBrowserNotif(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
    });
  }, []);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      // ignore
    }
    if (next) playChime(audio); // also unlocks audio on iOS
  };

  const askBrowserNotif = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setBrowserNotif(p);
    playChime(audio);
  };

  // --- live polling -----------------------------------------------------------
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const poll = useCallback(async () => {
    try {
      const since = seenAt.current || new Date(Date.now() - 24 * 3600_000).toISOString();
      const res = await fetch(`/api/admin/live?since=${encodeURIComponent(since)}`, { cache: "no-store" });
      if (res.status === 401) return window.location.reload();
      const json = await res.json();
      if (!json.success) return;
      setLive(json as Live);

      const fresh: Lead[] = (json.newLeads || []).filter((l: Lead) => !seenAt.current || l.createdAt > seenAt.current);
      if (fresh.length) {
        const items = fresh.map((l) => ({ id: l.id, lead: l, at: l.createdAt, read: false }));
        setNotifs((prev) => {
          const known = new Set(prev.map((p) => p.id));
          return [...items.filter((i) => !known.has(i.id)), ...prev].slice(0, 30);
        });
        if (!firstPoll.current) {
          setToasts((t) => [...items, ...t].slice(0, 3));
          if (soundRef.current) playChime(audio);
          if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
            for (const l of fresh.slice(0, 3)) {
              new Notification(`Nouvelle demande — ${l.name}`, { body: l.summary, icon: "/icon.png", tag: l.id });
            }
          }
          setLeadsRefresh((n) => n + 1);
        }
        const newest = fresh.reduce((m, l) => (l.createdAt > m ? l.createdAt : m), seenAt.current || "");
        seenAt.current = newest;
        try {
          localStorage.setItem(SEEN_KEY, newest);
        } catch {
          // ignore
        }
      }
      firstPoll.current = false;
    } catch {
      // network hiccup: next poll will retry
    }
  }, []);

  useEffect(() => {
    queueMicrotask(poll);
    let t = setInterval(poll, POLL_MS);
    const onVis = () => {
      clearInterval(t);
      t = setInterval(poll, document.visibilityState === "visible" ? POLL_MS : POLL_MS * 3);
      if (document.visibilityState === "visible") poll();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [poll]);

  // Toasts disappear after 8 s
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((x) => x.slice(0, -1)), 8000);
    return () => clearTimeout(t);
  }, [toasts]);

  // Tab title badge
  const unread = notifs.filter((n) => !n.read).length;
  useEffect(() => {
    document.title = `${unread ? `(${unread}) ` : ""}Kansotex — Administration`;
  }, [unread]);

  const openFromNotif = (n: Notif) => {
    setNotifs((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    setToasts((t) => t.filter((x) => x.id !== n.id));
    setBellOpen(false);
    setOpenLead(n.lead);
  };

  const logout = async () => {
    await fetch("/api/admin/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    window.location.reload();
  };

  const onlineCount = live?.online.length ?? 0;
  const newLeadCount = live?.newLeadCount ?? 0;
  const badge = (id: Section) => (id === "leads" ? newLeadCount : id === "live" ? onlineCount : 0);

  return (
    <div className="min-h-screen bg-[#f8f6f0] font-sans text-[#161513] antialiased">
      {/* ---------------- Sidebar (desktop) ---------------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-[#161513] text-[#faf8f5] lg:flex">
        <div className="px-6 pt-6 pb-5">
          <Image src="/KANSOTEX-marque-1-white.png" alt="Kansotex" width={500} height={120} className="h-auto w-[132px]" priority />
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Command Center</p>
        </div>
        <nav className="flex-1 space-y-0.5 px-3" aria-label="Administration">
          {NAV.map((n) => {
            const active = section === n.id;
            const b = badge(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={active ? "page" : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition cursor-pointer ${
                  active ? "bg-[#faf8f5]/10 text-[#faf8f5]" : "text-[#faf8f5]/60 hover:bg-[#faf8f5]/5 hover:text-[#faf8f5]"
                }`}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#c5a059]" />}
                <Icon d={n.icon} />
                <span className="flex-1 text-left">{n.label}</span>
                {b > 0 && (
                  <span
                    className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold tabular-nums ${
                      n.id === "live" ? "bg-[#5fbf7a]/20 text-[#8fe0a6]" : "bg-[#c5a059] text-[#161513]"
                    }`}
                  >
                    {b}
                  </span>
                )}
              </button>
            );
          })}
          <div className="my-3 border-t border-[#faf8f5]/10" />
          <a
            href={`/${locale}/admin/boutique`}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-[#faf8f5]/60 transition hover:bg-[#faf8f5]/5 hover:text-[#faf8f5]"
          >
            <Icon d={I.shop} />
            <span className="flex-1">Boutique & catalogue</span>
            <span className="text-[10px] text-[#faf8f5]/35">↗</span>
          </a>
          <a
            href={`/${locale}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-[#faf8f5]/60 transition hover:bg-[#faf8f5]/5 hover:text-[#faf8f5]"
          >
            <Icon d={I.site} />
            <span className="flex-1">Voir le site</span>
          </a>
        </nav>
        <div className="border-t border-[#faf8f5]/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c5a059] text-sm font-bold text-[#161513]">
              {flags.adminName.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold">{flags.adminName}</span>
              <span className="block truncate text-[10px] text-[#faf8f5]/45">{flags.adminEmail}</span>
            </span>
            <button type="button" onClick={logout} aria-label="Se déconnecter" className="rounded-lg p-2 text-[#faf8f5]/50 hover:bg-[#faf8f5]/10 hover:text-[#faf8f5] cursor-pointer">
              <Icon d={I.logout} className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ---------------- Top bar ---------------- */}
      <header className="sticky top-0 z-30 border-b border-[#e5dfd5] bg-[#f8f6f0]/90 backdrop-blur-md lg:ml-[248px]">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Image src="/KANSOTEX-marque-Black.png" alt="Kansotex" width={500} height={120} className="h-auto w-[104px] lg:hidden" />
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => go("live")}
            className="hidden items-center gap-2 rounded-full border border-[#e5dfd5] bg-white px-3 py-1.5 text-xs font-medium sm:flex cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5fbf7a] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5fbf7a]" />
            </span>
            <span className="tabular-nums">{onlineCount}</span> en ligne
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={sound ? "Couper le son des notifications" : "Activer le son des notifications"}
            title={sound ? "Son activé" : "Son coupé"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513] cursor-pointer"
          >
            <Icon d={sound ? I.sound : I.mute} className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((v) => !v)}
              aria-label={`Notifications (${unread} non lues)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513] cursor-pointer"
            >
              <Icon d={I.bell} className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#c5a059] px-1 text-center text-[10px] font-bold leading-[18px] text-[#161513] tabular-nums">
                  {unread}
                </span>
              )}
            </button>
            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 top-11 z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[#efe9df] px-4 py-3">
                    <span className="text-sm font-semibold">Notifications</span>
                    {unread > 0 && (
                      <button type="button" onClick={() => setNotifs((l) => l.map((n) => ({ ...n, read: true })))} className="text-[11px] text-[#161513]/55 underline cursor-pointer">
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>
                  {browserNotif === "default" && (
                    <button type="button" onClick={askBrowserNotif} className="w-full border-b border-[#efe9df] bg-[#faf8f5] px-4 py-2.5 text-left text-[11px] font-medium text-[#7a5a1c] cursor-pointer">
                      Activer les notifications du navigateur (même onglet fermé)
                    </button>
                  )}
                  <ul className="max-h-[360px] overflow-y-auto divide-y divide-[#efe9df]">
                    {notifs.length === 0 && <li className="px-4 py-8 text-center text-xs text-[#161513]/45">Aucune notification pour l&apos;instant.</li>}
                    {notifs.map((n) => (
                      <li key={n.id}>
                        <button type="button" onClick={() => openFromNotif(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-[#c5a059]"}`} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold">
                              {TYPE_META[n.lead.type]?.label} · {n.lead.name}
                            </span>
                            <span className="block truncate text-[11px] text-[#161513]/55">{n.lead.summary}</span>
                          </span>
                          <span className="text-[10px] text-[#161513]/40">{timeAgo(n.at)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* ---------------- Content ---------------- */}
      <main className="px-4 pb-28 pt-5 sm:px-6 lg:ml-[248px] lg:px-8 lg:pb-12 lg:pt-7">
        <div className="mx-auto max-w-[1280px]">
          {!flags.trackingReady && (
            <div className="mb-5 rounded-2xl border border-[#c5a059]/50 bg-[#f6eedc] px-5 py-4 text-sm text-[#5d4515]">
              <b>Dernière étape :</b> créez les tables de suivi en lançant <code className="rounded bg-white/70 px-1.5">npx prisma db update</code> sur
              votre ordinateur (avec la base de production dans <code className="rounded bg-white/70 px-1.5">.env</code>).
            </div>
          )}
          {section === "overview" && <OverviewPanel onOpenLead={setOpenLead} onGo={go} />}
          {section === "leads" && <LeadsPanel onOpenLead={setOpenLead} refreshKey={leadsRefresh} lastUpdated={lastUpdated} />}
          {section === "visitors" && <VisitorsPanel onOpenVisitor={setOpenVisitor} />}
          {section === "live" && <LivePanel live={live} onOpenVisitor={setOpenVisitor} onOpenLead={setOpenLead} />}
          {section === "google" && <GooglePanel />}
          {section === "account" && <AccountPanel flags={flags} />}
        </div>
      </main>

      {/* ---------------- Bottom nav (mobile / tablet) ---------------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5dfd5] bg-white/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Administration"
      >
        <div className="grid grid-cols-6">
          {NAV.map((n) => {
            const active = section === n.id;
            const b = badge(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium cursor-pointer ${active ? "text-[#161513]" : "text-[#161513]/45"}`}
              >
                {active && <span className="absolute top-0 h-[2px] w-8 rounded-b bg-[#c5a059]" />}
                <span className="relative">
                  <Icon d={n.icon} className="h-5 w-5" />
                  {b > 0 && (
                    <span
                      className={`absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full px-1 text-center text-[9px] font-bold leading-4 tabular-nums ${
                        n.id === "live" ? "bg-[#5fbf7a] text-white" : "bg-[#c5a059] text-[#161513]"
                      }`}
                    >
                      {b}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-0.5">{n.id === "overview" ? "Accueil" : n.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ---------------- Toasts ---------------- */}
      <div className="pointer-events-none fixed right-4 top-16 z-[80] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.button
              key={t.id}
              type="button"
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              onClick={() => openFromNotif(t)}
              className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-[#161513] bg-[#161513] px-4 py-3 text-left text-[#faf8f5] shadow-2xl cursor-pointer"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c5a059] text-[#161513]">
                <Icon d={I.bell} className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Nouvelle demande</span>
                <span className="block truncate text-sm font-semibold">{t.lead.name}</span>
                <span className="block truncate text-[11px] text-[#faf8f5]/65">{t.lead.summary}</span>
              </span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <LeadDrawer
        lead={openLead}
        onClose={() => setOpenLead(null)}
        onUpdated={(l) => {
          setOpenLead(l);
          setLastUpdated(l);
        }}
        onOpenVisitor={(id) => {
          setOpenLead(null);
          setOpenVisitor(id);
        }}
      />
      <VisitorDrawer
        visitorId={openVisitor}
        onClose={() => setOpenVisitor(null)}
        onOpenLead={(l) => {
          setOpenVisitor(null);
          setOpenLead(l);
        }}
      />
    </div>
  );
}
