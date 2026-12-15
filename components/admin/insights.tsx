"use client";

import { useState, type ReactNode } from "react";
import { C, fmt as nfmt, useWidth } from "./ui";

// =============================================================================
// Analytics primitives — same visual grammar as charts.tsx: ink / gold, thin
// marks, 2px surface gaps between fills, recessive grid, a hover layer on every
// mark, a legend whenever there is more than one series.
// =============================================================================

export type Series = { key: string; name: string; color: string };

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => n <= s) || 10;
  return step * p;
}

export function compact(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return `${nfmt(n / 1e6, a >= 1e7 ? 0 : 1)} M`;
  if (a >= 1e3) return `${nfmt(n / 1e3, a >= 1e4 ? 0 : 1)} k`;
  return nfmt(n);
}

export function Legend({ series, values, format }: { series: Series[]; values?: Record<string, number>; format?: (n: number) => string }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#161513]/60">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
          {s.name}
          {values && <b className="tabular-nums text-[#161513]">{(format || nfmt)(values[s.key] || 0)}</b>}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Columns — stacked or grouped, one y-scale, month/week buckets.
// ---------------------------------------------------------------------------

export function Columns({
  data,
  series,
  height = 230,
  mode = "stack",
  format = compact,
  label,
  line,
}: {
  data: { label: string; values: Record<string, number> }[];
  series: Series[];
  height?: number;
  mode?: "stack" | "group";
  format?: (n: number) => string;
  label: string;
  /** Optional overlay series drawn as a line on the SAME scale (e.g. charges). */
  line?: Series;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 44, r: 8, t: 12, b: 24 };
  const w = Math.max(width, 240);
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const totals = data.map((d) =>
    mode === "stack" ? series.reduce((t, s) => t + (d.values[s.key] || 0), 0) : Math.max(0, ...series.map((s) => d.values[s.key] || 0)),
  );
  const lineMax = line ? Math.max(0, ...data.map((d) => d.values[line.key] || 0)) : 0;
  const max = niceMax(Math.max(1, ...totals, lineMax));
  const slot = iw / Math.max(data.length, 1);
  const groupW = Math.max(4, Math.min(44, slot * 0.62));
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 46))));
  const hv = hover !== null ? data[hover] : null;
  const r = 3;

  const bar = (x: number, top: number, bw: number, h: number, roundTop: boolean) => {
    if (h <= 0) return "";
    const rr = roundTop ? Math.min(r, h, bw / 2) : 0;
    const b = top + h;
    return `M${x},${b} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + bw - rr} Q${x + bw},${top} ${x + bw},${top + rr} V${b} Z`;
  };

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} onPointerLeave={() => setHover(null)}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y(max * t)} y2={y(max * t)} stroke={t === 0 ? C.line : C.lineSoft} />
              <text x={pad.l - 8} y={y(max * t) + 3.5} textAnchor="end" className="fill-[#161513]/40 text-[10px] tabular-nums">
                {compact(max * t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const x0 = pad.l + i * slot + (slot - groupW) / 2;
            const active = hover === null || hover === i;
            let marks: ReactNode[] = [];
            if (mode === "stack") {
              let acc = 0;
              const visible = series.filter((s) => (d.values[s.key] || 0) > 0);
              marks = visible.map((s, j) => {
                const v = d.values[s.key] || 0;
                const top = y(acc + v);
                const h = y(acc) - top - (j > 0 ? 2 : 0); // 2px surface gap between segments
                acc += v;
                return <path key={s.key} d={bar(x0, top, groupW, Math.max(0, h), j === visible.length - 1)} fill={s.color} opacity={active ? 1 : 0.35} />;
              });
            } else {
              const bw = (groupW - (series.length - 1) * 2) / series.length;
              marks = series.map((s, j) => {
                const v = d.values[s.key] || 0;
                const top = y(v);
                return <path key={s.key} d={bar(x0 + j * (bw + 2), top, bw, pad.t + ih - top, true)} fill={s.color} opacity={active ? 1 : 0.35} />;
              });
            }
            return (
              <g key={d.label + i} onPointerEnter={() => setHover(i)}>
                <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} fill="transparent" />
                {marks}
                {(i % labelEvery === 0 || i === data.length - 1) && (data.length - 1 - i >= labelEvery * 0.75 || i === data.length - 1) && (
                  <text x={pad.l + i * slot + slot / 2} y={height - 6} textAnchor="middle" className="fill-[#161513]/40 text-[10px]">
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
          {line && data.length > 1 && (
            <>
              <path
                d={data.map((d, i) => `${i ? "L" : "M"}${(pad.l + i * slot + slot / 2).toFixed(1)},${y(d.values[line.key] || 0).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={line.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeDasharray="4 3"
                pointerEvents="none"
              />
              {data.map((d, i) => (
                <circle
                  key={i}
                  cx={pad.l + i * slot + slot / 2}
                  cy={y(d.values[line.key] || 0)}
                  r={hover === i ? 4.5 : 3}
                  fill="#fff"
                  stroke={line.color}
                  strokeWidth="2"
                  pointerEvents="none"
                />
              ))}
            </>
          )}
        </svg>
      )}
      {hv && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-xl border border-[#e5dfd5] bg-white px-3 py-2 shadow-lg"
          style={{
            left: Math.min(Math.max(pad.l + hover * slot + slot / 2 - 85, 0), w - 170),
            width: 170,
          }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#161513]/45">{hv.label}</p>
          {[...series, ...(line ? [line] : [])].map((s) => (
            <p key={s.key} className="mt-1 flex items-center justify-between gap-2 text-[12px]">
              <span className="flex items-center gap-1.5 text-[#161513]/65">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                {s.name}
              </span>
              <b className="tabular-nums">{format(hv.values[s.key] || 0)}</b>
            </p>
          ))}
          {mode === "stack" && series.length > 1 && (
            <p className="mt-1 flex justify-between border-t border-[#efe9df] pt-1 text-[12px]">
              <span className="text-[#161513]/50">Total</span>
              <b className="tabular-nums">{format(totals[hover])}</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SegmentBar — one 100% bar for a part-to-whole split, legend with share.
// ---------------------------------------------------------------------------

export function SegmentBar({
  items,
  format = nfmt,
  height = 14,
  cols,
}: {
  items: { key: string; name: string; value: number; color: string }[];
  format?: (n: number) => string;
  height?: number;
  cols?: 1 | 2;
}) {
  const twoCols = (cols ?? (items.length > 4 ? 2 : 1)) === 2;
  const [hover, setHover] = useState<string | null>(null);
  const total = items.reduce((t, i) => t + i.value, 0);
  const shown = items.filter((i) => i.value > 0);
  if (!total) return <p className="py-4 text-center text-xs text-[#161513]/40">Pas encore de données</p>;
  return (
    <div>
      <div className="flex w-full gap-[2px] overflow-hidden rounded-full" style={{ height }}>
        {shown.map((i) => (
          <div
            key={i.key}
            onPointerEnter={() => setHover(i.key)}
            onPointerLeave={() => setHover(null)}
            title={`${i.name} : ${format(i.value)} (${nfmt((i.value / total) * 100, 0)} %)`}
            className="h-full transition-opacity"
            style={{
              width: `${(i.value / total) * 100}%`,
              background: i.color,
              opacity: hover && hover !== i.key ? 0.35 : 1,
              minWidth: 3,
            }}
          />
        ))}
      </div>
      <ul className={`mt-3 grid gap-x-4 gap-y-1 ${twoCols ? "sm:grid-cols-2" : ""}`}>
        {items.map((i) => (
          <li
            key={i.key}
            onPointerEnter={() => setHover(i.key)}
            onPointerLeave={() => setHover(null)}
            className={`flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-[12px] transition ${hover === i.key ? "bg-[#faf8f5]" : ""}`}
          >
            <span className="flex min-w-0 items-center gap-2 text-[#161513]/70">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: i.color }} />
              <span className="truncate">{i.name}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              <b>{format(i.value)}</b>
              <span className="ml-1.5 text-[#161513]/40">{total ? nfmt((i.value / total) * 100, 0) : 0} %</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Heatmap — weekday × hour (or any grid), sequential single-hue gold ramp.
// ---------------------------------------------------------------------------

const RAMP = ["#f6f1e7", "#ecdfc2", "#dfc590", "#c5a059", "#9c7a3a", "#6b5225"];

export function Heatmap({
  grid,
  rows,
  cols,
  colEvery = 3,
  format = nfmt,
  unit = "",
}: {
  grid: number[][];
  rows: string[];
  cols: string[];
  colEvery?: number;
  format?: (n: number) => string;
  unit?: string;
}) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const max = Math.max(1, ...grid.flat());
  const step = (v: number) => (v <= 0 ? 0 : Math.min(RAMP.length - 1, 1 + Math.floor((v / max) * (RAMP.length - 1.001))));
  const hv = hover ? grid[hover.r][hover.c] : 0;
  return (
    <div className="relative">
      <div
        className="grid gap-[3px]"
        style={{
          gridTemplateColumns: `34px repeat(${cols.length}, minmax(0, 1fr))`,
        }}
      >
        {grid.map((row, r) => (
          <div key={r} className="contents">
            <span className="flex items-center text-[10px] text-[#161513]/45">{rows[r]}</span>
            {row.map((v, c) => (
              <div
                key={c}
                onPointerEnter={() => setHover({ r, c })}
                onPointerLeave={() => setHover(null)}
                className="aspect-[1.25] rounded-[4px] transition-transform hover:scale-110"
                style={{
                  background: RAMP[step(v)],
                  outline: hover && hover.r === r && hover.c === c ? `1.5px solid ${C.ink}` : "none",
                }}
              />
            ))}
          </div>
        ))}
        <span />
        {cols.map((c, i) => (
          <span key={i} className="pt-1 text-center text-[9px] text-[#161513]/40">
            {i % colEvery === 0 ? c : ""}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[11px] text-[#161513]/55 min-h-[16px]">
          {hover ? (
            <>
              {rows[hover.r]} · {cols[hover.c]} — <b className="text-[#161513] tabular-nums">{format(hv)}</b> {unit}
            </>
          ) : (
            "Survolez une case pour le détail"
          )}
        </p>
        <div className="flex items-center gap-1 text-[10px] text-[#161513]/40">
          moins
          {RAMP.map((c) => (
            <span key={c} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: c }} />
          ))}
          plus
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ring — a single ratio (goal attainment, completion) with a centred figure.
// ---------------------------------------------------------------------------

export function Ring({
  value,
  size = 92,
  stroke = 9,
  color = C.gold,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.lineSoft} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          style={{ transition: "stroke-dasharray .6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bucketing helpers
// ---------------------------------------------------------------------------

export function lastMonths(n: number) {
  const now = new Date();
  const out: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
    out.push({
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
    });
  }
  return out;
}

export function lastWeeks(n: number) {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const out: { start: number; end: number; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const s = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - i * 7);
    const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7);
    out.push({
      start: s.getTime(),
      end: e.getTime(),
      label: s.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", ""),
    });
  }
  return out;
}

export function lastDays(n: number) {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  return out;
}

export function localDay(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
