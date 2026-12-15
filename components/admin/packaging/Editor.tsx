"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BOARDS,
  BOX_PRESETS,
  CATEGORIES,
  ITEMS,
  capacity,
  FOILS,
  KIND_META,
  MESSAGES,
  PALETTES,
  PATTERNS,
  STATUS_META,
  STRUCTURES,
  applyPalette,
  type BoxTexts,
  type Category,
  type Design,
  type Status,
  type Tariffs,
} from "./brand";
import { Box3D } from "./Box3D";
import { Dieline, type Layers } from "./Dieline";
import { AccessorySvg, accessorySize, type Company } from "./Accessories";
import { FaceSvg, type ArtFace } from "./faces";
import { buildDieline, estimate, tiersFor, type Quote } from "./geometry";
import { downloadPng, downloadSvg, printSvg } from "./export";
import { Field, Input, Modal, Select, Textarea, send, useMoney, useToast } from "../kit";
import type { Order } from "../types";

// =============================================================================
// Packaging editor: controls · live 3D / 2D plan · production estimate
// =============================================================================

export type Meta = {
  id: string | null;
  name: string;
  category: Category;
  status: Status;
  note: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  author: string | null;
  updatedAt?: string;
};

const mad = (n: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: n < 100 ? 2 : 0, minimumFractionDigits: n < 100 ? 2 : 0 }).format(n || 0)} MAD`;

function Section({ title, children, defaultOpen = false, badge }: { title: string; children: ReactNode; defaultOpen?: boolean; badge?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-[#efe9df] last:border-b-0">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left cursor-pointer" aria-expanded={open}>
        <span className="text-[12.5px] font-semibold text-[#161513]">{title}</span>
        <span className="flex items-center gap-2">
          {badge}
          <svg viewBox="0 0 24 24" className={`h-4 w-4 text-[#161513]/40 transition ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {open && <div className="space-y-4 px-4 pb-5">{children}</div>}
    </section>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 py-1 text-left text-[12.5px] cursor-pointer" aria-pressed={on}>
      <span className="text-[#161513]/80">{label}</span>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-[#161513]" : "bg-[#e5dfd5]"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          onClick={() => onChange(it.value)}
          className={`rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition cursor-pointer ${value === it.value ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:border-[#161513]/30"}`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2.5 rounded-xl border border-[#e5dfd5] bg-white px-2.5 py-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-7 cursor-pointer rounded-md border-0 bg-transparent p-0" />
      <span className="min-w-0">
        <span className="block text-[10.5px] text-[#161513]/50">{label}</span>
        <span className="block font-mono text-[11.5px] uppercase">{value}</span>
      </span>
    </label>
  );
}

function Num({ label, value, onChange, min, max, suffix = "mm" }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; suffix?: string }) {
  return (
    <Field label={label}>
      <div className="relative">
        <Input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))} className="pr-10 tabular-nums" />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#161513]/40">{suffix}</span>
      </div>
    </Field>
  );
}

// -----------------------------------------------------------------------------

export function Editor({
  initial,
  meta: initialMeta,
  tariffs,
  company,
  onBack,
  onSaved,
  onEditTariffs,
}: {
  initial: Design;
  meta: Meta;
  tariffs: Tariffs;
  company: Company;
  onBack: () => void;
  onSaved: (meta: Meta, d: Design) => void;
  onEditTariffs: () => void;
}) {
  const toast = useToast();
  const { rates } = useMoney();
  const toMad = (n: number, from?: string) => Math.round(((n || 0) / (rates[from || "EUR"] || 1)) * (rates.MAD || 10.85) * 100) / 100;
  const [d, setD] = useState<Design>(initial);
  const [meta, setMeta] = useState<Meta>(initialMeta);
  const [dirty, setDirty] = useState(!initialMeta.id);
  const [busy, setBusy] = useState<string | null>(null);
  const [view, setView] = useState<"3d" | "plan" | "faces">(initial.kind === "box" ? "3d" : "plan");
  const [open, setOpen] = useState(0);
  const [auto, setAuto] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [stage, setStage] = useState<"studio" | "dark" | "linen">("studio");
  const [camera, setCamera] = useState<{ rx: number; ry: number } | null>(null);
  const [layers, setLayers] = useState<Layers>({ art: true, cut: true, fold: true, dims: true, labels: true });
  const [picker, setPicker] = useState<keyof BoxTexts | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const planRef = useRef<SVGSVGElement>(null);
  const accRef = useRef<SVGSVGElement>(null);

  const set = (patch: Partial<Design>) => {
    setD((x) => ({ ...x, ...patch }));
    setDirty(true);
  };
  const setBox = (patch: Partial<Design["box"]>) => set({ box: { ...d.box, ...patch } });
  const setText = (k: keyof BoxTexts, v: string) => set({ texts: { ...d.texts, [k]: v } });
  const setEst = (patch: Partial<Design["estimate"]>) => set({ estimate: { ...d.estimate, ...patch } });

  // smooth lid animation
  const [target, setTarget] = useState(0);
  useEffect(() => {
    let raf = 0;
    const step = () => {
      setOpen((o) => {
        const n = o + (target - o) * 0.14;
        if (Math.abs(target - n) < 0.004) return target;
        raf = requestAnimationFrame(step);
        return n;
      });
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const tva = Number(company.tvaRate || "20") || 20;
  const quotes: Quote[] = useMemo(() => tiersFor(d.estimate.qty).map((q) => estimate(d, tariffs, q, tva)), [d, tariffs, tva]);
  const current = quotes.find((q) => q.qty === d.estimate.qty) || quotes[0];
  const reference = useMemo(() => (meta.id ? `PKG-${meta.id.slice(0, 6).toUpperCase()}` : "PKG-NOUVEAU"), [meta.id]);

  // ---------------------------------------------------------------------------
  const save = async (status?: Status, note?: string | null) => {
    setBusy(status || "save");
    const body = { name: meta.name, category: meta.category, kind: d.kind, data: d, ...(status ? { status } : {}), ...(note !== undefined ? { note } : {}) };
    const res = meta.id
      ? await send<{ design: { id: string; status: Status; approvedBy: string | null; approvedAt: string | null; note: string | null; updatedAt: string } }>("/api/admin/packaging", "PATCH", { id: meta.id, ...body })
      : await send<{ design: { id: string; status: Status; approvedBy: string | null; approvedAt: string | null; note: string | null; updatedAt: string } }>("/api/admin/packaging", "POST", body);
    setBusy(null);
    if (!res.success) {
      toast(res.error || "Enregistrement impossible", "error");
      return;
    }
    const m: Meta = { ...meta, id: res.design.id, status: res.design.status, approvedBy: res.design.approvedBy, approvedAt: res.design.approvedAt, note: res.design.note, updatedAt: res.design.updatedAt };
    setMeta(m);
    setDirty(false);
    onSaved(m, d);
    toast(
      status === "APPROVED" ? "Modèle approuvé : il apparaît dans les modèles validés." : status === "REVIEW" ? "Envoyé pour validation." : status === "REJECTED" ? "Renvoyé pour corrections." : res.design.status === "REVIEW" && meta.status === "APPROVED" ? "Modifié : le modèle repasse en validation." : "Design enregistré."
    );
  };

  // ---------------------------------------------------------------------------
  const exportTarget = () => (d.kind === "box" ? planRef.current : accRef.current);
  const size = () => {
    const el = exportTarget();
    if (!el) return null;
    return { el, w: Number(el.dataset.mmWidth), h: Number(el.dataset.mmHeight) };
  };
  const doExport = async (type: "svg" | "png" | "pdf" | "sheet") => {
    if (d.kind === "box" && view !== "plan") {
      setView("plan");
      await new Promise((r) => setTimeout(r, 120));
    }
    const s = size();
    if (!s) return;
    const name = `${meta.name || "kansotex"}-${d.kind === "box" ? "plan-de-decoupe" : d.kind}`;
    try {
      setBusy(type);
      if (type === "svg") await downloadSvg(s.el, s.w, s.h, name);
      else if (type === "png") await downloadPng(s.el, s.w, s.h, name, 300);
      else {
        const ok = type === "pdf" ? await printSvg(s.el, s.w, s.h, name) : await printSvg(s.el, s.w, s.h, `${meta.name} — fiche technique`, sheetHtml());
        if (!ok) toast("Autorisez les fenêtres pop-up pour imprimer.", "error");
      }
    } catch (e) {
      toast((e as Error).message || "Export impossible", "error");
    } finally {
      setBusy(null);
    }
  };

  const sheetHtml = () => {
    const rows = current.lines
      .map((l) => `<tr><td>${l.label}</td><td class="r">${l.oneTime ? mad(l.oneTime) : "—"}</td><td class="r">${l.perUnit ? mad(l.perUnit) : "—"}</td></tr>`)
      .join("");
    const tiers = quotes.map((q) => `<tr><td>${q.qty.toLocaleString("fr-FR")} ex.</td><td class="r">${mad(q.unitHt)}</td><td class="r">${mad(q.ht)}</td><td class="r">${mad(q.ttc)}</td></tr>`).join("");
    return `<div class="sheet"><h2 style="margin:0 0 4px;font-size:18px">${meta.name} — estimation de production</h2>
<p style="margin:0 0 10px;font-size:11px;color:#6b655c">Réf. ${reference} · ${KIND_META[d.kind].label} · statut : ${STATUS_META[meta.status].label}${meta.approvedBy ? ` par ${meta.approvedBy}` : ""} · délai indicatif ${tariffs.leadDays}</p>
<table><tr><th>Poste (${d.estimate.qty.toLocaleString("fr-FR")} ex.)</th><th class="r">Frais fixes</th><th class="r">Par unité</th></tr>${rows}
<tr><th>Total HT</th><th class="r" colspan="2">${mad(current.ht)} · ${mad(current.unitHt)} / u</th></tr>
<tr><td>TVA ${tva} %</td><td class="r" colspan="2">${mad(current.tva)}</td></tr><tr><th>Total TTC</th><th class="r" colspan="2">${mad(current.ttc)}</th></tr></table>
<h3 style="font-size:13px;margin:14px 0 4px">Prix selon la quantité</h3><table><tr><th>Quantité</th><th class="r">Prix unitaire HT</th><th class="r">Total HT</th><th class="r">Total TTC</th></tr>${tiers}</table>
<p style="font-size:10px;color:#6b655c;margin-top:10px">Estimation indicative calculée avec les tarifs du studio — à confirmer par devis du cartonnier / imprimeur.</p></div>`;
  };

  const loadOrders = async () => {
    if (orders) return;
    try {
      const r = await fetch("/api/admin/orders", { cache: "no-store" });
      const j = await r.json();
      setOrders(j.orders || []);
    } catch {
      setOrders([]);
    }
  };
  const fillFromOrder = (id: string) => {
    const o = orders?.find((x) => x.id === id);
    if (!o) return;
    const name = `${o.firstName} ${o.lastName}`.trim();
    const cod = o.paymentMethod === "cod" ? Math.round(toMad(o.total, o.currency)) : 0;
    set({
      label: { ...d.label, orderRef: o.reference, toName: name, toPhone: o.phone || "", toAddress: [o.address, o.apartment].filter(Boolean).join(", "), toCity: o.city || "", cod },
      doc: {
        ...d.doc,
        orderRef: o.reference,
        number: d.doc.number.startsWith("BL-") || d.doc.number.startsWith("PL-") ? `${d.kind === "packing" ? "PL" : "BL"}-${o.reference.replace(/^KTX-/, "")}` : d.doc.number,
        client: name,
        clientCompany: o.company || "",
        clientAddress: [o.address, o.apartment].filter(Boolean).join(", "),
        clientCity: o.city || "",
        clientPhone: o.phone || "",
        lines: o.items.map((it, i) => ({ ref: "", name: it.name || "Article", size: it.color || "", qty: it.quantity || 1, unit: "pcs", parcel: String(i + 1), weight: 0, price: toMad(it.price || 0, o.currency) })),
      },
      ticket: {
        ...d.ticket,
        ref: o.reference,
        customer: name,
        lines: o.items.map((it) => ({ name: it.name || "Article", qty: it.quantity || 1, price: toMad(it.price || 0, o.currency) })),
        payment: o.paymentMethod === "cod" ? "Paiement à la livraison" : o.paymentMethod === "transfer" ? "Virement bancaire" : o.paymentMethod,
      },
    });
    toast(`Données de la commande ${o.reference} chargées`);
  };

  const item = ITEMS.find((i) => i.id === d.item) || ITEMS[0];
  const cap = d.kind === "box" ? capacity(d.box.L, d.box.W, d.box.H, item) : null;
  const volume = Math.round((d.box.L * d.box.W * d.box.H) / 1e6);
  const weight = cap ? Math.round((cap.n * item.kg + (d.box.L * d.box.W * 2 + d.box.H * (d.box.L + d.box.W) * 2) / 1e6 * 0.55) * 10) / 10 : 0;
  const boardWarning =
    d.kind === "box" && (weight > 20 || Math.max(d.box.L, d.box.W) > 600) && (d.box.board === "B-kraft" || d.box.board === "E-kraft" || d.box.board === "E-blanc")
      ? `Au-delà de 600 mm ou 20 kg, la double cannelure BE est conseillée pour éviter l'écrasement à l'empilage.`
      : "";
  const status = STATUS_META[meta.status];
  const isBox = d.kind === "box";
  const dl = isBox ? buildDieline(d) : null;
  const acc = !isBox ? accessorySize(d) : null;

  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e5dfd5] bg-white p-3 sm:p-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button type="button" onClick={onBack} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e5dfd5] hover:border-[#161513]/40 cursor-pointer" aria-label="Retour à la bibliothèque">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <input
              value={meta.name}
              onChange={(e) => {
                setMeta({ ...meta, name: e.target.value });
                setDirty(true);
              }}
              className="w-full truncate bg-transparent text-[17px] font-bold outline-none"
              aria-label="Nom du design"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[#161513]/55">
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold" style={{ background: status.bg, color: status.text }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.dot }} />
                {status.label}
              </span>
              <span>{KIND_META[d.kind].label}</span>
              <span>· Réf. {reference}</span>
              {meta.approvedBy && meta.status === "APPROVED" && <span>· validé par {meta.approvedBy}</span>}
              {dirty && <span className="font-semibold text-[#a3402a]">· modifications non enregistrées</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={meta.category}
            onChange={(e) => {
              setMeta({ ...meta, category: e.target.value as Category });
              setDirty(true);
            }}
            className="h-9 rounded-full border border-[#e5dfd5] bg-white px-3 text-xs font-semibold outline-none cursor-pointer"
            aria-label="Catégorie de personnalisation"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button type="button" disabled={!!busy} onClick={() => save()} className="h-9 rounded-full border border-[#e5dfd5] bg-white px-4 text-xs font-semibold hover:border-[#161513]/40 disabled:opacity-50 cursor-pointer">
            {busy === "save" ? "Enregistrement…" : "Enregistrer"}
          </button>
          {(meta.status === "DRAFT" || meta.status === "REJECTED" || meta.status === "ARCHIVED") && (
            <button type="button" disabled={!!busy} onClick={() => save("REVIEW")} className="h-9 rounded-full bg-[#c5a059] px-4 text-xs font-semibold text-[#161513] hover:bg-[#b8924d] disabled:opacity-50 cursor-pointer">
              Soumettre pour validation
            </button>
          )}
          {meta.status === "REVIEW" && (
            <>
              <button type="button" disabled={!!busy} onClick={() => setRejecting(true)} className="h-9 rounded-full border border-[#b4532a]/40 bg-white px-4 text-xs font-semibold text-[#8a3b1c] hover:bg-[#fbeeeb] cursor-pointer">
                À revoir
              </button>
              <button type="button" disabled={!!busy} onClick={() => save("APPROVED", null)} className="h-9 rounded-full bg-[#161513] px-4 text-xs font-semibold text-[#faf8f5] hover:bg-black cursor-pointer">
                ✓ Approuver
              </button>
            </>
          )}
        </div>
      </div>

      {meta.status === "REJECTED" && meta.note && (
        <div className="rounded-xl border border-[#b4532a]/25 bg-[#fbeeeb] px-4 py-3 text-[12.5px] text-[#8a3b1c]">
          <b>Corrections demandées :</b> {meta.note}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* ------------------------------------------------------------------ */}
        {/* Controls */}
        <aside className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">
          {isBox && (
            <Section title="Structure & dimensions" defaultOpen badge={<span className="text-[11px] tabular-nums text-[#161513]/45">{d.box.L}×{d.box.W}×{d.box.H}</span>}>
              <div className="grid gap-2">
                {STRUCTURES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setBox({ structure: s.id, board: s.id === "coffret" ? "rigide" : d.box.board === "rigide" ? "E-blanc" : d.box.board })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${d.box.structure === s.id ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] hover:border-[#161513]/30"}`}
                  >
                    <span className="block text-[12.5px] font-semibold">{s.label}</span>
                    <span className={`block text-[11px] ${d.box.structure === s.id ? "text-[#faf8f5]/65" : "text-[#161513]/50"}`}>{s.hint}</span>
                  </button>
                ))}
              </div>
              {(["B2B", "Retail"] as const).map((g) => (
                <div key={g}>
                  <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#161513]/45">{g === "B2B" ? "Grands formats · hôtels & expédition" : "Formats boutique"}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {BOX_PRESETS.filter((p) => p.group === g).map((p) => {
                      const on = d.box.L === p.L && d.box.W === p.W && d.box.H === p.H;
                      return (
                        <button key={p.label} type="button" onClick={() => setBox({ L: p.L, W: p.W, H: p.H })} className={`rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${on ? "border-[#161513] bg-[#161513] text-white" : "border-[#e5dfd5] hover:border-[#161513]/40"}`} title={`${p.L} × ${p.W} × ${p.H} mm`}>
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-3 gap-2">
                <Num label="Longueur" value={d.box.L} min={60} max={1200} onChange={(v) => setBox({ L: v })} />
                <Num label="Largeur" value={d.box.W} min={40} max={1000} onChange={(v) => setBox({ W: v })} />
                <Num label="Hauteur" value={d.box.H} min={20} max={600} onChange={(v) => setBox({ H: v })} />
              </div>
              <Field label="Carton">
                <Select value={d.box.board} onChange={(e) => setBox({ board: e.target.value as Design["box"]["board"] })} options={BOARDS.map((b) => ({ value: b.id, label: b.label }))} />
              </Field>
              <Toggle on={d.box.printInside} onChange={(v) => setBox({ printInside: v })} label="Impression intérieure (message d'ouverture)" />
            </Section>
          )}

          {isBox && (
            <Section title="Intérieur, croisillons & fermeture" defaultOpen={d.box.structure === "rsc"}>
              {d.box.structure === "rsc" && (
                <Field label={`Croisillons · ${d.box.cols * d.box.rows} case${d.box.cols * d.box.rows > 1 ? "s" : ""}`} hint="Séparateurs en carton, comme pour les caisses de linge hôtelier">
                  <div className="grid grid-cols-2 gap-2">
                    <Num label="En longueur" value={d.box.cols} min={1} max={6} suffix="cases" onChange={(v) => setBox({ cols: v })} />
                    <Num label="En largeur" value={d.box.rows} min={1} max={6} suffix="cases" onChange={(v) => setBox({ rows: v })} />
                  </div>
                </Field>
              )}
              <Field label="Article transporté" hint="Sert au calcul de capacité et du poids du colis">
                <Select value={d.item} onChange={(e) => set({ item: e.target.value })} options={ITEMS.map((i) => ({ value: i.id, label: `${i.label} · ${i.l / 10}×${i.w / 10}×${i.h / 10} cm` }))} />
              </Field>
              {cap && item && (
                <div className="rounded-xl bg-[#161513] p-3 text-[#faf8f5]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5a059]">Capacité estimée</p>
                  <p className="mt-1 text-[20px] font-bold tabular-nums">
                    {cap.n} <span className="text-[12px] font-medium text-white/70">{item.label.toLowerCase()}{cap.n > 1 ? "s" : ""} par carton</span>
                  </p>
                  <p className="text-[11.5px] text-white/60">
                    Rangement {cap.a} × {cap.b} × {cap.c} · volume {volume} L · poids ≈ {weight} kg
                  </p>
                  {boardWarning && <p className="mt-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] text-[#f3dfa2]">{boardWarning}</p>}
                </div>
              )}
              <Field label="Contenu affiché en 3D">
                <Seg
                  value={d.box.contents}
                  onChange={(v) => setBox({ contents: v })}
                  items={[
                    { value: "polybag", label: "Linge en sachets" },
                    { value: "tissue", label: "Papier de soie" },
                    { value: "none", label: "Vide" },
                  ]}
                />
              </Field>
              {d.box.structure === "rsc" && (
                <Field label="Adhésif de fermeture">
                  <Seg
                    value={d.box.tape}
                    onChange={(v) => setBox({ tape: v })}
                    items={[
                      { value: "kraft", label: "Kraft" },
                      { value: "clear", label: "Transparent" },
                      { value: "branded", label: "Imprimé KANSOTEX" },
                      { value: "none", label: "Aucun" },
                    ]}
                  />
                </Field>
              )}
              {d.box.structure === "rsc" && d.box.tape === "branded" && (
                <Field label="Couleur du scotch imprimé" hint="Le scotch suit la longueur du carton et descend sur les deux petits côtés">
                  <Seg
                    value={d.box.tapeStyle}
                    onChange={(v) => setBox({ tapeStyle: v })}
                    items={[
                      { value: "black", label: "Noir · logo blanc" },
                      { value: "white", label: "Blanc · logo noir" },
                      { value: "kraft", label: "Kraft · logo noir" },
                    ]}
                  />
                </Field>
              )}
            </Section>
          )}

          {d.kind === "sticker" && (
            <Section title="Forme & textes du sticker" defaultOpen>
              <Seg
                value={d.sticker.shape}
                onChange={(v) => set({ sticker: { ...d.sticker, shape: v } })}
                items={[
                  { value: "round", label: "Rond" },
                  { value: "oval", label: "Ovale" },
                  { value: "arch", label: "Arche" },
                  { value: "rect", label: "Rectangle" },
                ]}
              />
              <Num label="Taille" value={d.sticker.size} min={25} max={120} onChange={(v) => set({ sticker: { ...d.sticker, size: v } })} />
              <Field label="Texte circulaire" hint="Sans accents pour la police Termina">
                <Input value={d.sticker.ring} onChange={(e) => set({ sticker: { ...d.sticker, ring: e.target.value } })} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Centre" hint="K = icône Kansotex">
                  <Input value={d.sticker.center} onChange={(e) => set({ sticker: { ...d.sticker, center: e.target.value } })} />
                </Field>
                <Field label="Sous-titre">
                  <Input value={d.sticker.sub} onChange={(e) => set({ sticker: { ...d.sticker, sub: e.target.value } })} />
                </Field>
              </div>
            </Section>
          )}

          {(d.kind === "label" || d.kind === "ticket") && (
            <Section title={d.kind === "label" ? "Expédition" : "Ticket & TVA"} defaultOpen>
              <Field label="Remplir depuis une commande" hint="Nom, téléphone, adresse, articles et montant à encaisser">
                <select onFocus={loadOrders} onClick={loadOrders} onChange={(e) => fillFromOrder(e.target.value)} defaultValue="" className="h-10 w-full rounded-xl border border-[#e5dfd5] bg-white px-3 text-[13px] outline-none cursor-pointer">
                  <option value="">{orders === null ? "Choisir une commande…" : orders.length ? "Choisir une commande…" : "Aucune commande"}</option>
                  {(orders || []).slice(0, 80).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.reference} · {o.firstName} {o.lastName} · {o.city || ""}
                    </option>
                  ))}
                </select>
              </Field>
              {d.kind === "label" && (
                <Seg
                  value={d.label.mode}
                  onChange={(v) => set({ label: { ...d.label, mode: v } })}
                  items={[
                    { value: "shipping", label: "Expédition client" },
                    { value: "contents", label: "Contenu du colis (B2B)" },
                  ]}
                />
              )}
              {d.kind === "label" && d.label.mode === "contents" ? (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Projet / client" className="col-span-2">
                    <Input value={d.label.project} onChange={(e) => set({ label: { ...d.label, project: e.target.value } })} />
                  </Field>
                  <Field label="Emplacement" className="col-span-2" hint="Lingerie, étage, chambre…">
                    <Input value={d.label.room} onChange={(e) => set({ label: { ...d.label, room: e.target.value } })} />
                  </Field>
                  <Field label="Contenu" className="col-span-2">
                    <Input value={d.label.contents} onChange={(e) => set({ label: { ...d.label, contents: e.target.value } })} />
                  </Field>
                  <Field label="Taille / format">
                    <Input value={d.label.size} onChange={(e) => set({ label: { ...d.label, size: e.target.value } })} />
                  </Field>
                  <Field label="Quantité">
                    <Input value={d.label.qty} onChange={(e) => set({ label: { ...d.label, qty: e.target.value } })} />
                  </Field>
                  <Field label="Colis n° / total">
                    <Input value={d.label.parcels} onChange={(e) => set({ label: { ...d.label, parcels: e.target.value } })} />
                  </Field>
                  <Field label="Référence">
                    <Input value={d.label.orderRef} onChange={(e) => set({ label: { ...d.label, orderRef: e.target.value } })} />
                  </Field>
                </div>
              ) : d.kind === "label" ? (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Référence" className="col-span-2">
                    <Input value={d.label.orderRef} onChange={(e) => set({ label: { ...d.label, orderRef: e.target.value } })} />
                  </Field>
                  <Field label="Destinataire" className="col-span-2">
                    <Input value={d.label.toName} onChange={(e) => set({ label: { ...d.label, toName: e.target.value } })} />
                  </Field>
                  <Field label="Téléphone">
                    <Input value={d.label.toPhone} onChange={(e) => set({ label: { ...d.label, toPhone: e.target.value } })} />
                  </Field>
                  <Field label="Ville">
                    <Input value={d.label.toCity} onChange={(e) => set({ label: { ...d.label, toCity: e.target.value } })} />
                  </Field>
                  <Field label="Adresse" className="col-span-2">
                    <Textarea rows={2} value={d.label.toAddress} onChange={(e) => set({ label: { ...d.label, toAddress: e.target.value } })} />
                  </Field>
                  <Field label="Poids (kg)">
                    <Input value={d.label.weight} onChange={(e) => set({ label: { ...d.label, weight: e.target.value } })} />
                  </Field>
                  <Field label="Colis">
                    <Input value={d.label.parcels} onChange={(e) => set({ label: { ...d.label, parcels: e.target.value } })} />
                  </Field>
                  <Field label="À encaisser (MAD)" hint="0 = déjà payé">
                    <Input type="number" value={d.label.cod} onChange={(e) => set({ label: { ...d.label, cod: Math.max(0, Number(e.target.value) || 0) } })} />
                  </Field>
                  <Field label="Transporteur">
                    <Input value={d.label.carrier} onChange={(e) => set({ label: { ...d.label, carrier: e.target.value } })} />
                  </Field>
                  <Field label="Service" className="col-span-2">
                    <Input value={d.label.service} onChange={(e) => set({ label: { ...d.label, service: e.target.value } })} />
                  </Field>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Référence">
                      <Input value={d.ticket.ref} onChange={(e) => set({ ticket: { ...d.ticket, ref: e.target.value } })} />
                    </Field>
                    <Field label="Client">
                      <Input value={d.ticket.customer} onChange={(e) => set({ ticket: { ...d.ticket, customer: e.target.value } })} />
                    </Field>
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161513]/55">Articles (prix TTC)</p>
                  {d.ticket.lines.map((l, i) => (
                    <div key={i} className="grid grid-cols-[1fr_52px_80px_28px] gap-1.5">
                      <Input value={l.name} onChange={(e) => set({ ticket: { ...d.ticket, lines: d.ticket.lines.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) } })} />
                      <Input type="number" value={l.qty} onChange={(e) => set({ ticket: { ...d.ticket, lines: d.ticket.lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)) } })} />
                      <Input type="number" value={l.price} onChange={(e) => set({ ticket: { ...d.ticket, lines: d.ticket.lines.map((x, j) => (j === i ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x)) } })} />
                      <button type="button" onClick={() => set({ ticket: { ...d.ticket, lines: d.ticket.lines.filter((_, j) => j !== i) } })} className="text-[#161513]/40 hover:text-[#a3402a] cursor-pointer" aria-label="Retirer">
                        ✕
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => set({ ticket: { ...d.ticket, lines: [...d.ticket.lines, { name: "Article", qty: 1, price: 0 }] } })} className="text-[12px] font-semibold text-[#7a5a1c] cursor-pointer">
                    + Ajouter un article
                  </button>
                  <Field label="Règlement">
                    <Input value={d.ticket.payment} onChange={(e) => set({ ticket: { ...d.ticket, payment: e.target.value } })} />
                  </Field>
                  <Field label="Message">
                    <Input value={d.ticket.message} onChange={(e) => set({ ticket: { ...d.ticket, message: e.target.value } })} />
                  </Field>
                  <p className="text-[11px] text-[#161513]/50">
                    TVA {tva} % et identifiants (ICE, IF, RC) repris des Paramètres.{!company.ice && " ICE non renseigné."}
                  </p>
                </div>
              )}
            </Section>
          )}

          {(d.kind === "delivery" || d.kind === "packing") && (
            <Section title={d.kind === "delivery" ? "Bon de livraison" : "Liste de colisage"} defaultOpen>
              <Field label="Remplir depuis une commande">
                <select onFocus={loadOrders} onClick={loadOrders} onChange={(e) => fillFromOrder(e.target.value)} defaultValue="" className="h-10 w-full rounded-xl border border-[#e5dfd5] bg-white px-3 text-[13px] outline-none cursor-pointer">
                  <option value="">{orders && !orders.length ? "Aucune commande" : "Choisir une commande…"}</option>
                  {(orders || []).slice(0, 80).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.reference} · {o.firstName} {o.lastName} · {o.city || ""}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Numéro">
                  <Input value={d.doc.number} onChange={(e) => set({ doc: { ...d.doc, number: e.target.value } })} />
                </Field>
                <Field label="Date">
                  <Input type="date" value={d.doc.date} onChange={(e) => set({ doc: { ...d.doc, date: e.target.value } })} />
                </Field>
                <Field label="Société / établissement" className="col-span-2">
                  <Input value={d.doc.clientCompany} onChange={(e) => set({ doc: { ...d.doc, clientCompany: e.target.value } })} />
                </Field>
                <Field label="Contact">
                  <Input value={d.doc.client} onChange={(e) => set({ doc: { ...d.doc, client: e.target.value } })} />
                </Field>
                <Field label="Téléphone">
                  <Input value={d.doc.clientPhone} onChange={(e) => set({ doc: { ...d.doc, clientPhone: e.target.value } })} />
                </Field>
                <Field label="Adresse" className="col-span-2">
                  <Input value={d.doc.clientAddress} onChange={(e) => set({ doc: { ...d.doc, clientAddress: e.target.value } })} />
                </Field>
                <Field label="Ville">
                  <Input value={d.doc.clientCity} onChange={(e) => set({ doc: { ...d.doc, clientCity: e.target.value } })} />
                </Field>
                <Field label="ICE client">
                  <Input value={d.doc.clientIce} onChange={(e) => set({ doc: { ...d.doc, clientIce: e.target.value } })} />
                </Field>
                <Field label="Projet">
                  <Input value={d.doc.project} onChange={(e) => set({ doc: { ...d.doc, project: e.target.value } })} />
                </Field>
                <Field label="Commande">
                  <Input value={d.doc.orderRef} onChange={(e) => set({ doc: { ...d.doc, orderRef: e.target.value } })} />
                </Field>
                <Field label="Transport" className="col-span-2">
                  <Input value={d.doc.carrier} onChange={(e) => set({ doc: { ...d.doc, carrier: e.target.value } })} />
                </Field>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161513]/55">Lignes</p>
              <div className="space-y-2">
                {d.doc.lines.map((l, i) => {
                  const upd = (patch: Partial<typeof l>) => set({ doc: { ...d.doc, lines: d.doc.lines.map((x, j) => (j === i ? { ...x, ...patch } : x)) } });
                  return (
                    <div key={i} className="rounded-xl border border-[#efe9df] p-2">
                      <div className="grid grid-cols-[1fr_28px] gap-1.5">
                        <Input value={l.name} onChange={(e) => upd({ name: e.target.value })} placeholder="Désignation" />
                        <button type="button" onClick={() => set({ doc: { ...d.doc, lines: d.doc.lines.filter((_, j) => j !== i) } })} className="text-[#161513]/40 hover:text-[#a3402a] cursor-pointer" aria-label="Retirer la ligne">
                          ✕
                        </button>
                      </div>
                      <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                        <Input value={l.ref} onChange={(e) => upd({ ref: e.target.value })} placeholder="Réf." />
                        <Input value={l.size} onChange={(e) => upd({ size: e.target.value })} placeholder="Taille" />
                        <Input type="number" value={l.qty} onChange={(e) => upd({ qty: Math.max(0, Number(e.target.value) || 0) })} placeholder="Qté" />
                        <Input value={l.parcel} onChange={(e) => upd({ parcel: e.target.value })} placeholder="Colis" />
                        {d.kind === "packing" ? (
                          <Input type="number" value={l.weight} onChange={(e) => upd({ weight: Math.max(0, Number(e.target.value) || 0) })} placeholder="kg" />
                        ) : (
                          <Input type="number" value={l.price} onChange={(e) => upd({ price: Math.max(0, Number(e.target.value) || 0) })} placeholder="P.U." />
                        )}
                      </div>
                    </div>
                  );
                })}
                <button type="button" onClick={() => set({ doc: { ...d.doc, lines: [...d.doc.lines, { ref: "", name: "Article", size: "", qty: 1, unit: "pcs", parcel: String(d.doc.lines.length + 1), weight: 0, price: 0 }] } })} className="text-[12px] font-semibold text-[#7a5a1c] cursor-pointer">
                  + Ajouter une ligne
                </button>
              </div>
              {d.kind === "delivery" && <Toggle on={d.doc.showPrices} onChange={(v) => set({ doc: { ...d.doc, showPrices: v } })} label="Afficher les prix (HT, TVA, TTC)" />}
              <Field label="Observations">
                <Textarea rows={2} value={d.doc.notes} onChange={(e) => set({ doc: { ...d.doc, notes: e.target.value } })} />
              </Field>
            </Section>
          )}

          {d.kind === "card" && (
            <Section title="Carte de remerciement" defaultOpen>
              <Field label="Titre (recto)" hint="Sans accents pour la police Termina">
                <Input value={d.card.title} onChange={(e) => set({ card: { ...d.card, title: e.target.value } })} />
              </Field>
              <Field label="Message (verso)">
                <Textarea rows={4} value={d.card.message} onChange={(e) => set({ card: { ...d.card, message: e.target.value } })} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Signature">
                  <Input value={d.card.signature} onChange={(e) => set({ card: { ...d.card, signature: e.target.value } })} />
                </Field>
                <Field label="Code promo">
                  <Input value={d.card.promo} onChange={(e) => set({ card: { ...d.card, promo: e.target.value } })} />
                </Field>
              </div>
            </Section>
          )}

          {d.kind !== "label" && d.kind !== "ticket" && d.kind !== "delivery" && d.kind !== "packing" && (
            <>
              <Section title="Couleurs & matière" defaultOpen={!isBox}>
                <div className="grid grid-cols-4 gap-2">
                  {PALETTES.map((p) => (
                    <button key={p.id} type="button" onClick={() => { setD((x) => applyPalette(x, p.id)); setDirty(true); }} className={`group rounded-xl border p-1.5 text-left transition cursor-pointer ${d.palette === p.id ? "border-[#161513]" : "border-[#e5dfd5] hover:border-[#161513]/30"}`} title={p.name}>
                      <span className="relative block h-9 overflow-hidden rounded-lg" style={{ background: p.outside }}>
                        <span className="absolute bottom-0 right-0 h-4 w-4 rounded-tl-lg" style={{ background: p.inside }} />
                        <span className="absolute left-1.5 top-1.5 h-2 w-5 rounded-full" style={{ background: p.accent }} />
                      </span>
                      <span className="mt-1 block truncate text-[10px] text-[#161513]/65">{p.name}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Extérieur" value={d.colors.outside} onChange={(v) => set({ colors: { ...d.colors, outside: v }, palette: "custom" })} />
                  <ColorField label="Encre" value={d.colors.ink} onChange={(v) => set({ colors: { ...d.colors, ink: v }, palette: "custom" })} />
                  <ColorField label="Accent" value={d.colors.accent} onChange={(v) => set({ colors: { ...d.colors, accent: v }, palette: "custom" })} />
                  <ColorField label="Intérieur" value={d.colors.inside} onChange={(v) => set({ colors: { ...d.colors, inside: v }, palette: "custom" })} />
                </div>
                <Toggle on={d.kraft} onChange={(v) => set({ kraft: v })} label="Texture kraft (fibres)" />
                <Field label="Finition">
                  <Seg
                    value={d.finish}
                    onChange={(v) => set({ finish: v })}
                    items={[
                      { value: "mat", label: "Mat" },
                      { value: "soft", label: "Soft-touch" },
                      { value: "gloss", label: "Brillant" },
                    ]}
                  />
                </Field>
              </Section>

              <Section title="Motif" badge={<span className="text-[11px] text-[#161513]/45">{PATTERNS.find((p) => p.id === d.pattern)?.label}</span>}>
                <div className="grid grid-cols-4 gap-2">
                  {PATTERNS.map((p) => (
                    <button key={p.id} type="button" onClick={() => set({ pattern: p.id })} className={`rounded-xl border p-1 transition cursor-pointer ${d.pattern === p.id ? "border-[#161513]" : "border-[#e5dfd5] hover:border-[#161513]/30"}`}>
                      <span className="block h-11 overflow-hidden rounded-lg">
                        <FaceSvg face="flap" w={40} h={30} d={{ ...d, pattern: p.id, patternOpacity: Math.max(0.35, d.patternOpacity), patternOn: { ...d.patternOn, walls: true } }} style={{ width: "100%", height: "100%", display: "block" }} />
                      </span>
                      <span className="mt-1 block truncate text-[10px] text-[#161513]/65">{p.label}</span>
                    </button>
                  ))}
                </div>
                <Field label={`Intensité · ${Math.round(d.patternOpacity * 100)} %`}>
                  <input type="range" min={0.04} max={0.6} step={0.01} value={d.patternOpacity} onChange={(e) => set({ patternOpacity: Number(e.target.value) })} className="w-full accent-[#161513]" />
                </Field>
                {isBox && (
                  <div>
                    <Toggle on={d.patternOn.lid} onChange={(v) => set({ patternOn: { ...d.patternOn, lid: v } })} label="Sur le couvercle" />
                    <Toggle on={d.patternOn.walls} onChange={(v) => set({ patternOn: { ...d.patternOn, walls: v } })} label="Sur les côtés" />
                    <Toggle on={d.patternOn.inside} onChange={(v) => set({ patternOn: { ...d.patternOn, inside: v } })} label="À l'intérieur" />
                  </div>
                )}
              </Section>

              <Section title="Logo & dorure">
                {isBox && (
                  <Field label="Logo sur le couvercle">
                    <Seg
                      value={d.logo}
                      onChange={(v) => set({ logo: v })}
                      items={[
                        { value: "both", label: "Logo + icône séparée" },
                        { value: "wordmark", label: "Logo seul" },
                        { value: "icon", label: "Icône seule" },
                      ]}
                    />
                    <p className="mt-1.5 text-[11px] text-[#161513]/50">L&apos;icône K n&apos;est jamais collée au logo : elle vit seule sur les côtés et à l&apos;intérieur.</p>
                  </Field>
                )}
                {isBox && d.box.structure !== "rsc" && <Toggle on={d.frame} onChange={(v) => set({ frame: v })} label="Filet d'encadrement sur le couvercle" />}
                {isBox && (
                  <Field label={`Taille du logo · ${Math.round(d.logoScale * 100)} %`}>
                    <input type="range" min={0.6} max={1.6} step={0.05} value={d.logoScale} onChange={(e) => set({ logoScale: Number(e.target.value) })} className="w-full accent-[#161513]" />
                  </Field>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {FOILS.map((f) => (
                    <button key={f.id} type="button" onClick={() => set({ foil: f.id })} className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11.5px] transition cursor-pointer ${d.foil === f.id ? "border-[#161513] bg-[#faf8f5]" : "border-[#e5dfd5] hover:border-[#161513]/30"}`}>
                      <span className="h-5 w-5 shrink-0 rounded-full border border-black/10" style={{ background: f.stops.length ? `linear-gradient(135deg, ${f.stops.join(",")})` : f.id === "blind" ? "linear-gradient(135deg,#fff,#d9d3c8)" : d.colors.ink }} />
                      {f.label}
                    </button>
                  ))}
                </div>
              </Section>
            </>
          )}

          {isBox && (
            <Section title="Textes & messages">
              {(
                [
                  ["lid", "Couvercle · surtitre", "Sans accents (Termina)"],
                  ["lidSub", "Couvercle · signature", ""],
                  ["front", "Face avant", ""],
                  ["back", "Dos (texte)", ""],
                  ["side", "Côté", "Sans accents (Termina)"],
                  ["inside", "Intérieur du couvercle", "Visible à l'ouverture"],
                  ["bottom", "Fond", ""],
                ] as [keyof BoxTexts, string, string][]
              ).map(([k, label, hint]) => (
                <Field
                  key={k}
                  label={label}
                  hint={
                    <span className="flex items-center justify-between gap-2">
                      <span>{hint}</span>
                      <button type="button" onClick={() => setPicker(k)} className="font-semibold text-[#7a5a1c] hover:underline cursor-pointer">
                        Bibliothèque de phrases
                      </button>
                    </span>
                  }
                >
                  {k === "back" || k === "inside" ? <Textarea rows={2} value={d.texts[k]} onChange={(e) => setText(k, e.target.value)} /> : <Input value={d.texts[k]} onChange={(e) => setText(k, e.target.value)} />}
                </Field>
              ))}
            </Section>
          )}

          {(isBox || d.kind === "card") && (
            <Section title="Pictos & QR code">
              {isBox && (
                <>
                  <Toggle on={d.icons.recycle} onChange={(v) => set({ icons: { ...d.icons, recycle: v } })} label="Recyclable" />
                  <Toggle on={d.icons.madeIn} onChange={(v) => set({ icons: { ...d.icons, madeIn: v } })} label="Fabriqué au Maroc" />
                  <Toggle on={d.icons.care} onChange={(v) => set({ icons: { ...d.icons, care: v } })} label="Symboles d'entretien" />
                  <Toggle on={d.icons.fragile} onChange={(v) => set({ icons: { ...d.icons, fragile: v } })} label="Pictos de manutention (haut, au sec, fragile)" />
                  {d.box.structure === "rsc" && <Toggle on={d.icons.idZone} onChange={(v) => set({ icons: { ...d.icons, idZone: v } })} label="Zone d'identification imprimée (fin du marqueur)" />}
                  <Toggle on={d.icons.qr} onChange={(v) => set({ icons: { ...d.icons, qr: v } })} label="QR code au dos" />
                </>
              )}
              <Field label="Lien du QR code" hint="Site, page produit, avis Google, Instagram, WhatsApp…">
                <Input value={d.qrUrl} onChange={(e) => set({ qrUrl: e.target.value })} />
              </Field>
            </Section>
          )}
        </aside>

        {/* ------------------------------------------------------------------ */}
        {/* Preview + estimate */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-[#e5dfd5] bg-white p-3 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Seg
                value={view}
                onChange={setView}
                items={
                  isBox
                    ? [
                        { value: "3d", label: "Rendu 3D" },
                        { value: "plan", label: "Plan de découpe 2D" },
                        { value: "faces", label: "Faces" },
                      ]
                    : [{ value: "plan", label: "Fichier d'impression" }]
                }
              />
              <div className="flex flex-wrap gap-1.5">
                {(["svg", "png", "pdf"] as const).map((t) => (
                  <button key={t} type="button" disabled={!!busy} onClick={() => doExport(t)} className="h-8 rounded-full border border-[#e5dfd5] px-3 text-[11.5px] font-semibold hover:border-[#161513]/40 disabled:opacity-50 cursor-pointer">
                    {busy === t ? "…" : t === "svg" ? "SVG vectoriel" : t === "png" ? "PNG haute déf." : "PDF / imprimer"}
                  </button>
                ))}
                <button type="button" disabled={!!busy} onClick={() => doExport("sheet")} className="h-8 rounded-full bg-[#161513] px-3 text-[11.5px] font-semibold text-[#faf8f5] hover:bg-black disabled:opacity-50 cursor-pointer">
                  Fiche technique + devis
                </button>
              </div>
            </div>

            {isBox && view === "3d" && (
              <div className="space-y-3">
                <div className="relative">
                  <Box3D d={d} open={open} autoRotate={auto} zoom={zoom} view={camera} stage={stage} />
                  <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white/90 px-3 py-1 text-[11.5px] font-semibold tabular-nums shadow-sm">
                      {d.box.L} × {d.box.W} × {d.box.H} mm
                    </span>
                    <span className="rounded-full bg-white/90 px-3 py-1 text-[11.5px] tabular-nums shadow-sm">{volume} L</span>
                    {cap && cap.n > 0 && (
                      <span className="rounded-full bg-[#161513]/90 px-3 py-1 text-[11.5px] text-white shadow-sm">
                        ≈ {cap.n} {item.label.toLowerCase()}{cap.n > 1 ? "s" : ""} · {weight} kg
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = target > 0.5 ? 0 : 1;
                      setTarget(next);
                      if (next) setCamera({ rx: -46, ry: -28 });
                    }} className="h-9 rounded-full bg-[#161513] px-4 text-xs font-semibold text-[#faf8f5] hover:bg-black cursor-pointer">
                    {target > 0.5 ? "Fermer la boîte" : "Ouvrir la boîte"}
                  </button>
                  <button type="button" onClick={() => setAuto((v) => !v)} className={`h-9 rounded-full border px-3.5 text-xs font-semibold cursor-pointer ${auto ? "border-[#161513] bg-[#faf8f5]" : "border-[#e5dfd5]"}`}>
                    {auto ? "⏸ Rotation" : "↻ Rotation auto"}
                  </button>
                  {(
                    [
                      ["3/4", { rx: -24, ry: -34 }],
                      ["Face", { rx: -6, ry: 0 }],
                      ["Dessus", { rx: -82, ry: 0 }],
                      ["Dos", { rx: -18, ry: 180 }],
                      ["Côté", { rx: -14, ry: -90 }],
                    ] as [string, { rx: number; ry: number }][]
                  ).map(([label, v]) => (
                    <button key={label} type="button" onClick={() => setCamera({ ...v })} className="h-9 rounded-full border border-[#e5dfd5] px-3 text-xs hover:border-[#161513]/40 cursor-pointer">
                      {label}
                    </button>
                  ))}
                  <span className="ml-auto flex items-center gap-2 text-[11px] text-[#161513]/55">
                    Zoom
                    <input type="range" min={0.6} max={1.6} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24 accent-[#161513]" />
                  </span>
                  <Seg
                    value={stage}
                    onChange={setStage}
                    items={[
                      { value: "studio", label: "Studio" },
                      { value: "linen", label: "Lin" },
                      { value: "dark", label: "Nuit" },
                    ]}
                  />
                </div>
                <p className="text-[11px] text-[#161513]/45">Glissez pour tourner la boîte. Le rendu reprend exactement le fichier d&apos;impression du plan 2D.</p>
              </div>
            )}

            {isBox && view === "plan" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3 text-[11.5px]">
                  {(
                    [
                      ["art", "Visuel"],
                      ["cut", "Coupe"],
                      ["fold", "Plis"],
                      ["dims", "Cotes"],
                      ["labels", "Noms des faces"],
                    ] as [keyof Layers, string][]
                  ).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} className="h-3.5 w-3.5 accent-[#161513]" />
                      {label}
                    </label>
                  ))}
                  {dl && (
                    <span className="ml-auto text-[#161513]/50">
                      Feuille {Math.round(dl.bounds.w)} × {Math.round(dl.bounds.h)} mm · coupe {(dl.cutLength / 1000).toFixed(2)} m
                    </span>
                  )}
                </div>
                <div className="overflow-auto rounded-xl border border-[#efe9df] bg-[#faf8f5] p-2">
                  <Dieline ref={planRef} d={d} name={meta.name} reference={reference} layers={layers} className="mx-auto block h-auto w-full min-w-[640px]" />
                </div>
              </div>
            )}

            {isBox && view === "faces" && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    ["lid", "Couvercle", d.box.L, d.box.W],
                    ["inside", "Intérieur couvercle", d.box.L, d.box.W],
                    ["front", "Face avant", d.box.L, d.box.H],
                    ["back", "Dos", d.box.L, d.box.H],
                    ["left", "Côté gauche", d.box.W, d.box.H],
                    ["right", "Côté droit", d.box.W, d.box.H],
                    ["bottom", "Fond", d.box.L, d.box.W],
                  ] as [ArtFace, string, number, number][]
                ).map(([f, label, w, h]) => (
                  <figure key={f} className="rounded-xl border border-[#efe9df] bg-[#faf8f5] p-2">
                    <FaceSvg face={f} w={w} h={h} d={d} style={{ width: "100%", height: "auto", aspectRatio: `${w} / ${h}`, display: "block", boxShadow: "0 8px 20px -12px rgba(22,21,19,0.4)" }} />
                    <figcaption className="mt-1.5 flex justify-between text-[11px] text-[#161513]/60">
                      <span className="font-semibold text-[#161513]">{label}</span>
                      <span className="tabular-nums">
                        {w} × {h} mm
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {!isBox && acc && (
              <div className="flex min-h-[420px] items-center justify-center rounded-xl p-6" style={{ background: "radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f4efe6 60%, #e7dfd1 100%)" }}>
                <AccessorySvg
                  ref={accRef}
                  d={d}
                  company={company}
                  cut={d.kind === "sticker"}
                  style={{ width: "100%", maxWidth: d.kind === "ticket" ? 300 : d.kind === "sticker" ? 320 : d.kind === "label" ? 380 : d.kind === "delivery" || d.kind === "packing" ? 640 : 520, height: "auto", maxHeight: d.kind === "delivery" || d.kind === "packing" ? 900 : 640, filter: "drop-shadow(0 18px 30px rgba(22,21,19,0.22))" }}
                />
              </div>
            )}
          </div>

          {/* Estimate */}
          <div className="rounded-2xl border border-[#e5dfd5] bg-white">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#efe9df] p-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c5a059]">Estimation de production</p>
                <p className="mt-1 text-[22px] font-bold tabular-nums">
                  {mad(current.ttc)} <span className="text-[12px] font-medium text-[#161513]/50">TTC</span>
                </p>
                <p className="text-[12px] text-[#161513]/55">
                  {d.estimate.qty.toLocaleString("fr-FR")} ex. · <b className="text-[#161513]">{mad(current.unitHt)}</b> HT / unité · HT {mad(current.ht)} · TVA {tva} % {mad(current.tva)}
                </p>
              </div>
              <div className="flex items-end gap-2">
                <Field label="Quantité">
                  <Input type="number" min={1} value={d.estimate.qty} onChange={(e) => setEst({ qty: Math.max(1, Math.min(1_000_000, Number(e.target.value) || 1)) })} className="w-28 tabular-nums" />
                </Field>
                <button type="button" onClick={onEditTariffs} className="mb-0.5 h-10 rounded-xl border border-[#e5dfd5] px-3 text-[11.5px] font-semibold hover:border-[#161513]/40 cursor-pointer">
                  Tarifs
                </button>
              </div>
            </div>

            <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="p-4">
                {isBox && (
                  <div className="mb-4 grid gap-3 sm:grid-cols-2">
                    <Field label="Impression">
                      <Seg
                        value={d.estimate.printing}
                        onChange={(v) => setEst({ printing: v })}
                        items={[
                          { value: "none", label: "Aucune" },
                          { value: "1c", label: "1 coul." },
                          { value: "2c", label: "2 coul." },
                          { value: "cmyk", label: "Quadri" },
                        ]}
                      />
                    </Field>
                    <Field label="Pelliculage">
                      <Seg
                        value={d.estimate.lamination}
                        onChange={(v) => setEst({ lamination: v })}
                        items={[
                          { value: "none", label: "Sans" },
                          { value: "mat", label: "Mat" },
                          { value: "soft", label: "Soft-touch" },
                        ]}
                      />
                    </Field>
                    <div className="sm:col-span-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                      <Toggle on={d.estimate.varnish} onChange={(v) => setEst({ varnish: v })} label="Vernis sélectif sur le logo" />
                      <Toggle on={d.estimate.tissue} onChange={(v) => setEst({ tissue: v })} label="Papier de soie marqué" />
                      <Toggle on={d.estimate.sticker} onChange={(v) => setEst({ sticker: v })} label="Sticker de fermeture" />
                      <Toggle on={d.estimate.card} onChange={(v) => setEst({ card: v })} label="Carte de remerciement" />
                      <Toggle on={d.estimate.insert} onChange={(v) => setEst({ insert: v })} label="Calage intérieur" />
                      <Toggle on={d.estimate.polybag} onChange={(v) => setEst({ polybag: v })} label="Sachets transparents" />
                    </div>
                  </div>
                )}
                <Field label={`Marge / imprévus · ${d.estimate.margin} %`}>
                  <input type="range" min={0} max={40} step={1} value={d.estimate.margin} onChange={(e) => setEst({ margin: Number(e.target.value) })} className="w-full accent-[#161513]" />
                </Field>
                <table className="mt-3 w-full text-[12.5px]">
                  <thead>
                    <tr className="text-left text-[10.5px] uppercase tracking-wide text-[#161513]/45">
                      <th className="py-1.5 font-semibold">Poste</th>
                      <th className="py-1.5 text-right font-semibold">Frais fixes</th>
                      <th className="py-1.5 text-right font-semibold">Par unité</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1ece3]">
                    {current.lines.map((l) => (
                      <tr key={l.label}>
                        <td className="py-2 pr-2">{l.label}</td>
                        <td className="py-2 text-right tabular-nums text-[#161513]/70">{l.oneTime ? mad(l.oneTime) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{l.perUnit ? mad(l.perUnit) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-[#efe9df] bg-[#faf8f5] p-4 lg:border-l lg:border-t-0">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/55">Prix selon la quantité</p>
                <ul className="space-y-1.5">
                  {(() => {
                    const max = Math.max(...quotes.map((q) => q.unitHt));
                    return quotes.map((q) => (
                      <li key={q.qty}>
                        <button type="button" onClick={() => setEst({ qty: q.qty })} className={`w-full rounded-lg px-2 py-1.5 text-left transition cursor-pointer ${q.qty === d.estimate.qty ? "bg-white shadow-sm ring-1 ring-[#161513]" : "hover:bg-white"}`}>
                          <span className="flex items-baseline justify-between text-[12px]">
                            <span className="font-semibold tabular-nums">{q.qty.toLocaleString("fr-FR")} ex.</span>
                            <span className="tabular-nums">
                              {mad(q.unitHt)} <span className="text-[10px] text-[#161513]/45">/u HT</span>
                            </span>
                          </span>
                          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#ece5d8]">
                            <span className="block h-full rounded-full bg-[#c5a059]" style={{ width: `${Math.max(4, (q.unitHt / max) * 100)}%` }} />
                          </span>
                          <span className="mt-0.5 block text-right text-[10.5px] tabular-nums text-[#161513]/50">Total {mad(q.ht)} HT</span>
                        </button>
                      </li>
                    ));
                  })()}
                </ul>
                <p className="mt-3 text-[10.5px] leading-relaxed text-[#161513]/50">
                  Délai indicatif {tariffs.leadDays}. Estimation calculée avec vos tarifs : à confirmer par le devis du cartonnier.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phrase library */}
      <Modal open={!!picker} onClose={() => setPicker(null)} title="Bibliothèque de phrases" eyebrow="Textes pensés pour le linge de maison" width="max-w-2xl">
        <div className="space-y-5">
          {MESSAGES.map((g) => (
            <div key={g.group}>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/50">{g.group}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      if (picker) setText(picker, m);
                      setPicker(null);
                    }}
                    className="rounded-xl border border-[#e5dfd5] bg-white px-3 py-2 text-left text-[12.5px] hover:border-[#c5a059] hover:bg-[#fbf6ec] cursor-pointer"
                    dir="auto"
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Demander des corrections"
        eyebrow="Validation du modèle"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejecting(false)} className="h-9 rounded-full border border-[#e5dfd5] px-4 text-xs font-semibold cursor-pointer">
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => {
                setRejecting(false);
                await save("REJECTED", rejectNote || "Corrections demandées");
                setRejectNote("");
              }}
              className="h-9 rounded-full bg-[#8a3b1c] px-4 text-xs font-semibold text-white cursor-pointer"
            >
              Renvoyer au créateur
            </button>
          </div>
        }
      >
        <Field label="Ce qu'il faut changer">
          <Textarea rows={4} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Ex. : agrandir le logo, passer en soft-touch, corriger le texte du dos…" />
        </Field>
      </Modal>
    </div>
  );
}
