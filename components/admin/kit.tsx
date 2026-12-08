"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";

// =============================================================================
// Kansotex admin kit — currency, overlays, forms, tables, toasts
// Builds on the tokens in ui.tsx (cream / ink / gold / line).
// =============================================================================

// ---------------------------------------------------------------------------
// Currency: catalogue & orders are stored in EUR; the team reads MAD by default
// ---------------------------------------------------------------------------

export type Cur = "MAD" | "EUR" | "USD";
const CUR_KEY = "ktx_admin_currency";

type MoneyCtx = {
  cur: Cur;
  setCur: (c: Cur) => void;
  rates: Record<string, number>;
  /** Converts `amount` from `from` currency to the display currency and formats it. */
  fmt: (amount: number, from?: string, opts?: { compact?: boolean }) => string;
  convert: (amount: number, from?: string) => number;
};

const Ctx = createContext<MoneyCtx | null>(null);

export function MoneyProvider({ children }: { children: ReactNode }) {
  const [cur, setCurState] = useState<Cur>("MAD");
  const [rates, setRates] = useState<Record<string, number>>({ EUR: 1, MAD: 10.85, USD: 1.08 });

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(CUR_KEY) as Cur | null;
        if (saved && ["MAD", "EUR", "USD"].includes(saved)) setCurState(saved);
      } catch {
        // ignore
      }
    });
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d) => d?.rates && setRates(d.rates))
      .catch(() => {});
  }, []);

  const setCur = useCallback((c: Cur) => {
    setCurState(c);
    try {
      localStorage.setItem(CUR_KEY, c);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<MoneyCtx>(() => {
    const convert = (amount: number, from = "EUR") => {
      const eur = (amount || 0) / (rates[from] || 1);
      return eur * (rates[cur] || 1);
    };
    const fmt = (amount: number, from = "EUR", opts?: { compact?: boolean }) => {
      const v = convert(amount, from);
      if (opts?.compact && Math.abs(v) >= 10000) {
        return `${new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(v)} ${cur === "EUR" ? "€" : cur === "USD" ? "$" : "MAD"}`;
      }
      if (cur === "MAD") return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(v)} MAD`;
      return new Intl.NumberFormat("fr-FR", { style: "currency", currency: cur, maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2 }).format(v);
    };
    return { cur, setCur, rates, fmt, convert };
  }, [cur, rates, setCur]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMoney(): MoneyCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMoney outside MoneyProvider");
  return c;
}

export function CurrencySwitch({ dark = false }: { dark?: boolean }) {
  const { cur, setCur } = useMoney();
  return (
    <div
      className={`inline-flex rounded-full p-0.5 text-[10px] font-semibold tracking-wider ${dark ? "bg-white/5 ring-1 ring-white/10" : "border border-[#e5dfd5] bg-white"}`}
      role="radiogroup"
      aria-label="Devise d'affichage"
    >
      {(["MAD", "EUR", "USD"] as Cur[]).map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={cur === c}
          onClick={() => setCur(c)}
          className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
            cur === c ? (dark ? "bg-[#c5a059] text-[#161513]" : "bg-[#161513] text-[#faf8f5]") : dark ? "text-white/55 hover:text-white" : "text-[#161513]/50 hover:text-[#161513]"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: "ok" | "error") => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, text, tone }].slice(-3));
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[95] flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium shadow-2xl ${
                t.tone === "error" ? "bg-[#8a3220] text-white" : "bg-[#161513] text-[#faf8f5]"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${t.tone === "error" ? "bg-white" : "bg-[#c5a059]"}`} />
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

// ---------------------------------------------------------------------------
// Network helper
// ---------------------------------------------------------------------------

export async function send<T = Record<string, unknown>>(url: string, method: "POST" | "PATCH" | "PUT", body: unknown): Promise<T & { success: boolean; error?: string }> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.status === 401) window.location.reload();
    return await res.json();
  } catch {
    return { success: false, error: "Connexion impossible." } as T & { success: boolean; error?: string };
  }
}

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------

/** Locks the page behind an overlay (iOS keeps scrolling the body otherwise). */
function useScrollLock(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}

/** True when a drag gesture should dismiss the panel (distance or flick). */
const dismissed = (offset: number, velocity: number) => offset > 110 || velocity > 650;

/**
 * Swipe-to-close for side panels on touch screens (mouse drags keep selecting
 * text). "right" closes by swiping right (panels on the right), "left" the
 * opposite (menu on the left). Vertical scrolling inside stays native.
 */
export function useSwipeToClose(onClose: () => void, direction: "right" | "left" = "right") {
  const controls = useDragControls();
  const sign = direction === "right" ? 1 : -1;
  return {
    drag: "x" as const,
    dragListener: false,
    dragControls: controls,
    dragDirectionLock: true,
    dragConstraints: { left: 0, right: 0 },
    dragElastic: direction === "right" ? { left: 0, right: 0.8 } : { left: 0.8, right: 0 },
    onDragEnd: (_: unknown, info: PanInfo) => dismissed(sign * info.offset.x, sign * info.velocity.x) && onClose(),
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable], .overflow-x-auto, .no-swipe")) return;
      controls.start(e);
    },
  };
}

function Grabber({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block h-1.5 w-10 rounded-full bg-[#161513]/15 ${className}`} />;
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEscape(open, onClose);
  useScrollLock(open);
  const drag = useDragControls();
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-[#161513]/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_: unknown, info: PanInfo) => dismissed(info.offset.y, info.velocity.y) && onClose()}
            className={`relative flex max-h-[92dvh] w-full ${width} flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_30px_80px_-20px_rgba(22,21,19,0.45)] sm:rounded-3xl`}
          >
            <div className="flex touch-none justify-center pt-2.5 sm:hidden" onPointerDown={(e) => drag.start(e)}>
              <Grabber />
            </div>
            <header className="flex touch-none items-start justify-between gap-4 border-b border-[#efe9df] px-6 pb-4 pt-3 sm:touch-auto sm:pt-5" onPointerDown={(e) => window.innerWidth < 640 && drag.start(e)}>
              <div>
                {eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">{eyebrow}</p>}
                <h2 className="mt-1 text-[17px] font-semibold text-[#161513]">{title}</h2>
              </div>
              <CloseButton onClick={onClose} />
            </header>
            <div className="kx-scroll flex-1 overscroll-contain overflow-y-auto px-6 py-5">{children}</div>
            {footer && (
              <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[#efe9df] bg-[#faf8f5] px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
}) {
  useEscape(open, onClose);
  useScrollLock(open);
  const swipe = useSwipeToClose(onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true">
          <motion.div className="absolute inset-0 bg-[#161513]/35 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
            {...swipe}
            className="relative flex h-full w-full max-w-[560px] flex-col bg-[#faf8f5] shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#e5dfd5] bg-white px-6 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
              <div className="min-w-0">
                {eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">{eyebrow}</p>}
                <div className="mt-1 text-[18px] font-semibold leading-snug text-[#161513]">{title}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {actions}
                <CloseButton onClick={onClose} />
              </div>
            </header>
            <div className="kx-scroll flex-1 space-y-5 overscroll-contain overflow-y-auto px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
            {footer && (
              <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e5dfd5] bg-white px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fermer"
      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5dfd5] bg-white text-[#161513]/60 transition hover:border-[#161513]/30 hover:text-[#161513] active:scale-95 cursor-pointer"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

const fieldCls =
  "w-full rounded-xl border border-[#e5dfd5] bg-white px-3.5 py-2.5 text-[13px] text-[#161513] outline-none transition placeholder:text-[#161513]/30 focus:border-[#c5a059] focus:ring-4 focus:ring-[#c5a059]/15 disabled:bg-[#f5f2ec]";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161513]/55">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[#161513]/45">{hint}</span>}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldCls} ${props.className || ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${fieldCls} resize-y ${props.className || ""}`} />;
}

export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <select {...props} className={`${fieldCls} cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23161513%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_12px_center] bg-no-repeat pr-9 ${props.className || ""}`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function SearchInput({ value, onChange, placeholder = "Rechercher…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#161513]/35" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-full border border-[#e5dfd5] bg-white pl-10 pr-4 text-[13px] outline-none transition placeholder:text-[#161513]/35 focus:border-[#c5a059] focus:ring-4 focus:ring-[#c5a059]/15"
      />
    </div>
  );
}

/** Pill-shaped filter chips with counts. */
export function Chips<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {items.map((it) => {
        const on = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            onClick={() => onChange(it.value)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              on ? "border-[#161513] bg-[#161513] text-[#faf8f5]" : "border-[#e5dfd5] bg-white text-[#161513]/70 hover:border-[#161513]/30"
            }`}
          >
            {it.label}
            {it.count !== undefined && <span className={`tabular-nums text-[10px] ${on ? "text-[#c5a059]" : "text-[#161513]/40"}`}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tables & badges
// ---------------------------------------------------------------------------

export function Table({ head, children, minWidth = 720 }: { head: (string | { label: string; align?: "right" | "center" })[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#e5dfd5] bg-white">
      <div className="kx-scroll overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-[#efe9df] bg-[#faf8f5]">
              {head.map((h, i) => {
                const label = typeof h === "string" ? h : h.label;
                const align = typeof h === "string" ? undefined : h.align;
                return (
                  <th key={i} className={`px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#161513]/45 ${align === "right" ? "text-right" : align === "center" ? "text-center" : ""}`}>
                    {label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1ece3]">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export const rowCls = "transition-colors hover:bg-[#faf8f5]";
export const tdCls = "px-4 py-3.5 align-middle";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "gold" | "ink" | "green" | "red" | "blue" | "violet" }) {
  const t = {
    neutral: "bg-[#f3efe8] text-[#161513]/70",
    gold: "bg-[#f6eedc] text-[#7a5a1c]",
    ink: "bg-[#161513] text-[#e8d3a6]",
    green: "bg-[#e4f1e7] text-[#22593a]",
    red: "bg-[#f7e6e1] text-[#8a3220]",
    blue: "bg-[#e6eef4] text-[#2c5068]",
    violet: "bg-[#eeeaf7] text-[#4d3d83]",
  }[tone];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}

export function Dot({ color }: { color: string }) {
  return <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} />;
}

/** Notice shown when a feature needs `npx prisma db update` first. */
export function SetupNotice({ what }: { what: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#c5a059]/45 bg-[#f6eedc] px-5 py-4 text-[13px] text-[#5d4515]">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#c5a059] text-[11px] font-bold text-[#161513]">!</span>
      <p>
        <b>Activation requise — {what}.</b> Les nouvelles tables ne sont pas encore créées dans la base. Lancez{" "}
        <code className="rounded bg-white/70 px-1.5">npx prisma db update</code> une fois (base de production dans <code className="rounded bg-white/70 px-1.5">.env</code>), puis rechargez.
      </p>
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "gold" | "red" | "green" }) {
  return (
    <div className="rounded-2xl border border-[#e5dfd5] bg-white p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/45">{label}</p>
      <p
        className={`mt-2.5 truncate font-termina text-[20px] leading-tight tabular-nums sm:text-[22px] ${
          tone === "red" ? "text-[#a3402a]" : tone === "green" ? "text-[#2f6b3f]" : tone === "gold" ? "text-[#9a7633]" : "text-[#161513]"
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-2 text-[11px] text-[#161513]/50">{hint}</p>}
    </div>
  );
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "﻿" + rows.map((r) => r.map(esc).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
