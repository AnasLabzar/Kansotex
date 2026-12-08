"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button, dateTime, prettyPath, SourceBadge, STATUS_META, StatusPill, TYPE_META } from "./ui";
import type { Lead } from "./types";
import { useSwipeToClose } from "./kit";

const DETAIL_LABELS: Record<string, string> = {
  sizes: "Dimension(s)",
  mattressHeight: "Hauteur du matelas",
  products: "Articles",
  quantities: "Quantités",
  beds: "Nombre de lits",
  usage: "Usage",
  language: "Langue",
  company: "Société",
  clientProfile: "Profil",
  services: "Services",
  meterage: "Métrage",
  timeline: "Délai",
  samples: "Échantillons",
  subject: "Sujet",
};

function renderValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) {
    if (v.length && typeof v[0] === "object") return v.map((x) => (x as { name?: string }).name || JSON.stringify(x)).join(", ");
    return v.join(", ") || "—";
  }
  if (typeof v === "boolean") return v ? "Oui" : "Non";
  if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([k, n]) => `${k} ×${n}`).join(" · ");
  return String(v);
}

function waLink(lead: Lead) {
  const digits = (lead.phone || "").replace(/\D/g, "");
  const intl = digits.startsWith("0") && digits.length === 10 ? `212${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Bonjour ${lead.name.split(" ")[0]}, ici Kansotex. Merci pour votre demande (${lead.reference}) : ${lead.summary}. `
  );
  return `https://wa.me/${intl}?text=${text}`;
}

export function LeadDrawer({
  lead,
  onClose,
  onUpdated,
  onOpenVisitor,
}: {
  lead: Lead | null;
  onClose: () => void;
  onUpdated: (l: Lead) => void;
  onOpenVisitor?: (visitorId: string) => void;
}) {
  const swipe = useSwipeToClose(onClose);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setNotes(lead?.notes || "");
      setError(null);
    });
  }, [lead]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = async (body: { status?: string; notes?: string }, label: string) => {
    if (!lead) return;
    setSaving(label);
    setError(null);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, ...body }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erreur");
      onUpdated({ ...lead, ...body, updatedAt: new Date().toISOString() } as Lead);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <AnimatePresence>
      {lead && (
        <>
          <motion.div
            className="fixed inset-0 z-[70] bg-[#161513]/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-label={`Demande ${lead.reference}`}
            className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-[520px] flex-col bg-[#f8f6f0] shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            {...swipe}
          >
            <header className="flex items-start justify-between gap-3 border-b border-[#e5dfd5] bg-white px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c5a059]">
                  {TYPE_META[lead.type]?.label} · {lead.reference}
                </p>
                <h2 className="mt-1 truncate text-lg font-bold">{lead.name}</h2>
                <p className="text-[11px] text-[#161513]/50">Reçue le {dateTime(lead.createdAt)}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#f3eee5] cursor-pointer">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="kx-scroll flex-1 space-y-4 overflow-y-auto p-5">
              {/* Quick actions */}
              <div className="grid grid-cols-3 gap-2">
                <Button href={lead.phone ? waLink(lead) : undefined} variant="primary" disabled={!lead.phone}>
                  WhatsApp
                </Button>
                <Button href={lead.phone ? `tel:${lead.phone.replace(/\s/g, "")}` : undefined} disabled={!lead.phone}>
                  Appeler
                </Button>
                <Button href={lead.email ? `mailto:${lead.email}?subject=${encodeURIComponent(`Kansotex — ${lead.reference}`)}` : undefined} disabled={!lead.email}>
                  Email
                </Button>
              </div>

              {/* Status */}
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold">Statut</span>
                  <StatusPill status={lead.status} />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.entries(STATUS_META).map(([key, m]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={!!saving}
                      onClick={() => key !== lead.status && patch({ status: key }, key)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                        lead.status === key ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white hover:border-[#161513]/40"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
                      {saving === key ? "…" : m.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Contact */}
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-sm">
                <dl className="grid grid-cols-[110px_1fr] gap-y-2">
                  <dt className="text-[#161513]/50 text-xs">Téléphone</dt>
                  <dd className="font-medium tabular-nums">{lead.phone || "—"}</dd>
                  <dt className="text-[#161513]/50 text-xs">Email</dt>
                  <dd className="truncate">{lead.email || "—"}</dd>
                  <dt className="text-[#161513]/50 text-xs">Ville</dt>
                  <dd>{lead.city || "—"}</dd>
                </dl>
              </section>

              {/* Request */}
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <p className="mb-2 text-xs font-semibold">Demande</p>
                <p className="mb-3 text-sm">{lead.summary}</p>
                <dl className="grid grid-cols-[130px_1fr] gap-y-2 text-sm">
                  {Object.entries(lead.details)
                    .filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))
                    .map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-xs text-[#161513]/50">{DETAIL_LABELS[k] || k}</dt>
                        <dd className="break-words">{renderValue(v)}</dd>
                      </div>
                    ))}
                </dl>
                {lead.message && (
                  <p className="mt-3 rounded-xl bg-[#faf8f5] p-3 text-sm leading-relaxed text-[#161513]/80 whitespace-pre-wrap">{lead.message}</p>
                )}
              </section>

              {/* Attribution */}
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4 text-sm">
                <p className="mb-2 text-xs font-semibold">Provenance</p>
                <dl className="grid grid-cols-[110px_1fr] gap-y-2">
                  <dt className="text-xs text-[#161513]/50">Source</dt>
                  <dd>
                    <SourceBadge source={lead.source} />
                  </dd>
                  <dt className="text-xs text-[#161513]/50">Campagne</dt>
                  <dd className="break-words">{lead.campaign || "—"}</dd>
                  <dt className="text-xs text-[#161513]/50">Annonce</dt>
                  <dd className="break-words">{lead.adContent || "—"}</dd>
                  <dt className="text-xs text-[#161513]/50">Page</dt>
                  <dd className="break-words">{lead.landingPage ? prettyPath(lead.landingPage) : "—"}</dd>
                </dl>
                {lead.visitorId && onOpenVisitor && (
                  <button
                    type="button"
                    onClick={() => onOpenVisitor(lead.visitorId!)}
                    className="mt-3 text-xs font-semibold text-[#161513] underline underline-offset-4 cursor-pointer"
                  >
                    Voir le parcours complet du visiteur →
                  </button>
                )}
                {!lead.visitorId && <p className="mt-3 text-[11px] text-[#161513]/45">Parcours non disponible (cookies refusés ou demande antérieure au suivi).</p>}
              </section>

              {/* Notes */}
              <section className="rounded-2xl border border-[#e5dfd5] bg-white p-4">
                <label className="mb-2 block text-xs font-semibold" htmlFor="lead-notes">
                  Notes internes
                </label>
                <textarea
                  id="lead-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Prix proposé, rappel prévu, préférences du client…"
                  className="w-full resize-none rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#161513]"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-[#a3402a]">{error}</span>
                  <Button variant="primary" onClick={() => patch({ notes }, "notes")} disabled={saving === "notes" || notes === (lead.notes || "")}>
                    {saving === "notes" ? "Enregistrement…" : "Enregistrer"}
                  </Button>
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
