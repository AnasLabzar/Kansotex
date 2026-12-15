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
import { OrderDrawer, OrdersPanel } from "./OrdersPanel";
import { timeAgo, TYPE_META } from "./ui";
import { UsersPanel } from "./UsersPanel";
import { CatalogPanel, CollectionsPanel } from "./CatalogPanel";
import { StockPanel } from "./StockPanel";
import { ProfileFocus } from "./ProfileFocus";
import { PackagingStudio } from "./packaging/PackagingStudio";
import { WorkshopPanel } from "./WorkshopPanel";
import { CustomersPanel, PromosPanel } from "./SalesPanels";
import { FinancePanel, type FinanceTab } from "./FinancePanel";
import { AgencyPanel, ContentPanel, SeoPanel, SettingsPanel } from "./SitePanels";
import { CommerceStrip } from "./CommerceStrip";
import { CommandPalette } from "./CommandPalette";
import { CurrencySwitch, MoneyProvider, ToastProvider, useMoney, useSwipeToClose } from "./kit";
import { TouchLayer } from "./TouchLayer";
import type { AdminFlags, Lead, Live, Order, Section } from "./types";
import { CopilotDrawer, PROFILE_META, RoleTools, SectionPulse, StatsPanel, TasksDrawer, useTasks } from "./Workspace";
import type { Profile } from "@/lib/adminInsights";

// =============================================================================
// KANSOTEX COMMAND CENTER — shell, navigation and live notifications
// =============================================================================

const POLL_MS = 10_000;
const SEEN_KEY = "ktx_admin_seen_at";
const SOUND_KEY = "ktx_admin_sound";

type Notif =
  | { kind: "lead"; id: string; lead: Lead; at: string; read: boolean }
  | { kind: "order"; id: string; order: Order; at: string; read: boolean };

function notifTitle(n: Notif) {
  return n.kind === "lead" ? `${TYPE_META[n.lead.type]?.label} · ${n.lead.name}` : `Commande · ${n.order.firstName} ${n.order.lastName}`;
}
function notifBody(n: Notif, money: (amount: number, from?: string) => string) {
  return n.kind === "lead" ? n.lead.summary : `${n.order.reference} · ${money(n.order.total, n.order.currency)}`;
}

// --- icons -------------------------------------------------------------------
const I = {
  overview: <path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" />,
  leads: <path d="M4 6h16M4 12h10M4 18h7m9-3-3 3-1.5-1.5" />,
  orders: <path d="M6 7h12l-1 13H7L6 7Zm3 0V5a3 3 0 0 1 6 0v2m-6 5h6" />,
  visitors: <path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m18 0v-1a4 4 0 0 0-3-3.87M13 4.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />,
  live: <path d="M5 12a7 7 0 0 1 14 0M8.5 12a3.5 3.5 0 0 1 7 0M12 12v.01M3 18h18" />,
  google: <path d="M3 3v18h18M7 15l4-4 3 3 6-6" />,
  users: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0M18.5 3.5l1.2 1.2 2.3-2.4" />,
  account: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />,
  customers: <path d="M3 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-4h4m-2-2v4" />,
  promos: <path d="M3 12V4h8l10 10-8 8L3 12Zm5-4h.01" />,
  catalog: <path d="M21 8 12 3 3 8m18 0-9 5m9-5v8l-9 5m0-8L3 8m9 5v8M3 8v8l9 5" />,
  packaging: <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Zm0 0 9 4.5m0 0 9-4.5M12 12v9M7.5 5.2l9 4.6" />,
  stock: <path d="M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3Zm0 0v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />,
  workshop: <path d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm14-17L8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" />,
  collections: <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" />,
  revenue: <path d="M3 17l6-6 4 4 8-8m0 0h-5m5 0v5" />,
  invoices: <path d="M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6m-6 4h6" />,
  payments: <path d="M3 7h18v12H3V7Zm0 4h18M7 15h3" />,
  expenses: <path d="M4 7h16v12H4V7Zm0 0 2-3h12l2 3m-5 6h2" />,
  content: <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />,
  seo: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm10 3-5-5M8 11h6m-3-3v6" />,
  agency: <path d="M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />,
  settings: <path d="M4 6h10m4 0h2M4 12h4m4 0h8M4 18h12m4 0h0M14 4v4M8 10v4m8 2v4" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm10 3-4.35-4.35" />,
  shop: <path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2" />,
  bell: <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />,
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />,
  site: <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6m4-3h6v6m-11 5L21 3" />,
  sound: <path d="M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />,
  mute: <path d="M11 5 6 9H2v6h4l5 4V5Zm12 4-6 6m0-6 6 6" />,
  stats: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
  tasks: <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />,
  spark: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  pilot: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5 3-7-7 3 4 4Z" />,
  devis: <path d="M7 3h7l5 5v13H7V3Zm7 0v5h5M10 12h6m-6 4h4" />,
  ecom: <path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2" />,
  atelier: <path d="M21 8 12 3 3 8m18 0-9 5m9-5v8l-9 5m0-8L3 8m9 5v8M3 8v8l9 5" />,
  money: <path d="M3 7h18v12H3V7Zm9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
  globe: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.8 3.8 5.8 3.8 9s-1.3 6.2-3.8 9c-2.5-2.8-3.8-5.8-3.8-9S9.5 5.8 12 3Z" />,
  admin: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" />,
};

function Icon({ d, className = "h-[18px] w-[18px]" }: { d: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d}
    </svg>
  );
}

// --- sound: short chime, generated (no audio file) ----------------------------
function playChime(ctxRef: React.MutableRefObject<AudioContext | null>, kind: "lead" | "order" = "lead") {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new Ctx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    // Lead: two notes. Order: brighter three-note "cha-ching".
    const notes =
      kind === "order"
        ? [
            { f: 1046.5, t: 0 },
            { f: 1318.51, t: 0.09 },
            { f: 1567.98, t: 0.18 },
          ]
        : [
            { f: 987.77, t: 0 },
            { f: 1318.51, t: 0.12 },
          ];
    notes.forEach(({ f, t }) => {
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

type NavItem = { id: Section; label: string; icon: React.ReactNode; keywords?: string };
const NAV_GROUPS: { label: string; icon: React.ReactNode; items: NavItem[] }[] = [
  {
    label: "Pilotage",
    icon: I.pilot,
    items: [
      { id: "overview", label: "Tableau de bord", icon: I.overview, keywords: "accueil kpi" },
      { id: "stats", label: "Statistiques", icon: I.stats, keywords: "analytics progression sante objectifs" },
      { id: "live", label: "En direct", icon: I.live, keywords: "temps reel en ligne" },
      { id: "visitors", label: "Visiteurs", icon: I.visitors, keywords: "audience parcours" },
      { id: "google", label: "Google", icon: I.google, keywords: "analytics search console ga4" },
    ],
  },
  {
    label: "Phase devis",
    icon: I.devis,
    items: [
      { id: "leads", label: "Demandes de devis", icon: I.leads, keywords: "devis contact lit prospects demande-lit sans prix" },
      { id: "workshop", label: "Chantiers & confection", icon: I.workshop, keywords: "atelier b2b production devis" },
    ],
  },
  {
    label: "E-commerce",
    icon: I.ecom,
    items: [
      { id: "orders", label: "Commandes", icon: I.orders, keywords: "boutique panier site checkout paiement" },
      { id: "customers", label: "Clients & B2B", icon: I.customers, keywords: "crm hotels architectes" },
      { id: "promos", label: "Promotions", icon: I.promos, keywords: "codes reduction remise" },
    ],
  },
  {
    label: "Atelier & stock",
    icon: I.atelier,
    items: [
      { id: "catalog", label: "Produits & tissus", icon: I.catalog, keywords: "catalogue sku prix" },
      { id: "stock", label: "Stocks & rouleaux", icon: I.stock, keywords: "inventaire bains lots mouvements metrage" },
      { id: "packaging", label: "Packaging studio", icon: I.packaging, keywords: "carton emballage boite coffret sticker etiquette expedition ticket tva code barre qr 3d plan decoupe devis" },
      { id: "collections", label: "Collections", icon: I.collections, keywords: "categories univers" },
    ],
  },
  {
    label: "Finances",
    icon: I.money,
    items: [
      { id: "finance-revenue", label: "Revenus", icon: I.revenue, keywords: "chiffre affaires ca marge" },
      { id: "finance-invoices", label: "Factures", icon: I.invoices, keywords: "facturation tva dgi" },
      { id: "finance-payments", label: "Paiements", icon: I.payments, keywords: "encaissements impayes" },
      { id: "finance-expenses", label: "Charges", icon: I.expenses, keywords: "depenses achats fournisseurs" },
    ],
  },
  {
    label: "Site",
    icon: I.globe,
    items: [
      { id: "content", label: "Contenu & blog", icon: I.content, keywords: "articles journal" },
      { id: "seo", label: "SEO", icon: I.seo, keywords: "mots cles referencement" },
      { id: "agency", label: "Agence IA", icon: I.agency, keywords: "agents ia marketing" },
    ],
  },
  {
    label: "Administration",
    icon: I.admin,
    items: [
      { id: "users", label: "Utilisateurs", icon: I.users, keywords: "roles acces remises" },
      { id: "settings", label: "Paramètres", icon: I.settings, keywords: "ice tva facture seuils configuration" },
      { id: "account", label: "Compte", icon: I.account, keywords: "mot de passe securite smtp" },
    ],
  },
];
const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
const groupOf = (id: Section) => NAV_GROUPS.find((g) => g.items.some((i) => i.id === id))?.label || "";

export function AdminConsole({ flags, locale }: { flags: AdminFlags; locale: string }) {
  return (
    <MoneyProvider>
      <ToastProvider>
        <TouchLayer />
        <Console flags={flags} locale={locale} />
      </ToastProvider>
    </MoneyProvider>
  );
}

function Console({ flags, locale }: { flags: AdminFlags; locale: string }) {
  const { fmt: money } = useMoney();
  // Latest formatter for the polling callback (stable identity, current currency)
  const moneyRef = useRef(money);
  useEffect(() => {
    moneyRef.current = money;
  }, [money]);
  const [section, setSection] = useState<Section>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useSwipeToClose(() => setMenuOpen(false), "left");
  const [live, setLive] = useState<Live | null>(null);
  const [openLead, setOpenLead] = useState<Lead | null>(null);
  const [openOrder, setOpenOrder] = useState<Order | null>(null);
  const [lastUpdatedOrder, setLastUpdatedOrder] = useState<Order | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [openVisitor, setOpenVisitor] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Lead | null>(null);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [toasts, setToasts] = useState<Notif[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [browserNotif, setBrowserNotif] = useState<NotificationPermission | "unsupported">("default");
  const [leadsRefresh, setLeadsRefresh] = useState(0);
  // Workspace: work profile, collapsible menu groups, tasks & copilot
  const [profile, setProfileState] = useState<Profile>("direction");
  const [fullMenu, setFullMenu] = useState(false);
  const [closedGroups, setClosedGroups] = useState<string[]>([]);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const { data: tasksData, setData: setTasksData } = useTasks();
  const tasks = tasksData?.tasks || [];
  const setTasks = useCallback((t: typeof tasks) => setTasksData({ tasks: t }), [setTasksData]);
  const openTaskCount = tasks.filter((t) => !t.done && (t.profile === "all" || t.profile === profile || profile === "direction")).length;

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setClosedGroups(JSON.parse(localStorage.getItem("ktx_admin_closed_groups") || "[]"));
      } catch {
        // ignore
      }
    });
    fetch("/api/admin/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => j.success && j.profile && setProfileState(j.profile))
      .catch(() => undefined);
  }, []);

  const toggleGroup = (label: string) =>
    setClosedGroups((list) => {
      const next = list.includes(label) ? list.filter((x) => x !== label) : [...list, label];
      localStorage.setItem("ktx_admin_closed_groups", JSON.stringify(next));
      return next;
    });

  const changeProfile = (p: Profile) => {
    setProfileState(p);
    void fetch("/api/admin/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile: p }) });
  };

  const allowed = PROFILE_META[profile].sections;
  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: fullMenu || allowed === "all" ? g.items : g.items.filter((n) => allowed.includes(n.id)),
  })).filter((g) => g.items.length > 0);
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
    setMenuOpen(false);
    if (window.location.hash !== `#${s}`) history.pushState(null, "", `#${s}`);
    window.scrollTo({ top: 0 });
  }, []);

  // --- ⌘K / Ctrl+K ------------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openResult = async (r: { kind: string; id: string; title: string; subtitle: string; section: string }) => {
    go(r.section as Section);
    try {
      if (r.kind === "lead") {
        const ref = r.subtitle.split(" · ")[0];
        const j = await fetch(`/api/admin/leads?q=${encodeURIComponent(ref)}`).then((x) => x.json());
        const l = (j.leads || []).find((x: Lead) => x.id === r.id);
        if (l) setOpenLead(l);
      } else if (r.kind === "order") {
        const ref = r.subtitle.split(" · ")[0];
        const j = await fetch(`/api/admin/orders?q=${encodeURIComponent(ref)}`).then((x) => x.json());
        const o = (j.orders || []).find((x: Order) => x.id === r.id);
        if (o) setOpenOrder(o);
      }
    } catch {
      // the section is open anyway
    }
  };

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

      const isNew = (at: string) => !seenAt.current || at > seenAt.current;
      const freshLeads: Lead[] = (json.newLeads || []).filter((l: Lead) => isNew(l.createdAt));
      const freshOrders: Order[] = (json.newOrders || []).filter((o: Order) => isNew(o.createdAt));
      const fresh: Notif[] = [
        ...freshOrders.map((o) => ({ kind: "order" as const, id: `o-${o.id}`, order: o, at: o.createdAt, read: false })),
        ...freshLeads.map((l) => ({ kind: "lead" as const, id: `l-${l.id}`, lead: l, at: l.createdAt, read: false })),
      ].sort((a, b) => (a.at < b.at ? 1 : -1));
      if (fresh.length) {
        const items = fresh;
        setNotifs((prev) => {
          const known = new Set(prev.map((p) => p.id));
          return [...items.filter((i) => !known.has(i.id)), ...prev].slice(0, 30);
        });
        if (!firstPoll.current) {
          setToasts((t) => [...items, ...t].slice(0, 3));
          if (soundRef.current) playChime(audio, freshOrders.length ? "order" : "lead");
          if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
            for (const n of fresh.slice(0, 3)) {
              new Notification(n.kind === "order" ? "Nouvelle commande" : "Nouvelle demande", { body: `${notifTitle(n)} — ${notifBody(n, moneyRef.current)}`, icon: "/icon.png", tag: n.id });
            }
          }
          setLeadsRefresh((n) => n + 1);
        }
        const newest = fresh.reduce((m, n) => (n.at > m ? n.at : m), seenAt.current || "");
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
    const label = NAV.find((n) => n.id === section)?.label || "Administration";
    document.title = `${unread ? `(${unread}) ` : ""}${label} — Kansotex`;
  }, [unread, section]);

  // Lock page scroll behind the mobile menu
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const openFromNotif = (n: Notif) => {
    setNotifs((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    setToasts((t) => t.filter((x) => x.id !== n.id));
    setBellOpen(false);
    if (n.kind === "lead") setOpenLead(n.lead);
    else setOpenOrder(n.order);
  };

  const logout = async () => {
    await fetch("/api/admin/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    window.location.reload();
  };

  const onlineCount = live?.online.length ?? 0;
  const newLeadCount = live?.newLeadCount ?? 0;
  const newOrderCount = live?.newOrderCount ?? 0;
  const badge = (id: Section) => (id === "leads" ? newLeadCount : id === "orders" ? newOrderCount : id === "live" ? onlineCount : 0);
  const current = NAV.find((n) => n.id === section);
  const financeTab = section.startsWith("finance-") ? (section.slice(8) as FinanceTab) : "revenue";

  const sidebar = (
    <>
      <div className="px-6 pb-5 pt-7">
        <button type="button" onClick={() => go("overview")} className="block cursor-pointer" aria-label="Tableau de bord">
          <Image src="/KANSOTEX-marque-1-white.png" alt="Kansotex" width={500} height={120} className="h-auto w-[176px]" priority />
        </button>
        <div className="mt-3.5 flex items-center gap-2">
          <span className="h-px w-6 bg-[#c5a059]/70" />
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.34em] text-[#c5a059]">Command Center</p>
        </div>
        <label className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/[0.07]">
          <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">Rôle</span>
          <select
            value={profile}
            onChange={(e) => changeProfile(e.target.value as Profile)}
            className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-right text-[12px] font-semibold text-[#faf8f5] outline-none"
            aria-label="Mon rôle dans l'équipe"
          >
            {Object.entries(PROFILE_META).map(([k, v]) => (
              <option key={k} value={k} className="bg-[#161513]">
                {v.label}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-[#c5a059]">▾</span>
        </label>
      </div>
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            setPaletteOpen(true);
          }}
          className="flex w-full items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5 text-[12px] text-white/45 ring-1 ring-white/[0.07] transition hover:bg-white/[0.07] hover:text-white/70 cursor-pointer"
        >
          <Icon d={I.search} className="h-4 w-4" />
          <span className="flex-1 text-left">Rechercher</span>
          <kbd className="rounded border border-white/10 px-1.5 text-[10px] text-white/40">Ctrl K</kbd>
        </button>
      </div>
      <nav
        className="flex-1 space-y-2 overflow-y-auto px-3 pb-8 pt-1 kx-scroll-dark"
        aria-label="Administration"
        style={{ maskImage: "linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 36px), transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 36px), transparent 100%)" }}
      >
        {visibleGroups.map((g) => {
          const hasActive = g.items.some((n) => n.id === section);
          const open = hasActive || !closedGroups.includes(g.label);
          const groupBadge = g.items.reduce((t, n) => t + (n.id === "live" ? 0 : badge(n.id)), 0);
          return (
            <div key={g.label}>
              <button
                type="button"
                onClick={() => toggleGroup(g.label)}
                aria-expanded={open}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition pointer-coarse:py-2.5 cursor-pointer ${hasActive ? "text-[#faf8f5]" : "text-white/45 hover:text-white/80"}`}
              >
                <span className={hasActive ? "text-[#c5a059]" : "text-current"}>
                  <Icon d={g.icon} className="h-[15px] w-[15px]" />
                </span>
                <span className="flex-1 text-[10px] font-semibold uppercase tracking-[0.24em]">{g.label}</span>
                {!open && groupBadge > 0 && <span className="rounded-full bg-[#c5a059] px-1.5 text-[9px] font-bold leading-4 text-[#161513]">{groupBadge}</span>}
                <span className={`transition-transform duration-200 ${open ? "rotate-90" : ""}`}>
                  <Icon d={I.chevron} className="h-3 w-3" />
                </span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className="relative ml-[18px] mt-0.5 space-y-px border-l border-white/[0.08] pl-2">
                    {g.items.map((n) => {
                      const active = section === n.id;
                      const b = badge(n.id);
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => go(n.id)}
                          aria-current={active ? "page" : undefined}
                          tabIndex={open ? 0 : -1}
                          className={`group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-[7px] text-[13px] transition pointer-coarse:py-2.5 pointer-coarse:text-[14px] cursor-pointer ${
                            active ? "bg-gradient-to-r from-[#c5a059]/[0.16] to-transparent text-[#faf8f5]" : "text-[#faf8f5]/55 hover:bg-white/[0.04] hover:text-[#faf8f5]"
                          }`}
                        >
                          {active && <span className="absolute -left-[9px] top-1.5 bottom-1.5 w-[2px] rounded-r bg-[#c5a059]" />}
                          <span className={active ? "text-[#c5a059]" : "text-current opacity-80"}>
                            <Icon d={n.icon} className="h-[16px] w-[16px]" />
                          </span>
                          <span className="flex-1 truncate text-left">{n.label}</span>
                          {b > 0 && (
                            <span
                              className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold tabular-nums ${
                                n.id === "live" ? "bg-[#5fbf7a]/15 text-[#8fe0a6]" : "bg-[#c5a059] text-[#161513]"
                              }`}
                            >
                              {b}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {allowed !== "all" && (
          <button type="button" onClick={() => setFullMenu((v) => !v)} className="w-full px-3 text-left text-[11px] text-white/35 hover:text-white/70 cursor-pointer">
            {fullMenu ? `← Menu ${PROFILE_META[profile].label} uniquement` : "Afficher tout le menu →"}
          </button>
        )}
        <div className="border-t border-white/[0.07] pt-3">
          <a
            href={`/${locale}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-[#faf8f5]/55 transition hover:bg-white/[0.04] hover:text-[#faf8f5]"
          >
            <Icon d={I.site} className="h-[17px] w-[17px]" />
            <span className="flex-1">Voir le site</span>
            <span className="text-[10px] text-white/30">↗</span>
          </a>
        </div>
      </nav>
      <div className="border-t border-white/[0.07] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#d9b877] to-[#a8813f] text-sm font-bold text-[#161513]">
            {flags.adminName.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold">{flags.adminName}</span>
            <span className="block truncate text-[10px] text-[#faf8f5]/40">{flags.adminEmail}</span>
          </span>
          <button type="button" onClick={logout} aria-label="Se déconnecter" title="Se déconnecter" className="rounded-lg p-2 text-[#faf8f5]/45 hover:bg-white/10 hover:text-[#faf8f5] cursor-pointer">
            <Icon d={I.logout} className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="kx-admin min-h-screen bg-[#f8f6f0] font-sans text-[#161513] antialiased selection:bg-[#c5a059]/30">
      {/* ---------------- Sidebar (desktop) ---------------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col bg-[#161513] text-[#faf8f5] lg:flex">{sidebar}</aside>

      {/* ---------------- Sidebar (mobile drawer) ---------------- */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div className="fixed inset-0 z-[60] bg-[#161513]/50 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-[61] flex w-[300px] max-w-[86vw] flex-col bg-[#161513] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-[#faf8f5] shadow-2xl lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              {...menuSwipe}
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ---------------- Top bar ---------------- */}
      <header className="sticky top-0 z-30 border-b border-[#e5dfd5]/80 bg-[#f8f6f0]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:ml-[256px]">
        <div className="flex h-16 items-center gap-2.5 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white lg:hidden cursor-pointer"
          >
            <Icon d={I.menu} className="h-4 w-4" />
          </button>
          <div className="hidden min-w-0 items-center gap-2 whitespace-nowrap text-[12px] lg:flex">
            <span className="text-[#161513]/40">{groupOf(section)}</span>
            <span className="text-[#161513]/25">/</span>
            <span className="truncate font-semibold">{current?.label}</span>
          </div>
          <Image src="/KANSOTEX-marque-Black.png" alt="Kansotex" width={500} height={120} className="h-auto w-[96px] lg:hidden" />
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-[250px] items-center gap-2 rounded-full border border-[#e5dfd5] bg-white px-3.5 text-[12px] text-[#161513]/40 transition hover:border-[#161513]/25 xl:flex cursor-pointer"
          >
            <Icon d={I.search} className="h-4 w-4" />
            <span className="flex-1 text-left">Rechercher partout…</span>
            <kbd className="rounded border border-[#e5dfd5] px-1.5 text-[10px]">Ctrl K</kbd>
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Rechercher"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white xl:hidden cursor-pointer"
          >
            <Icon d={I.search} className="h-4 w-4" />
          </button>
          <div className="hidden sm:block">
            <CurrencySwitch />
          </div>
          <button
            type="button"
            onClick={() => go("live")}
            className="hidden items-center gap-2 rounded-full border border-[#e5dfd5] bg-white px-3 py-1.5 text-xs font-medium xl:flex cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5fbf7a] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5fbf7a]" />
            </span>
            <span className="tabular-nums">{onlineCount}</span> en ligne
          </button>
          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            aria-label="Copilote IA"
            title="Copilote IA : diagnostic et plan d'action"
            className="flex h-9 items-center gap-1.5 rounded-full bg-[#161513] px-3 text-[12px] font-semibold text-[#faf8f5] transition hover:bg-[#2a2824] cursor-pointer"
          >
            <span className="text-[#c5a059]">
              <Icon d={I.spark} className="h-4 w-4" />
            </span>
            <span className="hidden md:inline">Copilote</span>
          </button>
          <button
            type="button"
            onClick={() => setTasksOpen(true)}
            aria-label={`Tâches (${openTaskCount} ouvertes)`}
            title="Tâches de l'équipe"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513] cursor-pointer"
          >
            <Icon d={I.tasks} className="h-4 w-4" />
            {openTaskCount > 0 && (
              <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#161513] px-1 text-center text-[10px] font-bold leading-[18px] text-[#c5a059] tabular-nums">{openTaskCount}</span>
            )}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={sound ? "Couper le son des notifications" : "Activer le son des notifications"}
            title={sound ? "Son activé" : "Son coupé"}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#161513]/70 hover:text-[#161513] sm:flex cursor-pointer"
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
                  <ul className="kx-scroll max-h-[360px] overflow-y-auto divide-y divide-[#efe9df]">
                    {notifs.length === 0 && <li className="px-4 py-8 text-center text-xs text-[#161513]/45">Aucune notification pour l&apos;instant.</li>}
                    {notifs.map((n) => (
                      <li key={n.id}>
                        <button type="button" onClick={() => openFromNotif(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-[#faf8f5] cursor-pointer">
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-[#c5a059]"}`} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold">{notifTitle(n)}</span>
                            <span className="block truncate text-[11px] text-[#161513]/55">{notifBody(n, money)}</span>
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
      <main className="px-4 pb-28 pt-6 sm:px-6 lg:ml-[256px] lg:px-10 lg:pb-14 lg:pt-8">
        <div className="mx-auto max-w-[1320px]">
          {!flags.trackingReady && (
            <div className="mb-5 rounded-2xl border border-[#c5a059]/50 bg-[#f6eedc] px-5 py-4 text-sm text-[#5d4515]">
              <b>Dernière étape :</b> créez les tables de suivi en lançant <code className="rounded bg-white/70 px-1.5">npx prisma db update</code> sur
              votre ordinateur (avec la base de production dans <code className="rounded bg-white/70 px-1.5">.env</code>).
            </div>
          )}
          <motion.div key={section.startsWith("finance-") ? "finance" : section} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            {section !== "overview" && section !== "stats" && <SectionPulse section={section} onGo={go} />}
            {section === "overview" && (
              <OverviewPanel
                onOpenLead={setOpenLead}
                onOpenOrder={setOpenOrder}
                onGo={go}
                tools={
                  <>
                    <RoleTools profile={profile} onGo={go} onTasks={() => setTasksOpen(true)} onCopilot={() => setCopilotOpen(true)} />
                    <ProfileFocus key={profile} profile={profile} onGo={go} />
                  </>
                }
                commerce={<CommerceStrip onGo={go} />}
              />
            )}
            {section === "stats" && <StatsPanel onGo={go} />}
            {section === "orders" && <OrdersPanel onOpenOrder={setOpenOrder} refreshKey={leadsRefresh} lastUpdated={lastUpdatedOrder} />}
            {section === "leads" && <LeadsPanel onOpenLead={setOpenLead} refreshKey={leadsRefresh} lastUpdated={lastUpdated} />}
            {section === "visitors" && <VisitorsPanel onOpenVisitor={setOpenVisitor} />}
            {section === "live" && <LivePanel live={live} onOpenVisitor={setOpenVisitor} onOpenLead={setOpenLead} />}
            {section === "customers" && <CustomersPanel onGo={go} />}
            {section === "promos" && <PromosPanel />}
            {section === "catalog" && <CatalogPanel />}
            {section === "stock" && <StockPanel />}
            {section === "packaging" && <PackagingStudio />}
            {section === "workshop" && <WorkshopPanel onGo={go} />}
            {section === "collections" && <CollectionsPanel />}
            {section.startsWith("finance-") && <FinancePanel tab={financeTab} onTab={(t) => go(`finance-${t}` as Section)} />}
            {section === "content" && <ContentPanel locale={locale} />}
            {section === "seo" && <SeoPanel onGo={go} />}
            {section === "agency" && <AgencyPanel locale={locale} />}
            {section === "users" && <UsersPanel />}
            {section === "google" && <GooglePanel />}
            {section === "settings" && <SettingsPanel flags={flags} onGo={go} />}
            {section === "account" && <AccountPanel flags={flags} />}
          </motion.div>
          <footer className="mt-14 flex items-center justify-between border-t border-[#e5dfd5] pt-5 text-[10px] uppercase tracking-[0.25em] text-[#161513]/30">
            <span>Kansotex · Maison textile · Marrakech</span>
            <span className="hidden sm:inline">Command Center</span>
          </footer>
        </div>
      </main>

      {/* ---------------- Bottom nav (mobile / tablet) ---------------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5dfd5] bg-white/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Raccourcis"
      >
        <div className="grid grid-cols-5">
          {(
            [
              { id: "overview", label: "Accueil", icon: I.overview },
              { id: "leads", label: "Devis", icon: I.leads },
              { id: "orders", label: "Commandes", icon: I.orders },
              { id: "stock", label: "Stocks", icon: I.stock },
            ] as { id: Section; label: string; icon: React.ReactNode }[]
          ).map((n) => {
            const active = section === n.id;
            const b = badge(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition active:scale-95 cursor-pointer ${active ? "text-[#161513]" : "text-[#161513]/45"}`}
              >
                {active && (
                  <motion.span
                    layoutId="kx-bottom-active"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-x-2 top-1.5 bottom-1.5 -z-0 rounded-2xl bg-[#161513]/[0.06]"
                  />
                )}
                {active && <span className="absolute top-0 h-[2px] w-8 rounded-b bg-[#c5a059]" />}
                <span className="relative">
                  <Icon d={n.icon} className="h-5 w-5" />
                  {b > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full bg-[#c5a059] px-1 text-center text-[9px] font-bold leading-4 text-[#161513] tabular-nums">{b}</span>
                  )}
                </span>
                <span className="max-w-full truncate px-0.5">{n.label}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setMenuOpen(true)} className="flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium text-[#161513]/45 transition active:scale-95 cursor-pointer">
            <Icon d={I.menu} className="h-5 w-5" />
            Menu
          </button>
        </div>
      </nav>

      <TasksDrawer open={tasksOpen} onClose={() => setTasksOpen(false)} profile={profile} tasks={tasks} setTasks={setTasks} onGo={go} />
      <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} profile={profile} tasks={tasks} setTasks={setTasks} onGo={go} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        nav={NAV.map((n) => ({ id: n.id, label: n.label, group: groupOf(n.id), keywords: n.keywords }))}
        onNavigate={(id) => go(id as Section)}
        onResult={openResult}
      />

      {/* ---------------- Live toasts ---------------- */}
      <div className="pointer-events-none fixed right-4 top-20 z-[80] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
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
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">
                  {t.kind === "order" ? "Nouvelle commande" : "Nouvelle demande"}
                </span>
                <span className="block truncate text-sm font-semibold">{t.kind === "order" ? `${t.order.firstName} ${t.order.lastName}` : t.lead.name}</span>
                <span className="block truncate text-[11px] text-[#faf8f5]/65">{notifBody(t, money)}</span>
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
      <OrderDrawer
        order={openOrder}
        onClose={() => setOpenOrder(null)}
        onUpdated={(o) => {
          setOpenOrder(o);
          setLastUpdatedOrder(o);
        }}
        onOpenVisitor={(id) => {
          setOpenOrder(null);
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
