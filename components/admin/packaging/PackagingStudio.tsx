"use client";

import { useMemo, useState } from "react";
import { useApi } from "../useApi";
import { Chips, Field, Input, Modal, SearchInput, send, useToast } from "../kit";
import { PageTitle, Skeleton } from "../ui";
import {
  CATEGORIES,
  DEFAULT_TARIFFS,
  KIND_META,
  STARTERS,
  STATUS_META,
  emptyDesign,
  normalizeDesign,
  normalizeTariffs,
  type Category,
  type Design,
  type Kind,
  type Status,
  type Tariffs,
} from "./brand";
import { Editor, type Meta } from "./Editor";
import { MiniBox } from "./MiniBox";
import type { Company } from "./Accessories";
import { estimate } from "./geometry";

// =============================================================================
// PACKAGING STUDIO — library of models (by personalisation), approval queue,
// starter models, and the 3D / 2D / estimate editor.
// =============================================================================

type Row = {
  id: string;
  name: string;
  kind: Kind;
  category: Category;
  status: Status;
  position: number;
  data: unknown;
  note: string | null;
  author: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
type Resp = { designs: Row[]; ready: boolean; tariffs: Partial<Tariffs> | null };

const DEFAULT_COMPANY: Company = {
  companyName: "Kansotex",
  legalName: "",
  address: "",
  city: "Marrakech",
  country: "Maroc",
  phone: "",
  email: "",
  website: "www.kansotex.com",
  ice: "",
  identifiantFiscal: "",
  rc: "",
  patente: "",
  tvaRate: "20",
};

const mad = (n: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: n < 100 ? 2 : 0, minimumFractionDigits: n < 100 ? 2 : 0 }).format(n || 0)} MAD`;

function StatusPill({ status }: { status: Status }) {
  const m = STATUS_META[status] || STATUS_META.DRAFT;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold" style={{ background: m.bg, color: m.text }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
      {m.label}
    </span>
  );
}

export function PackagingStudio() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi<Resp>("/api/admin/packaging");
  const settings = useApi<{ settings: Partial<Company> }>("/api/admin/settings");
  const company: Company = { ...DEFAULT_COMPANY, ...Object.fromEntries(Object.entries(settings.data?.settings || {}).filter(([, v]) => v !== "" && v != null)) } as Company;
  const tariffs = useMemo(() => normalizeTariffs(data?.tariffs), [data?.tariffs]);

  const [editing, setEditing] = useState<{ design: Design; meta: Meta } | null>(null);
  const [status, setStatus] = useState<"ALL" | Status>("ALL");
  const [kind, setKind] = useState<"ALL" | Kind>("ALL");
  const [q, setQ] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [tariffOpen, setTariffOpen] = useState(false);

  const designs = data?.designs || [];
  const reviewQueue = designs.filter((d) => d.status === "REVIEW");
  const filtered = designs.filter(
    (d) =>
      (status === "ALL" ? d.status !== "ARCHIVED" : d.status === status) &&
      (kind === "ALL" || d.kind === kind) &&
      (!q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()))
  );

  const openRow = (r: Row) =>
    setEditing({
      design: normalizeDesign(r.data),
      meta: { id: r.id, name: r.name, category: r.category, status: r.status, note: r.note, approvedBy: r.approvedBy, approvedAt: r.approvedAt, author: r.author, updatedAt: r.updatedAt },
    });
  const openNew = (design: Design, name: string, category: Category) => {
    setNewOpen(false);
    setEditing({ design, meta: { id: null, name, category, status: "DRAFT", note: null, approvedBy: null, approvedAt: null, author: null } });
  };

  const patch = async (body: Record<string, unknown>, okText: string) => {
    const res = await send<{ design: Row }>("/api/admin/packaging", "PATCH", body);
    if (!res.success) return toast(res.error || "Action impossible", "error");
    toast(okText);
    if (res.design) setData((d) => (d ? { ...d, designs: d.designs.map((x) => (x.id === res.design.id ? { ...x, ...res.design } : x)) } : d));
    else reload();
  };

  const duplicate = async (r: Row) => {
    const res = await send<{ design: Row }>("/api/admin/packaging", "POST", { name: `${r.name} (copie)`, kind: r.kind, category: r.category, data: r.data });
    if (!res.success) return toast(res.error || "Duplication impossible", "error");
    toast("Design dupliqué");
    reload();
  };

  const remove = async (r: Row) => {
    if (!window.confirm(`Supprimer définitivement « ${r.name} » ?`)) return;
    try {
      const res = await fetch(`/api/admin/packaging?id=${encodeURIComponent(r.id)}`, { method: "DELETE" });
      const j = await res.json();
      if (!j.success) throw new Error(j.error);
      toast("Design supprimé");
      setData((d) => (d ? { ...d, designs: d.designs.filter((x) => x.id !== r.id) } : d));
    } catch (e) {
      toast((e as Error).message || "Suppression impossible", "error");
    }
  };

  const move = async (r: Row, dir: -1 | 1) => {
    const list = designs.filter((d) => d.category === r.category).sort((a, b) => a.position - b.position);
    const i = list.findIndex((x) => x.id === r.id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const ids = list.map((x) => x.id);
    setData((d) => (d ? { ...d, designs: d.designs.map((x) => (ids.includes(x.id) ? { ...x, position: ids.indexOf(x.id) + 1 } : x)) } : d));
    const res = await send("/api/admin/packaging", "PATCH", { reorder: ids });
    if (!res.success) toast(res.error || "Ordre non enregistré", "error");
  };

  // ---------------------------------------------------------------------------
  if (editing) {
    return (
      <>
        <Editor
          key={editing.meta.id || "new"}
          initial={editing.design}
          meta={editing.meta}
          tariffs={tariffs}
          company={company}
          onBack={() => {
            setEditing(null);
            reload();
          }}
          onSaved={(meta, design) => setEditing({ meta, design })}
          onEditTariffs={() => setTariffOpen(true)}
        />
        <TariffsModal open={tariffOpen} onClose={() => setTariffOpen(false)} tariffs={tariffs} onSaved={(t) => setData((d) => (d ? { ...d, tariffs: t } : d))} />
      </>
    );
  }

  const counts: Record<string, number> = { ALL: designs.filter((d) => d.status !== "ARCHIVED").length };
  for (const d of designs) counts[d.status] = (counts[d.status] || 0) + 1;

  return (
    <div className="space-y-5">
      <PageTitle title="Packaging studio" eyebrow="Cartons, stickers, étiquettes · 3D, plan de découpe & devis">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTariffOpen(true)} className="h-9 rounded-full border border-[#e5dfd5] bg-white px-4 text-xs font-semibold hover:border-[#161513]/40 cursor-pointer">
            Tarifs de production
          </button>
          <button type="button" onClick={() => setNewOpen(true)} className="h-9 rounded-full bg-[#161513] px-4 text-xs font-semibold text-[#faf8f5] hover:bg-black cursor-pointer">
            + Nouveau design
          </button>
        </div>
      </PageTitle>

      {data && !data.ready && (
        <div className="rounded-2xl border border-[#c5a059]/40 bg-[#fbf6ec] px-4 py-3 text-[12.5px] text-[#7a5a1c]">
          La table des designs n&apos;existe pas encore en base. Lancez <code className="rounded bg-white px-1.5 py-0.5">npx prisma db update</code> puis rechargez : en attendant vous pouvez concevoir et exporter, mais pas enregistrer.
        </div>
      )}

      {/* Approval queue */}
      {reviewQueue.length > 0 && (
        <div className="rounded-2xl border border-[#c5a059]/45 bg-[#161513] p-4 text-[#faf8f5]">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c5a059]">À valider · {reviewQueue.length}</p>
            <p className="text-[11px] text-[#faf8f5]/55">Les modèles approuvés deviennent les références de l&apos;atelier</p>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {reviewQueue.map((r) => (
              <div key={r.id} className="w-[250px] shrink-0 rounded-xl bg-white/[0.06] p-2.5">
                <button type="button" onClick={() => openRow(r)} className="block h-28 w-full overflow-hidden rounded-lg bg-[#f4efe6] cursor-pointer">
                  <MiniBox d={normalizeDesign(r.data)} size={110} company={company} />
                </button>
                <p className="mt-2 truncate text-[12.5px] font-semibold">{r.name}</p>
                <p className="truncate text-[11px] text-[#faf8f5]/55">
                  {CATEGORIES.find((c) => c.id === r.category)?.label} · par {r.author || "—"}
                </p>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" onClick={() => patch({ id: r.id, status: "APPROVED" }, "Modèle approuvé")} className="h-8 flex-1 rounded-full bg-[#c5a059] text-[11.5px] font-semibold text-[#161513] cursor-pointer">
                    ✓ Approuver
                  </button>
                  <button type="button" onClick={() => openRow(r)} className="h-8 rounded-full border border-white/20 px-3 text-[11.5px] cursor-pointer">
                    Voir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips
          value={status}
          onChange={setStatus}
          items={[
            { value: "ALL", label: "Tous", count: counts.ALL || 0 },
            { value: "APPROVED", label: "Approuvés", count: counts.APPROVED || 0 },
            { value: "REVIEW", label: "En validation", count: counts.REVIEW || 0 },
            { value: "DRAFT", label: "Brouillons", count: counts.DRAFT || 0 },
            { value: "REJECTED", label: "À revoir", count: counts.REJECTED || 0 },
            { value: "ARCHIVED", label: "Archivés", count: counts.ARCHIVED || 0 },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select value={kind} onChange={(e) => setKind(e.target.value as "ALL" | Kind)} className="h-10 rounded-full border border-[#e5dfd5] bg-white px-4 text-[12.5px] outline-none cursor-pointer" aria-label="Type">
            <option value="ALL">Tous les types</option>
            {(Object.keys(KIND_META) as Kind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_META[k].label}
              </option>
            ))}
          </select>
          <SearchInput value={q} onChange={setQ} placeholder="Rechercher un design…" />
        </div>
      </div>

      {error && <p className="rounded-xl bg-[#fbeeeb] px-4 py-3 text-sm text-[#8a3b1c]">{error}</p>}
      {!data && loading && <Skeleton className="h-[420px]" />}

      {/* Starters when the library is empty */}
      {data && designs.length === 0 && (
        <div className="rounded-2xl border border-[#e5dfd5] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c5a059]">Pour commencer</p>
          <h3 className="mt-1 text-lg font-bold">Partir d&apos;un modèle Kansotex</h3>
          <p className="mt-1 max-w-2xl text-[13px] text-[#161513]/60">
            Le premier modèle reproduit votre carton actuel (caisse kraft à rabats, croisillons, linge en sachets). Les suivants montrent les évolutions possibles, du marquage simple au coffret premium.
          </p>
          <StarterGrid company={company} tariffs={tariffs} onPick={openNew} />
        </div>
      )}

      {/* Library by personalisation */}
      {data &&
        designs.length > 0 &&
        CATEGORIES.map((cat) => {
          const rows = filtered.filter((r) => r.category === cat.id).sort((a, b) => a.position - b.position);
          if (!rows.length) return null;
          return (
            <section key={cat.id} className="space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-bold">{cat.label}</h3>
                  <p className="text-[12px] text-[#161513]/50">{cat.hint}</p>
                </div>
                <span className="text-[11px] tabular-nums text-[#161513]/45">
                  {rows.length} modèle{rows.length > 1 ? "s" : ""}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {rows.map((r, idx) => {
                  const d = normalizeDesign(r.data);
                  const qte = estimate(d, tariffs, d.estimate.qty, Number(company.tvaRate) || 20);
                  return (
                    <article key={r.id} className="group overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white transition hover:shadow-[0_18px_40px_-24px_rgba(22,21,19,0.45)]">
                      <button type="button" onClick={() => openRow(r)} className="relative block h-44 w-full cursor-pointer" style={{ background: "radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f4efe6 60%, #e9e1d3 100%)" }}>
                        <MiniBox d={d} size={150} company={company} />
                        <span className="absolute left-3 top-3">
                          <StatusPill status={r.status} />
                        </span>
                        <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] font-semibold">{KIND_META[r.kind]?.short}</span>
                      </button>
                      <div className="p-3.5">
                        <p className="truncate text-[13.5px] font-semibold">{r.name}</p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#161513]/50">
                          {r.kind === "box" ? `${d.box.L}×${d.box.W}×${d.box.H} mm · ` : ""}
                          {mad(qte.unitHt)} HT/u · {d.estimate.qty.toLocaleString("fr-FR")} ex.
                        </p>
                        {r.status === "APPROVED" && r.approvedBy && <p className="mt-0.5 truncate text-[11px] text-[#235334]">✓ Validé par {r.approvedBy}</p>}
                        {r.status === "REJECTED" && r.note && <p className="mt-0.5 line-clamp-2 text-[11px] text-[#8a3b1c]">{r.note}</p>}
                        <div className="mt-3 flex items-center gap-1.5">
                          <button type="button" onClick={() => openRow(r)} className="h-8 flex-1 rounded-full bg-[#161513] text-[11.5px] font-semibold text-[#faf8f5] hover:bg-black cursor-pointer">
                            Ouvrir
                          </button>
                          {r.status === "REVIEW" && (
                            <button type="button" onClick={() => patch({ id: r.id, status: "APPROVED" }, "Modèle approuvé")} className="h-8 rounded-full bg-[#c5a059] px-3 text-[11.5px] font-semibold text-[#161513] cursor-pointer" title="Approuver">
                              ✓
                            </button>
                          )}
                          <button type="button" disabled={idx === 0} onClick={() => move(r, -1)} className="h-8 w-8 rounded-full border border-[#e5dfd5] text-[12px] disabled:opacity-30 cursor-pointer" title="Monter" aria-label="Monter">
                            ↑
                          </button>
                          <button type="button" disabled={idx === rows.length - 1} onClick={() => move(r, 1)} className="h-8 w-8 rounded-full border border-[#e5dfd5] text-[12px] disabled:opacity-30 cursor-pointer" title="Descendre" aria-label="Descendre">
                            ↓
                          </button>
                          <details className="relative">
                            <summary className="flex h-8 w-8 list-none items-center justify-center rounded-full border border-[#e5dfd5] text-[14px] cursor-pointer" aria-label="Plus d'actions">
                              ⋯
                            </summary>
                            <div className="absolute bottom-10 right-0 z-10 w-44 overflow-hidden rounded-xl border border-[#e5dfd5] bg-white py-1 text-[12.5px] shadow-xl">
                              <button type="button" onClick={() => duplicate(r)} className="block w-full px-3 py-2 text-left hover:bg-[#faf8f5] cursor-pointer">
                                Dupliquer
                              </button>
                              {r.status !== "ARCHIVED" ? (
                                <button type="button" onClick={() => patch({ id: r.id, status: "ARCHIVED" }, "Design archivé")} className="block w-full px-3 py-2 text-left hover:bg-[#faf8f5] cursor-pointer">
                                  Archiver
                                </button>
                              ) : (
                                <button type="button" onClick={() => patch({ id: r.id, status: "DRAFT" }, "Design restauré")} className="block w-full px-3 py-2 text-left hover:bg-[#faf8f5] cursor-pointer">
                                  Restaurer
                                </button>
                              )}
                              <button type="button" onClick={() => remove(r)} className="block w-full px-3 py-2 text-left text-[#a3402a] hover:bg-[#fbeeeb] cursor-pointer">
                                Supprimer
                              </button>
                            </div>
                          </details>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

      {data && designs.length > 0 && (
        <details className="group rounded-2xl border border-[#e5dfd5] bg-white p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c5a059]">Exemples</span>
              <span className="block text-[15px] font-bold">Modèles Kansotex à personnaliser</span>
              <span className="block text-[12px] text-[#161513]/50">Du carton kraft actuel au coffret premium, avec stickers, étiquettes, tickets et cartes</span>
            </span>
            <span className="text-[#161513]/40 transition group-open:rotate-180">⌄</span>
          </summary>
          <StarterGrid company={company} tariffs={tariffs} onPick={openNew} />
        </details>
      )}

      {data && designs.length > 0 && filtered.length === 0 && <p className="rounded-xl border border-dashed border-[#e5dfd5] px-4 py-10 text-center text-sm text-[#161513]/50">Aucun design ne correspond à ces filtres.</p>}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Nouveau design" eyebrow="Partir d'un modèle ou d'une page blanche" width="max-w-5xl">
        <StarterGrid company={company} tariffs={tariffs} onPick={openNew} />
        <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/50">Page blanche</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(KIND_META) as Kind[]).map((k) => (
            <button key={k} type="button" onClick={() => openNew(emptyDesign(k), `Nouveau ${KIND_META[k].short.toLowerCase()}`, k === "box" ? "ecommerce" : "accessories")} className="h-9 rounded-full border border-[#e5dfd5] px-4 text-xs font-semibold hover:border-[#161513]/40 cursor-pointer">
              {KIND_META[k].label}
            </button>
          ))}
        </div>
      </Modal>

      <TariffsModal open={tariffOpen} onClose={() => setTariffOpen(false)} tariffs={tariffs} onSaved={(t) => setData((d) => (d ? { ...d, tariffs: t } : d))} />
    </div>
  );
}

function StarterGrid({ company, tariffs, onPick }: { company: Company; tariffs: Tariffs; onPick: (d: Design, name: string, c: Category) => void }) {
  const [filter, setFilter] = useState<"ALL" | "SIMPLE" | Category>("ALL");
  const list = STARTERS.filter((s) => filter === "ALL" || (filter === "SIMPLE" ? s.simple : s.category === filter));
  return (
    <div className="mt-4">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {[{ id: "ALL", label: `Tous · ${STARTERS.length}` }, { id: "SIMPLE", label: `Simples · ${STARTERS.filter((s) => s.simple).length}` }, ...CATEGORIES.map((c) => ({ id: c.id, label: `${c.label} · ${STARTERS.filter((s) => s.category === c.id).length}` }))].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as "ALL" | "SIMPLE" | Category)}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition cursor-pointer ${filter === f.id ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:border-[#161513]/30"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((s) => {
        const d = s.build();
        const qte = estimate(d, tariffs, d.estimate.qty, Number(company.tvaRate) || 20);
        return (
          <button key={s.name} type="button" onClick={() => onPick(d, s.name, s.category)} className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white text-left transition hover:border-[#161513]/40 hover:shadow-lg cursor-pointer">
            <span className="block h-40" style={{ background: "radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f4efe6 60%, #e9e1d3 100%)" }}>
              <MiniBox d={d} size={140} company={company} />
            </span>
            <span className="block p-3">
              <span className="block truncate text-[13px] font-semibold">{s.name}</span>
              <span className="block truncate text-[11.5px] text-[#161513]/50">
                {CATEGORIES.find((c) => c.id === s.category)?.label} · ≈ {mad(qte.unitHt)} HT/u
              </span>
            </span>
          </button>
        );
      })}
    </div>
    </div>
  );
}

const num = (v: string) => Math.max(0, Number(String(v).replace(",", ".")) || 0);
function F({ label, value, onChange, unit }: { label: string; value: number; onChange: (n: number) => void; unit: string }) {
  return (
    <Field label={label}>
      <div className="relative">
        <Input defaultValue={value} inputMode="decimal" onBlur={(e) => onChange(num(e.target.value))} className="pr-16 tabular-nums" />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10.5px] text-[#161513]/40">{unit}</span>
      </div>
    </Field>
  );
}

function TariffsModal({ open, onClose, tariffs, onSaved }: { open: boolean; onClose: () => void; tariffs: Tariffs; onSaved: (t: Tariffs) => void }) {
  const toast = useToast();
  const [t, setT] = useState<Tariffs>(tariffs);
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(open);
  if (open !== seen) {
    setSeen(open);
    if (open) setT(tariffs);
  }
  const save = async () => {
    setBusy(true);
    const res = await send("/api/admin/packaging", "PATCH", { tariffs: t });
    setBusy(false);
    if (!res.success) return toast(res.error || "Enregistrement impossible", "error");
    onSaved(t);
    toast("Tarifs enregistrés");
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tarifs de production"
      eyebrow="Prix fournisseurs utilisés par les estimations (MAD HT)"
      width="max-w-3xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setT(DEFAULT_TARIFFS)} className="text-[12px] font-semibold text-[#161513]/60 hover:underline cursor-pointer">
            Valeurs par défaut
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-9 rounded-full border border-[#e5dfd5] px-4 text-xs font-semibold cursor-pointer">
              Annuler
            </button>
            <button type="button" disabled={busy} onClick={save} className="h-9 rounded-full bg-[#161513] px-4 text-xs font-semibold text-[#faf8f5] disabled:opacity-50 cursor-pointer">
              {busy ? "…" : "Enregistrer"}
            </button>
          </div>
        </div>
      }
    >
      <div key={JSON.stringify(t)} className="space-y-5">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/50">Carton (par m² de feuille)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(t.board) as (keyof Tariffs["board"])[]).map((b) => (
              <F key={b} label={b} value={t.board[b]} unit="MAD/m²" onChange={(n) => setT({ ...t, board: { ...t.board, [b]: n } })} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/50">Impression & finitions</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <F label="1 couleur" value={t.printPerM2["1c"]} unit="MAD/m²" onChange={(n) => setT({ ...t, printPerM2: { ...t.printPerM2, "1c": n } })} />
            <F label="2 couleurs" value={t.printPerM2["2c"]} unit="MAD/m²" onChange={(n) => setT({ ...t, printPerM2: { ...t.printPerM2, "2c": n } })} />
            <F label="Quadrichromie" value={t.printPerM2.cmyk} unit="MAD/m²" onChange={(n) => setT({ ...t, printPerM2: { ...t.printPerM2, cmyk: n } })} />
            <F label="Calage par couleur" value={t.printSetupPerColor} unit="MAD" onChange={(n) => setT({ ...t, printSetupPerColor: n })} />
            <F label="Pelliculage mat" value={t.lamination.mat} unit="MAD/m²" onChange={(n) => setT({ ...t, lamination: { ...t.lamination, mat: n } })} />
            <F label="Soft-touch" value={t.lamination.soft} unit="MAD/m²" onChange={(n) => setT({ ...t, lamination: { ...t.lamination, soft: n } })} />
            <F label="Cliché dorure" value={t.foilPlate} unit="MAD" onChange={(n) => setT({ ...t, foilPlate: n })} />
            <F label="Dorure / unité" value={t.foilPerUnit} unit="MAD" onChange={(n) => setT({ ...t, foilPerUnit: n })} />
            <F label="Vernis sélectif (calage)" value={t.varnishSetup} unit="MAD" onChange={(n) => setT({ ...t, varnishSetup: n })} />
          </div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161513]/50">Façonnage & accessoires</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <F label="Forme de découpe (base)" value={t.dieTool} unit="MAD" onChange={(n) => setT({ ...t, dieTool: n })} />
            <F label="Forme · par m de coupe" value={t.dieToolPerMeter} unit="MAD/m" onChange={(n) => setT({ ...t, dieToolPerMeter: n })} />
            <F label="Façonnage / unité" value={t.converting} unit="MAD" onChange={(n) => setT({ ...t, converting: n })} />
            <F label="Habillage coffret / u" value={t.rigidWrap} unit="MAD" onChange={(n) => setT({ ...t, rigidWrap: n })} />
            <F label="Croisillons · encochage" value={t.dividerSlotting} unit="MAD/jeu" onChange={(n) => setT({ ...t, dividerSlotting: n })} />
            <F label="Adhésif kraft / carton" value={t.tapeKraft} unit="MAD" onChange={(n) => setT({ ...t, tapeKraft: n })} />
            <F label="Adhésif imprimé / carton" value={t.tapeBranded} unit="MAD" onChange={(n) => setT({ ...t, tapeBranded: n })} />
            <F label="Cliché adhésif imprimé" value={t.tapeBrandedSetup} unit="MAD" onChange={(n) => setT({ ...t, tapeBrandedSetup: n })} />
            <F label="Sachets / carton" value={t.polybag} unit="MAD" onChange={(n) => setT({ ...t, polybag: n })} />
            <F label="Papier de soie" value={t.tissue} unit="MAD" onChange={(n) => setT({ ...t, tissue: n })} />
            <F label="Sticker" value={t.sticker} unit="MAD" onChange={(n) => setT({ ...t, sticker: n })} />
            <F label="Carte merci" value={t.card} unit="MAD" onChange={(n) => setT({ ...t, card: n })} />
            <F label="Calage intérieur" value={t.insert} unit="MAD" onChange={(n) => setT({ ...t, insert: n })} />
            <F label="Gâche" value={t.waste} unit="%" onChange={(n) => setT({ ...t, waste: n })} />
          </div>
        </div>
        <Field label="Délai indicatif">
          <Input defaultValue={t.leadDays} onBlur={(e) => setT({ ...t, leadDays: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
