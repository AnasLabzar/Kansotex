"use client";

import { useMemo, useState } from "react";
import { C, fmt, useWidth } from "./ui";

// =============================================================================
// Charts — single-hue (ink / gold), thin marks, recessive grid, hover layer.
// Two measures of different scales are never put on one axis: visitors and
// requests are drawn as two aligned charts (small multiples).
// =============================================================================

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => n <= x) || 10;
  return step * p;
}

function shortDate(d: string) {
  const dt = new Date(`${d}T12:00:00`);
  return dt.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

type Point = { date: string; value: number };

/** Axis tick: compact above 10 000 so labels never overflow the gutter. */
function tick(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return `${fmt(n / 1e6, a >= 1e7 ? 0 : 1)} M`;
  if (a >= 1e4) return `${fmt(n / 1e3, 0)} k`;
  return fmt(n);
}

/** Area/line chart with crosshair tooltip. */
export function AreaChart({
  data,
  height = 220,
  label,
  color = C.ink,
  fill = C.gold,
  valueSuffix = "",
}: {
  data: Point[];
  height?: number;
  label: string;
  color?: string;
  fill?: string;
  valueSuffix?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 34, r: 12, t: 12, b: 26 };
  const w = Math.max(width, 200);
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;

  const path = useMemo(() => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" "), [data, w, max]); // eslint-disable-line react-hooks/exhaustive-deps
  const area = data.length ? `${path} L${x(data.length - 1)},${pad.t + ih} L${x(0)},${pad.t + ih} Z` : "";
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 70))));
  const gid = `g-${label.replace(/\W/g, "")}`;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round(((px - pad.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  const hv = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="touch-none">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={fill} stopOpacity="0.28" />
              <stop offset="100%" stopColor={fill} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke={C.lineSoft} strokeWidth="1" />
              <text x={pad.l - 8} y={y(t) + 3.5} textAnchor="end" className="fill-[#161513]/40 text-[10px] tabular-nums">
                {tick(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            (i % labelEvery === 0 && data.length - 1 - i >= labelEvery * 0.75) || i === data.length - 1 ? (
              <text key={d.date} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-[#161513]/40 text-[10px]">
                {shortDate(d.date)}
              </text>
            ) : null
          )}
          <path d={area} fill={`url(#${gid})`} />
          <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hv && hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke={C.ink} strokeOpacity="0.25" strokeDasharray="3 3" />
              <circle cx={x(hover)} cy={y(hv.value)} r="5" fill="#fff" stroke={color} strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hv && hover !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-xl border border-[#e5dfd5] bg-white px-3 py-2 shadow-lg"
          style={{ left: Math.min(Math.max(x(hover) - 70, 0), w - 140), width: 140 }}
        >
          <p className="text-[10px] text-[#161513]/50">{shortDate(hv.date)}</p>
          <p className="text-sm font-semibold tabular-nums text-[#161513]">
            {fmt(hv.value)} {valueSuffix || label.toLowerCase()}
          </p>
        </div>
      )}
    </div>
  );
}

/** Daily bars with a per-bar tooltip. */
export function BarChart({ data, height = 110, label, color = C.gold }: { data: Point[]; height?: number; label: string; color?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 34, r: 12, t: 8, b: 8 };
  const w = Math.max(width, 200);
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const slot = iw / Math.max(data.length, 1);
  const bw = Math.max(2, Math.min(18, slot - 2));
  const hv = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} onPointerLeave={() => setHover(null)}>
          <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih} y2={pad.t + ih} stroke={C.line} />
          <text x={pad.l - 8} y={pad.t + 8} textAnchor="end" className="fill-[#161513]/40 text-[10px] tabular-nums">
            {tick(max)}
          </text>
          {data.map((d, i) => {
            const h = (d.value / max) * ih;
            const bx = pad.l + i * slot + (slot - bw) / 2;
            return (
              <g key={d.date} onPointerEnter={() => setHover(i)}>
                <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} fill="transparent" />
                {d.value > 0 && (
                  <path
                    d={`M${bx},${pad.t + ih} V${pad.t + ih - h + Math.min(4, h)} Q${bx},${pad.t + ih - h} ${bx + Math.min(4, bw / 2)},${pad.t + ih - h} H${bx + bw - Math.min(4, bw / 2)} Q${bx + bw},${pad.t + ih - h} ${bx + bw},${pad.t + ih - h + Math.min(4, h)} V${pad.t + ih} Z`}
                    fill={hover === i ? C.ink : color}
                  />
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hv && hover !== null && (
        <div
          className="pointer-events-none absolute -top-2 z-10 rounded-xl border border-[#e5dfd5] bg-white px-3 py-2 shadow-lg"
          style={{ left: Math.min(Math.max(pad.l + hover * slot + slot / 2 - 65, 0), w - 130), width: 130 }}
        >
          <p className="text-[10px] text-[#161513]/50">{shortDate(hv.date)}</p>
          <p className="text-sm font-semibold tabular-nums">
            {fmt(hv.value)} {label.toLowerCase()}
          </p>
        </div>
      )}
    </div>
  );
}

/** Ranked list with proportional bars (sources, pages, sizes…). */
export function BarList({
  items,
  valueLabel,
  secondaryLabel,
  format = (n: number) => fmt(n),
  nameFormat = (s: string) => s,
  empty = "Pas encore de données",
}: {
  items: { name: string; value: number; secondary?: number }[];
  valueLabel?: string;
  secondaryLabel?: string;
  format?: (n: number) => string;
  nameFormat?: (s: string) => string;
  empty?: string;
}) {
  if (!items.length) return <p className="py-6 text-center text-xs text-[#161513]/40">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div>
      {(valueLabel || secondaryLabel) && (
        <div className="mb-2 flex justify-end gap-4 text-[10px] font-semibold uppercase tracking-wider text-[#161513]/40">
          {secondaryLabel && <span className="w-14 text-right">{secondaryLabel}</span>}
          {valueLabel && <span className="w-14 text-right">{valueLabel}</span>}
        </div>
      )}
      <ul className="space-y-1.5">
        {items.map((it) => (
          <li key={it.name} className="group flex items-center gap-4" title={`${nameFormat(it.name)} : ${format(it.value)}`}>
            <div className="relative h-8 flex-1 min-w-0 overflow-hidden rounded-lg">
              <div
                className="absolute inset-y-0 left-0 rounded-lg bg-[#c5a059]/20 transition-all group-hover:bg-[#c5a059]/35"
                style={{ width: `${Math.max(2, (it.value / max) * 100)}%` }}
              />
              <span className="relative flex h-full items-center px-2.5 text-xs text-[#161513] truncate">{nameFormat(it.name)}</span>
            </div>
            {secondaryLabel && (
              <span className="min-w-14 shrink-0 whitespace-nowrap text-right text-xs font-semibold tabular-nums text-[#c5a059]">{it.secondary ? fmt(it.secondary) : "–"}</span>
            )}
            <span className="min-w-14 shrink-0 whitespace-nowrap text-right text-xs font-semibold tabular-nums text-[#161513]">{format(it.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Conversion funnel with drop-off between steps. */
export function Funnel({ steps }: { steps: { name: string; value: number }[] }) {
  const first = steps[0]?.value || 0;
  if (!first) return <p className="py-6 text-center text-xs text-[#161513]/40">Pas encore de visite sur la page</p>;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const pct = first ? (s.value / first) * 100 : 0;
        const prev = i > 0 ? steps[i - 1].value : null;
        const drop = prev ? ((prev - s.value) / prev) * 100 : null;
        return (
          <li key={s.name}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-[#161513]">
                <span className="mr-2 text-[#161513]/35 tabular-nums">{i + 1}</span>
                {s.name}
              </span>
              <span className="tabular-nums text-[#161513]">
                <span className="font-semibold">{fmt(s.value)}</span>
                <span className="ml-2 text-[#161513]/45">{fmt(pct, pct < 10 && pct > 0 ? 1 : 0)} %</span>
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#f3eee5]">
              <div className="h-full rounded-full" style={{ width: `${Math.max(pct, s.value ? 2 : 0)}%`, background: i === steps.length - 1 ? C.ink : C.gold }} />
            </div>
            {drop !== null && drop > 0 && <p className="mt-1 text-[10px] text-[#a3402a]">− {fmt(drop, 0)} % abandonnent à cette étape</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** Data table fallback for any chart (accessibility). */
export function SeriesTable({ data, columns }: { data: Record<string, string | number>[]; columns: { key: string; label: string }[] }) {
  return (
    <div className="kx-scroll max-h-64 overflow-auto rounded-xl border border-[#efe9df]">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[#faf8f5] text-[#161513]/50">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-3 py-2 text-left font-semibold">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i} className="border-t border-[#efe9df]">
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-1.5 tabular-nums">
                  {typeof row[c.key] === "number" ? fmt(row[c.key] as number) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
