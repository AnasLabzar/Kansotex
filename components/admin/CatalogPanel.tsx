"use client";

import { useMemo, useState } from "react";
import { useApi } from "./useApi";
import { Button, Empty, fmt, PageTitle, Skeleton } from "./ui";
import { Badge, Chips, Drawer, Field, Input, Modal, rowCls, SearchInput, Select, send, Stat, Table, tdCls, Textarea, useMoney, useToast } from "./kit";

export type CatVariant = {
  id: string;
  productId: string;
  sku: string;
  colorNameFr: string | null;
  colorHex: string | null;
  size: string | null;
  stockLevel: number;
  lots: { id: string; lotNumber: string; stockLength: number; isExhausted: boolean }[];
};
export type CatProduct = {
  id: string;
  slug: string;
  nameFr: string;
  nameEn: string | null;
  descriptionFr: string | null;
  type: string;
  isActive: boolean;
  basePrice: number;
  image: string | null;
  categoryId: string;
  categoryName: string;
  composition: string | null;
  laize: number | null;
  weight: number | null;
  martindale: number | null;
  variants: CatVariant[];
  stock: number;
  unit: "m" | "u";
};
export type CatCategory = { id: string; slug: string; nameFr: string; nameEn: string | null; descriptionFr: string | null; productCount: number };
type Catalog = { products: CatProduct[]; categories: CatCategory[] };

export const TYPE_LABEL: Record<string, string> = {
  FABRIC_BY_METER: "Tissu au mètre",
  FINISHED_GOOD: "Produit fini",
  SAMPLE: "Échantillon",
};

export function ProductThumb({ src, alt, size = 44 }: { src: string | null; alt: string; size?: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-xl bg-[#efe9df] ring-1 ring-[#e5dfd5]" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />}
    </span>
  );
}

export function CatalogPanel() {
  const { data, loading, error, reload } = useApi<Catalog>("/api/admin/catalog");
  const { fmt: money } = useMoney();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [open, setOpen] = useState<CatProduct | null>(null);
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => {
    const n = q.toLowerCase();
    return (data?.products || []).filter(
      (p) =>
        (cat === "ALL" || p.categoryId === cat) &&
        (type === "ALL" || (type === "HIDDEN" ? !p.isActive : p.type === type)) &&
        (!n || [p.nameFr, p.slug, p.composition, ...p.variants.map((v) => v.sku)].some((f) => f && f.toLowerCase().includes(n)))
    );
  }, [data, q, cat, type]);

  const products = data?.products || [];
  const fresh = open ? products.find((p) => p.id === open.id) || open : null;

  return (
    <div className="space-y-5">
      <PageTitle title="Catalogue" eyebrow="Produits & tissus">
        <Button variant="primary" onClick={() => setCreating(true)}>
          + Nouveau produit
        </Button>
      </PageTitle>

      {error && !data && <Empty title="Catalogue indisponible">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[420px]" />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Références" value={fmt(products.length)} hint={`${products.filter((p) => p.isActive).length} en ligne`} />
            <Stat label="Tissus au mètre" value={fmt(products.filter((p) => p.type === "FABRIC_BY_METER").length)} hint="vendus à la coupe" />
            <Stat label="Produits finis" value={fmt(products.filter((p) => p.type === "FINISHED_GOOD").length)} hint="linge & confection" />
            <Stat label="Collections" value={fmt(data.categories.length)} hint="univers du site" />
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Chips
              value={type}
              onChange={setType}
              items={[
                { value: "ALL", label: "Tous", count: products.length },
                { value: "FABRIC_BY_METER", label: "Tissus", count: products.filter((p) => p.type === "FABRIC_BY_METER").length },
                { value: "FINISHED_GOOD", label: "Produits finis", count: products.filter((p) => p.type === "FINISHED_GOOD").length },
                { value: "SAMPLE", label: "Échantillons", count: products.filter((p) => p.type === "SAMPLE").length },
                { value: "HIDDEN", label: "Masqués", count: products.filter((p) => !p.isActive).length },
              ]}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={cat}
                onChange={(e) => setCat(e.target.value)}
                options={[{ value: "ALL", label: "Toutes les collections" }, ...data.categories.map((c) => ({ value: c.id, label: c.nameFr }))]}
                className="h-10 !rounded-full !py-0 sm:w-56"
              />
              <SearchInput value={q} onChange={setQ} placeholder="Nom, SKU, composition…" />
            </div>
          </div>

          {list.length === 0 ? (
            <Empty title="Aucun produit">Modifiez les filtres ou créez une nouvelle référence.</Empty>
          ) : (
            <Table head={["Produit", "Collection", "Type", { label: "Prix public", align: "right" }, { label: "Stock", align: "right" }, "Statut"]} minWidth={860}>
              {list.map((p) => (
                <tr key={p.id} className={`${rowCls} cursor-pointer`} onClick={() => setOpen(p)}>
                  <td className={tdCls}>
                    <div className="flex items-center gap-3">
                      <ProductThumb src={p.image} alt={p.nameFr} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#161513]">{p.nameFr}</p>
                        <p className="truncate text-[11px] text-[#161513]/45">
                          {p.variants.length} variante{p.variants.length > 1 ? "s" : ""} · {p.composition || p.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={`${tdCls} text-[#161513]/70`}>{p.categoryName}</td>
                  <td className={tdCls}>
                    <Badge tone={p.type === "FABRIC_BY_METER" ? "gold" : p.type === "SAMPLE" ? "violet" : "neutral"}>{TYPE_LABEL[p.type] || p.type}</Badge>
                  </td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                    {money(p.basePrice)}
                    {p.unit === "m" && <span className="text-[11px] font-normal text-[#161513]/40"> /m</span>}
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>
                    {fmt(p.stock, p.stock % 1 ? 1 : 0)} <span className="text-[11px] text-[#161513]/40">{p.unit === "m" ? "m" : "u."}</span>
                  </td>
                  <td className={tdCls}>{p.isActive ? <Badge tone="green">En ligne</Badge> : <Badge>Masqué</Badge>}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}

      <ProductDrawer product={fresh} categories={data?.categories || []} onClose={() => setOpen(null)} onSaved={reload} />
      <NewProductModal open={creating} categories={data?.categories || []} onClose={() => setCreating(false)} onCreated={reload} />
    </div>
  );
}

function ProductDrawer({ product, categories, onClose, onSaved }: { product: CatProduct | null; categories: CatCategory[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { fmt: money } = useMoney();
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [variantOpen, setVariantOpen] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);

  if (product && product.id !== lastId) {
    setLastId(product.id);
    setForm({
      nameFr: product.nameFr,
      nameEn: product.nameEn || "",
      descriptionFr: product.descriptionFr || "",
      basePrice: String(product.basePrice),
      categoryId: product.categoryId,
      type: product.type,
      image: product.image || "",
      composition: product.composition || "",
      laize: product.laize == null ? "" : String(product.laize),
      weight: product.weight == null ? "" : String(product.weight),
      martindale: product.martindale == null ? "" : String(product.martindale),
    });
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (extra?: Record<string, unknown>) => {
    if (!product) return;
    setBusy(true);
    const r = await send("/api/admin/catalog", "POST", { action: "update_product", id: product.id, ...(extra || form) });
    setBusy(false);
    if (r.success) {
      toast(extra ? "Visibilité mise à jour" : "Fiche produit enregistrée");
      onSaved();
    } else toast(r.error || "Erreur", "error");
  };

  return (
    <Drawer
      open={!!product}
      onClose={onClose}
      eyebrow={product ? TYPE_LABEL[product.type] : ""}
      title={product?.nameFr}
      actions={
        product && (
          <Button onClick={() => save({ isActive: !product.isActive })} disabled={busy}>
            {product.isActive ? "Masquer" : "Publier"}
          </Button>
        )
      }
      footer={
        <>
          {product && (
            <Button href={`/fr/products/${product.slug}`} className="mr-auto">
              Voir sur le site ↗
            </Button>
          )}
          <Button onClick={onClose}>Fermer</Button>
          <Button variant="primary" onClick={() => save()} disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </>
      }
    >
      {product && (
        <>
          <div className="flex gap-4 rounded-2xl border border-[#e5dfd5] bg-white p-4">
            <ProductThumb src={form.image || product.image} alt={product.nameFr} size={84} />
            <div className="min-w-0 space-y-1 text-[12px] text-[#161513]/60">
              <p>
                <span className="font-semibold text-[#161513]">{money(product.basePrice)}</span> prix public TTC{product.unit === "m" ? " / mètre" : ""}
              </p>
              <p>
                Stock total : <b className="text-[#161513]">{fmt(product.stock, 1)} {product.unit === "m" ? "m" : "u."}</b>
              </p>
              <p className="truncate">/{product.slug}</p>
              <div className="pt-1">{product.isActive ? <Badge tone="green">En ligne</Badge> : <Badge>Masqué du site</Badge>}</div>
            </div>
          </div>

          <section className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Informations</h3>
            <Field label="Nom (FR)">
              <Input value={form.nameFr || ""} onChange={set("nameFr")} />
            </Field>
            <Field label="Nom (EN)">
              <Input value={form.nameEn || ""} onChange={set("nameEn")} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Collection">
                <Select value={form.categoryId} onChange={set("categoryId")} options={categories.map((c) => ({ value: c.id, label: c.nameFr }))} />
              </Field>
              <Field label="Type">
                <Select value={form.type} onChange={set("type")} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
              </Field>
            </div>
            <Field label="Prix public TTC (EUR)" hint="Base de calcul des prix pro (remise par compte).">
              <Input type="number" min="0" step="0.01" value={form.basePrice || ""} onChange={set("basePrice")} />
            </Field>
            <Field label="Description">
              <Textarea rows={4} value={form.descriptionFr || ""} onChange={set("descriptionFr")} />
            </Field>
            <Field label="Image principale (URL)">
              <Input value={form.image || ""} onChange={set("image")} placeholder="/gallery/…" />
            </Field>
          </section>

          <section className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Fiche technique</h3>
            <Field label="Composition">
              <Input value={form.composition || ""} onChange={set("composition")} placeholder="100 % lin lavé" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Laize (cm)">
                <Input type="number" value={form.laize || ""} onChange={set("laize")} />
              </Field>
              <Field label="Poids (g/m²)">
                <Input type="number" value={form.weight || ""} onChange={set("weight")} />
              </Field>
              <Field label="Martindale">
                <Input type="number" value={form.martindale || ""} onChange={set("martindale")} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a059]">Variantes & stock</h3>
              <button type="button" onClick={() => setVariantOpen(true)} className="text-xs font-semibold text-[#161513] underline underline-offset-4 cursor-pointer">
                + Ajouter
              </button>
            </div>
            <ul className="divide-y divide-[#efe9df] overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
              {product.variants.length === 0 && <li className="px-4 py-5 text-center text-xs text-[#161513]/45">Aucune variante.</li>}
              {product.variants.map((v) => (
                <li key={v.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="h-5 w-5 shrink-0 rounded-full ring-1 ring-[#e5dfd5]" style={{ background: v.colorHex || "#efe9df" }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{[v.colorNameFr, v.size].filter(Boolean).join(" · ") || "Standard"}</span>
                    <span className="block font-mono text-[10px] text-[#161513]/45">{v.sku}</span>
                  </span>
                  <span className="text-right text-[13px] font-semibold tabular-nums">
                    {fmt(v.stockLevel, v.stockLevel % 1 ? 1 : 0)} <span className="text-[10px] font-normal text-[#161513]/40">{product.unit === "m" ? "m" : "u."}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[#161513]/45">Les entrées et ajustements de stock se font dans Atelier & stock › Stocks, pour garder l&apos;historique.</p>
          </section>
        </>
      )}
      <VariantModal open={variantOpen} productId={product?.id || ""} onClose={() => setVariantOpen(false)} onCreated={onSaved} />
    </Drawer>
  );
}

function VariantModal({ open, productId, onClose, onCreated }: { open: boolean; productId: string; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ sku: "", colorNameFr: "", colorHex: "#d9cbb3", size: "" });
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const r = await send("/api/admin/catalog", "POST", { action: "create_variant", productId, ...f });
    setBusy(false);
    if (r.success) {
      toast("Variante ajoutée");
      setF({ sku: "", colorNameFr: "", colorHex: "#d9cbb3", size: "" });
      onCreated();
      onClose();
    } else toast(r.error || "Erreur", "error");
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Catalogue"
      title="Nouvelle variante"
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={busy || !f.sku}>
            Ajouter
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="SKU">
          <Input value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} placeholder="LIT-PERC-BLC-240" />
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <Field label="Couleur">
            <Input value={f.colorNameFr} onChange={(e) => setF({ ...f, colorNameFr: e.target.value })} placeholder="Blanc pur" />
          </Field>
          <Field label="Teinte">
            <input type="color" value={f.colorHex} onChange={(e) => setF({ ...f, colorHex: e.target.value })} className="h-[42px] w-14 cursor-pointer rounded-xl border border-[#e5dfd5] bg-white p-1" />
          </Field>
        </div>
        <Field label="Taille / format">
          <Input value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} placeholder="240×260 cm" />
        </Field>
      </div>
    </Modal>
  );
}

function NewProductModal({ open, categories, onClose, onCreated }: { open: boolean; categories: CatCategory[]; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const empty = { nameFr: "", categoryId: "", type: "FABRIC_BY_METER", basePrice: "", composition: "", laize: "", sku: "", colorNameFr: "", image: "" };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async () => {
    setBusy(true);
    const r = await send("/api/admin/catalog", "POST", { action: "create_product", ...f, categoryId: f.categoryId || categories[0]?.id, isActive: false });
    setBusy(false);
    if (r.success) {
      toast("Produit créé (masqué jusqu'à publication)");
      setF(empty);
      onCreated();
      onClose();
    } else toast(r.error || "Erreur", "error");
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Catalogue"
      title="Nouvelle référence"
      width="max-w-xl"
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={busy || !f.nameFr}>
            {busy ? "Création…" : "Créer la référence"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nom" className="sm:col-span-2">
          <Input value={f.nameFr} onChange={set("nameFr")} placeholder="Lin lavé Atlas" autoFocus />
        </Field>
        <Field label="Collection">
          <Select value={f.categoryId || categories[0]?.id || ""} onChange={set("categoryId")} options={categories.map((c) => ({ value: c.id, label: c.nameFr }))} />
        </Field>
        <Field label="Type">
          <Select value={f.type} onChange={set("type")} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field label="Prix public TTC (EUR)">
          <Input type="number" min="0" step="0.01" value={f.basePrice} onChange={set("basePrice")} />
        </Field>
        <Field label="Composition">
          <Input value={f.composition} onChange={set("composition")} placeholder="100 % lin" />
        </Field>
        <Field label="SKU de la 1re variante" hint="Généré si vide.">
          <Input value={f.sku} onChange={set("sku")} />
        </Field>
        <Field label="Couleur">
          <Input value={f.colorNameFr} onChange={set("colorNameFr")} placeholder="Naturel" />
        </Field>
        {f.type === "FABRIC_BY_METER" && (
          <Field label="Laize (cm)">
            <Input type="number" value={f.laize} onChange={set("laize")} placeholder="280" />
          </Field>
        )}
        <Field label="Image (URL)" className={f.type === "FABRIC_BY_METER" ? "" : "sm:col-span-2"}>
          <Input value={f.image} onChange={set("image")} placeholder="/gallery/…" />
        </Field>
      </div>
      <p className="mt-4 text-[11px] text-[#161513]/45">La référence est créée masquée, avec un stock à zéro : réceptionnez le stock puis publiez-la.</p>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Collections (categories)
// ---------------------------------------------------------------------------

export function CollectionsPanel() {
  const { data, loading, error, reload } = useApi<Catalog>("/api/admin/catalog");
  const [edit, setEdit] = useState<Partial<CatCategory> | null>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    const r = await send("/api/admin/catalog", "POST", { action: "save_category", ...edit });
    setBusy(false);
    if (r.success) {
      toast(edit.id ? "Collection mise à jour" : "Collection créée");
      setEdit(null);
      reload();
    } else toast(r.error || "Erreur", "error");
  };

  return (
    <div className="space-y-5">
      <PageTitle title="Collections" eyebrow="Univers du catalogue">
        <Button variant="primary" onClick={() => setEdit({ nameFr: "", nameEn: "", descriptionFr: "" })}>
          + Nouvelle collection
        </Button>
      </PageTitle>
      {error && !data && <Empty title="Collections indisponibles">{error}</Empty>}
      {!data && loading && <Skeleton className="h-[300px]" />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.categories.map((c) => {
            const items = data.products.filter((p) => p.categoryId === c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setEdit(c)}
                className="group overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white text-left transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(22,21,19,0.35)] cursor-pointer"
              >
                <div className="grid h-32 grid-cols-3 gap-px bg-[#efe9df]">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="overflow-hidden bg-[#f3eee5]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {items[i]?.image && <img src={items[i].image!} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                    </div>
                  ))}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[15px] font-semibold text-[#161513]">{c.nameFr}</h3>
                    <Badge tone="gold">{c.productCount} réf.</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#161513]/55">{c.descriptionFr || "Aucune description."}</p>
                  <p className="mt-3 font-mono text-[10px] text-[#161513]/35">/{c.slug}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        eyebrow="Collections"
        title={edit?.id ? "Modifier la collection" : "Nouvelle collection"}
        footer={
          <>
            <Button onClick={() => setEdit(null)}>Annuler</Button>
            <Button variant="primary" onClick={save} disabled={busy || !edit?.nameFr}>
              Enregistrer
            </Button>
          </>
        }
      >
        {edit && (
          <div className="space-y-3">
            <Field label="Nom (FR)">
              <Input value={edit.nameFr || ""} onChange={(e) => setEdit({ ...edit, nameFr: e.target.value })} />
            </Field>
            <Field label="Nom (EN)">
              <Input value={edit.nameEn || ""} onChange={(e) => setEdit({ ...edit, nameEn: e.target.value })} />
            </Field>
            <Field label="Description">
              <Textarea value={edit.descriptionFr || ""} onChange={(e) => setEdit({ ...edit, descriptionFr: e.target.value })} />
            </Field>
            {edit.id && <p className="text-[11px] text-[#161513]/45">Le slug (/{edit.slug}) reste inchangé pour préserver le référencement.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
