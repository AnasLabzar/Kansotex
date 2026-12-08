"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export type PaletteNav = { id: string; label: string; group: string; keywords?: string };
type Result = { kind: string; id: string; title: string; subtitle: string; section: string };

const KIND_LABEL: Record<string, string> = { lead: "Demande", order: "Commande site", b2b: "Chantier B2B", product: "Produit", user: "Compte" };

/** ⌘K / Ctrl+K: jump to any page or find a lead, order, product or account. */
export function CommandPalette({
  open,
  onClose,
  nav,
  onNavigate,
  onResult,
}: {
  open: boolean;
  onClose: () => void;
  nav: PaletteNav[];
  onNavigate: (id: string) => void;
  onResult: (r: Result) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setQ("");
      setResults([]);
      setActive(0);
      inputRef.current?.focus();
    });
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) {
      queueMicrotask(() => setResults([]));
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/admin/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal }).then((x) => x.json());
        if (r.success) setResults(r.results);
      } catch {
        // aborted
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  const pages = useMemo(() => {
    const n = q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return nav.filter((p) => !n || norm(`${p.label} ${p.group} ${p.keywords || ""}`).includes(n)).slice(0, q ? 6 : 12);
  }, [q, nav]);

  const items: ({ type: "page"; p: PaletteNav } | { type: "result"; r: Result })[] = [...pages.map((p) => ({ type: "page" as const, p })), ...results.map((r) => ({ type: "result" as const, r }))];

  const pick = (i: number) => {
    const it = items[i];
    if (!it) return;
    onClose();
    if (it.type === "page") onNavigate(it.p.id);
    else onResult(it.r);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Recherche">
          <motion.div className="absolute inset-0 bg-[#161513]/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-[620px] overflow-hidden rounded-3xl border border-[#e5dfd5] bg-white shadow-[0_40px_100px_-30px_rgba(22,21,19,0.6)]"
          >
            <div className="flex items-center gap-3 border-b border-[#efe9df] px-5">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[#c5a059]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKey}
                placeholder="Aller à une page, chercher un client, une commande, un SKU…"
                className="h-16 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#161513]/35"
              />
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#e5dfd5] border-t-[#c5a059]" />}
              <kbd className="hidden rounded-md border border-[#e5dfd5] px-1.5 py-0.5 text-[10px] text-[#161513]/45 sm:block">Échap</kbd>
            </div>
            <ul className="kx-scroll max-h-[56vh] overflow-y-auto p-2">
              {pages.length > 0 && <li className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#161513]/35">Pages</li>}
              {items.map((it, i) => {
                const on = i === active;
                const firstResult = it.type === "result" && i === pages.length;
                return (
                  <li key={it.type === "page" ? `p-${it.p.id}` : `r-${it.r.kind}-${it.r.id}`}>
                    {firstResult && <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#161513]/35">Résultats</p>}
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => pick(i)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${on ? "bg-[#161513] text-[#faf8f5]" : "text-[#161513]"}`}
                    >
                      {it.type === "page" ? (
                        <>
                          <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${on ? "text-[#c5a059]" : "text-[#161513]/35"} w-24 shrink-0 truncate`}>{it.p.group}</span>
                          <span className="flex-1 text-[13px] font-medium">{it.p.label}</span>
                        </>
                      ) : (
                        <>
                          <span className={`w-24 shrink-0 truncate text-[10px] font-semibold uppercase tracking-[0.14em] ${on ? "text-[#c5a059]" : "text-[#9a7633]"}`}>{KIND_LABEL[it.r.kind] || it.r.kind}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium">{it.r.title}</span>
                            <span className={`block truncate text-[11px] ${on ? "text-white/55" : "text-[#161513]/45"}`}>{it.r.subtitle}</span>
                          </span>
                        </>
                      )}
                      {on && <span className="text-[11px] text-[#c5a059]">↵</span>}
                    </button>
                  </li>
                );
              })}
              {q.trim().length >= 2 && !loading && results.length === 0 && pages.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-[#161513]/45">Aucun résultat pour « {q} ».</li>}
            </ul>
            <div className="flex items-center gap-4 border-t border-[#efe9df] bg-[#faf8f5] px-5 py-2.5 text-[10px] text-[#161513]/45">
              <span>↑↓ naviguer</span>
              <span>↵ ouvrir</span>
              <span className="ml-auto font-semibold tracking-[0.2em] text-[#c5a059]">KANSOTEX</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
