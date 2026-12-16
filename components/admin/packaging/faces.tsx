"use client";

import { useId } from "react";
import type { Design } from "./brand";
import { FOILS, ICON_BOX, ICON_PATH } from "./brand";
import { qrPath } from "./codes";

// =============================================================================
// Face artwork — every face is drawn upright in millimetres (0..w × 0..h).
// The same renderer feeds the 3D preview, the 2D dieline and the exports.
// =============================================================================

export type ArtFace =
  | "lid"
  | "front"
  | "back"
  | "left"
  | "right"
  | "bottom"
  | "flap"
  | "inside"
  | "insideWall"
  | "insideBottom"
  | "lidSkirtFront"
  | "lidSkirtBack"
  | "lidSkirtLeft"
  | "lidSkirtRight";

export const WORDMARK_SRC = "/KANSOTEX-marque-1-white.png"; // white on transparent → used as a luminance mask
export const WORDMARK_RATIO = 842 / 161;

/** Termina has no accents nor most punctuation: use it only when the text allows. */
export const displayFamily = (text: string) =>
  /^[A-Za-z0-9 .\-·]*$/.test(text) ? "var(--font-termina), Termina, 'Helvetica Neue', Arial, sans-serif" : "var(--font-poppins), Poppins, 'Helvetica Neue', Arial, sans-serif";
export const SANS = "var(--font-poppins), Poppins, 'Helvetica Neue', Arial, sans-serif";

export function wrap(text: string, maxWidth: number, fontSize: number, factor = 0.52): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (test.length * fontSize * factor > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function useUid(prefix = "k") {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
}

/** Shared <defs>: patterns, foil gradient, kraft fibres, emboss, logo mask. */
export function ArtDefs({ uid, d }: { uid: string; d: Design }) {
  const a = d.colors.accent;
  const foil = FOILS.find((f) => f.id === d.foil);
  return (
    <defs>
      <mask id={`${uid}-wm`} maskContentUnits="objectBoundingBox">
        <image href={WORDMARK_SRC} x="0" y="0" width="1" height="1" preserveAspectRatio="none" />
      </mask>
      {foil && foil.stops.length > 0 && (
        <linearGradient id={`${uid}-foil`} x1="0" y1="0" x2="1" y2="1">
          {foil.stops.map((c, i) => (
            <stop key={i} offset={i / (foil.stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      )}
      <filter id={`${uid}-kraft`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" />
        <feColorMatrix values="0 0 0 0 0.32  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.55 -0.12" />
      </filter>
      {/* Patterns (mm) */}
      <pattern id={`${uid}-zellige`} width="24" height="24" patternUnits="userSpaceOnUse">
        <g fill="none" stroke={a} strokeWidth="0.55">
          <rect x="6" y="6" width="12" height="12" />
          <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
          <circle cx="12" cy="12" r="2.4" />
          <path d="M0 0l3 3M24 0l-3 3M0 24l3-3M24 24l-3-3" />
          <circle cx="0" cy="0" r="2" />
          <circle cx="24" cy="0" r="2" />
          <circle cx="0" cy="24" r="2" />
          <circle cx="24" cy="24" r="2" />
        </g>
      </pattern>
      <pattern id={`${uid}-arches`} width="18" height="26" patternUnits="userSpaceOnUse">
        <path d="M2 24V12a7 7 0 0 1 14 0v12" fill="none" stroke={a} strokeWidth="0.6" />
        <path d="M5 24V13a4 4 0 0 1 8 0v11" fill="none" stroke={a} strokeWidth="0.35" />
        <circle cx="9" cy="3" r="0.9" fill={a} />
      </pattern>
      <pattern id={`${uid}-stripes`} width="40" height="34" patternUnits="userSpaceOnUse">
        <rect y="2" width="40" height="1.2" fill={a} />
        <rect y="5" width="40" height="0.4" fill={a} />
        <rect y="7" width="40" height="0.4" fill={a} />
        <path d="M0 13l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2" fill="none" stroke={a} strokeWidth="0.45" />
        <rect y="18" width="40" height="3" fill={a} />
        <rect y="24" width="40" height="0.4" fill={a} />
      </pattern>
      <pattern id={`${uid}-monogram`} width="22" height="22" patternUnits="userSpaceOnUse">
        <path d={ICON_PATH} fill={a} fillRule="evenodd" transform={`translate(3 3) scale(${6 / 328})`} />
        <path d={ICON_PATH} fill={a} fillRule="evenodd" transform={`translate(14 14) scale(${6 / 328})`} />
      </pattern>
      <pattern id={`${uid}-weave`} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 1.5h3M3 4.5h3M1.5 3v3M4.5 0v3" stroke={a} strokeWidth="0.45" />
      </pattern>
      <pattern id={`${uid}-dots`} width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M1 1l2 2M6 6l2 2" stroke={a} strokeWidth="0.5" strokeLinecap="round" />
      </pattern>
    </defs>
  );
}

function Surface({ uid, d, w, h, inside, patterned }: { uid: string; d: Design; w: number; h: number; inside?: boolean; patterned: boolean }) {
  const bg = inside ? d.colors.inside : d.colors.outside;
  return (
    <g>
      <rect width={w} height={h} fill={bg} />
      {d.kraft && !inside && <rect width={w} height={h} filter={`url(#${uid}-kraft)`} opacity="0.55" />}
      {patterned && d.pattern !== "none" && <rect width={w} height={h} fill={`url(#${uid}-${d.pattern})`} opacity={Math.min(1, d.patternOpacity * (inside ? 1.3 : 1))} />}
    </g>
  );
}

/** Logo fill: foil gradient, embossing, or ink. */
function markFill(uid: string, d: Design, fallback: string) {
  if (d.foil === "blind") return fallback;
  if (d.foil !== "none") return `url(#${uid}-foil)`;
  return fallback;
}

export function Wordmark({ uid, d, x, y, w, color }: { uid: string; d: Design; x: number; y: number; w: number; color: string }) {
  const h = w / WORDMARK_RATIO;
  const fill = markFill(uid, d, color);
  if (d.foil === "blind") {
    return (
      <g>
        <rect x={x - 0.25} y={y - 0.25} width={w} height={h} fill="#ffffff" opacity="0.35" mask={`url(#${uid}-wm)`} />
        <rect x={x + 0.25} y={y + 0.25} width={w} height={h} fill="#000000" opacity="0.28" mask={`url(#${uid}-wm)`} />
        <rect x={x} y={y} width={w} height={h} fill={d.colors.outside} mask={`url(#${uid}-wm)`} />
      </g>
    );
  }
  return <rect x={x} y={y} width={w} height={h} fill={fill} mask={`url(#${uid}-wm)`} />;
}

export function Icon({ uid, d, cx, cy, size, color, plain }: { uid: string; d: Design; cx: number; cy: number; size: number; color: string; plain?: boolean }) {
  const s = size / ICON_BOX.w;
  const tx = cx - (ICON_BOX.x + ICON_BOX.w / 2) * s;
  const ty = cy - (ICON_BOX.y + ICON_BOX.h / 2) * s;
  const fill = plain ? color : markFill(uid, d, color);
  if (!plain && d.foil === "blind") {
    return (
      <g fillRule="evenodd">
        <path d={ICON_PATH} transform={`translate(${tx - 0.25} ${ty - 0.25}) scale(${s})`} fill="#fff" opacity="0.35" />
        <path d={ICON_PATH} transform={`translate(${tx + 0.25} ${ty + 0.25}) scale(${s})`} fill="#000" opacity="0.28" />
        <path d={ICON_PATH} transform={`translate(${tx} ${ty}) scale(${s})`} fill={d.colors.outside} />
      </g>
    );
  }
  return <path d={ICON_PATH} fillRule="evenodd" transform={`translate(${tx} ${ty}) scale(${s})`} fill={fill} />;
}

export function QR({ x, y, size, text, color, bg }: { x: number; y: number; size: number; text: string; color: string; bg?: string }) {
  const { d, size: n } = qrPath(text || "https://kansotex.com");
  const q = 2; // quiet zone in modules
  const s = size / (n + 2 * q);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={size} height={size} fill={bg || "#ffffff"} rx={size * 0.04} />
      <path d={d} fill={color} transform={`translate(${q * s} ${q * s}) scale(${s})`} shapeRendering="crispEdges" />
    </g>
  );
}

/** Small line pictograms (recycling, made in Morocco, care, fragile). */
export type PictoKind = "recycle" | "madeIn" | "wash" | "iron" | "noBleach" | "noDryer" | "fragile" | "up" | "dry";
export function Picto({ kind, x, y, s, color }: { kind: PictoKind; x: number; y: number; s: number; color: string }) {
  const k = s / 10;
  const sw = 0.9;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {kind === "recycle" && (
        <>
          <path d="M3.2 3.6 5 1l1.8 2.6M5 1.2v0M1 8.2 2.6 5.5M9 8.2 7.4 5.5" />
          <path d="M2.4 5.8 1 8.4h3.2M7.6 5.8 9 8.4H5.8M4 2.6 2.6 5M6 2.6 7.4 5" />
        </>
      )}
      {kind === "madeIn" && (
        <>
          <circle cx="5" cy="5" r="4.2" />
          <path d="M5 2.2 5.8 4.3h2.2L6.2 5.6l.7 2.1L5 6.4 3.1 7.7l.7-2.1L2 4.3h2.2Z" />
        </>
      )}
      {kind === "wash" && (
        <>
          <path d="M1 3l1 6h6l1-6M1 3c1 1 1.6 1 2.6 0s1.6-1 2.8 0 1.6 1 2.6 0" />
          <text x="5" y="8" fontSize="2.6" textAnchor="middle" fill={color} stroke="none" fontFamily={SANS}>
            30
          </text>
        </>
      )}
      {kind === "iron" && (
        <>
          <path d="M1 8h8l-1-3.5C7.6 3 6.6 2.5 5 2.5H3.2M4 5.2h0M6 5.2h0" />
          <circle cx="4.2" cy="6.4" r="0.35" fill={color} />
          <circle cx="6" cy="6.4" r="0.35" fill={color} />
        </>
      )}
      {kind === "noBleach" && <path d="M5 1.5 9 8.5H1Z M1.5 1.5l7 7M8.5 1.5l-7 7" />}
      {kind === "noDryer" && (
        <>
          <rect x="1" y="1" width="8" height="8" />
          <circle cx="5" cy="5" r="2.8" />
          <path d="M1 1l8 8M9 1 1 9" />
        </>
      )}
      {kind === "fragile" && <path d="M3 1h4l-.4 3.2A1.6 1.6 0 0 1 5 5.6 1.6 1.6 0 0 1 3.4 4.2ZM5 5.6V9M3.4 9h3.2" />}
      {kind === "up" && <path d="M3 9V4M7 9V4M1.8 5.2 3 3.6l1.2 1.6M5.8 5.2 7 3.6l1.2 1.6M1 9.4h8" />}
      {kind === "dry" && <path d="M1.2 5.2a3.8 3.8 0 0 1 7.6 0ZM5 5.2v3.2a.9.9 0 0 1-1.8 0M2.6 1.2l.5 1M5 .6v1M7.4 1.2l-.5 1" />}
    </g>
  );
}

export type TapeStyle = "black" | "white" | "kraft";
export const TAPE_STYLES: Record<TapeStyle, { label: string; bg: string; logo: string; edge: string }> = {
  black: { label: "Noir · logo blanc", bg: "#161513", logo: "#f8f6f0", edge: "rgba(255,255,255,0.08)" },
  white: { label: "Blanc · logo noir", bg: "#f7f5f0", logo: "#161513", edge: "rgba(0,0,0,0.1)" },
  kraft: { label: "Kraft · logo noir", bg: "#b8874f", logo: "#1d1712", edge: "rgba(0,0,0,0.12)" },
};

/** Printed closing tape width (mm). */
export const TAPE_W = 50;

/**
 * One continuous strip of tape: along the seam of the long flaps (length L),
 * folded over both edges and down the two short ends. The drop is long enough
 * to carry one whole wordmark, so no logo is ever cut by a fold.
 */
export function tapeDrop(H: number) {
  const lw = TAPE_W * 0.5 * WORDMARK_RATIO; // logo length at full size
  return Math.round(Math.min(H * 0.5, Math.max(Math.min(H * 0.35, 90), lw + 44)));
}

/**
 * Packing tape. Plain kraft / clear, or printed with the real KANSOTEX
 * wordmark. Logos are laid out per segment and centred on it (an odd count on
 * the top, so one always sits exactly in the middle); on a drop the logo reads
 * along the strip, as a real folded tape would.
 */
export function Tape({
  kind,
  style = "black",
  uid,
  x,
  y,
  w,
  h,
  vertical,
  dir = "down",
}: {
  kind: "kraft" | "clear" | "branded";
  style?: TapeStyle;
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vertical: boolean;
  /** Vertical segments only: the strip runs down (right end) or up (left end) from the fold. */
  dir?: "down" | "up";
}) {
  const len = vertical ? h : w;
  const thick = vertical ? w : h;
  const sheen = vertical ? (
    <rect x={x + thick * 0.18} y={y} width={thick * 0.16} height={h} fill="#ffffff" opacity="0.05" />
  ) : (
    <rect x={x} y={y + thick * 0.18} width={w} height={thick * 0.16} fill="#ffffff" opacity="0.05" />
  );
  if (kind !== "branded") {
    const bg = kind === "kraft" ? "#b98a55" : "rgba(255,255,255,0.3)";
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} fill={bg} />
        {sheen}
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={kind === "clear" ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.08)"} strokeWidth="0.5" />
      </g>
    );
  }
  const st = TAPE_STYLES[style] || TAPE_STYLES.black;
  const edge = Math.max(12, thick * 0.3);
  let lw = thick * 0.5 * WORDMARK_RATIO;
  if (len - 2 * edge < lw) lw = Math.max(0, len - 2 * edge);
  const lh = lw / WORDMARK_RATIO;
  const gap = Math.max(lw * 0.55, 36);
  let n = lw < 24 ? 0 : Math.max(1, Math.floor((len - 2 * edge + gap) / (lw + gap)));
  if (!vertical && n > 1 && n % 2 === 0) n -= 1;
  const start = (len - (n * lw + (n - 1) * gap)) / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={st.bg} />
      {sheen}
      {Array.from({ length: n }).map((_, i) => {
        const along = start + i * (lw + gap);
        if (!vertical) return <rect key={i} x={x + along} y={y + (thick - lh) / 2} width={lw} height={lh} fill={st.logo} mask={`url(#${uid}-wm)`} />;
        const cx = x + thick / 2;
        const cy = y + along + lw / 2;
        return (
          <g key={i} transform={`rotate(${dir === "down" ? 90 : -90} ${cx} ${cy})`}>
            <rect x={cx - lw / 2} y={cy - lh / 2} width={lw} height={lh} fill={st.logo} mask={`url(#${uid}-wm)`} />
          </g>
        );
      })}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={st.edge} strokeWidth="0.6" />
    </g>
  );
}

function PictoRow({ kinds, x, y, s, color, anchor = "start" }: { kinds: PictoKind[]; x: number; y: number; s: number; color: string; anchor?: "start" | "end" }) {
  const gap = s * 0.35;
  const total = kinds.length * s + (kinds.length - 1) * gap;
  const x0 = anchor === "end" ? x - total : x;
  return (
    <g>
      {kinds.map((k, i) => (
        <Picto key={k} kind={k} x={x0 + i * (s + gap)} y={y} s={s} color={color} />
      ))}
    </g>
  );
}

/** Printed fill-in zone that replaces handwritten marker notes on cartons. */
function IdZone({ x, y, w, h, color, bg }: { x: number; y: number; w: number; h: number; color: string; bg: string }) {
  const fs = Math.min(h * 0.085, 7.5);
  const head = fs * 2.1;
  const rowH = (h - head) / 3;
  const label = (t: string, xx: number, yy: number) => (
    <text x={xx} y={yy} fontSize={fs} fontFamily={SANS} fontWeight={600} letterSpacing={fs * 0.12} fill={color}>
      {t}
    </text>
  );
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={color} strokeWidth={0.9} />
      <rect x={x} y={y} width={w} height={head} fill={color} />
      <text x={x + fs} y={y + head * 0.66} fontSize={fs * 0.95} fontFamily={SANS} fontWeight={700} letterSpacing={fs * 0.22} fill={bg}>
        IDENTIFICATION DU COLIS
      </text>
      {[1, 2].map((i) => (
        <line key={i} x1={x} x2={x + w} y1={y + head + rowH * i} y2={y + head + rowH * i} stroke={color} strokeWidth={0.5} />
      ))}
      <line x1={x + w * 0.5} x2={x + w * 0.5} y1={y + head + rowH} y2={y + head + rowH * 3} stroke={color} strokeWidth={0.5} />
      {label("CONTENU", x + fs, y + head + fs * 1.5)}
      {label("TAILLE", x + fs, y + head + rowH + fs * 1.5)}
      {label("QUANTITÉ", x + w * 0.5 + fs, y + head + rowH + fs * 1.5)}
      {label("CLIENT / PROJET", x + fs, y + head + rowH * 2 + fs * 1.5)}
      {label("COLIS", x + w * 0.5 + fs, y + head + rowH * 2 + fs * 1.5)}
      <text x={x + w - fs} y={y + head + rowH * 3 - fs * 0.9} textAnchor="end" fontSize={fs * 1.6} fontFamily={SANS} fontWeight={300} fill={color}>
        /
      </text>
    </g>
  );
}

/**
 * Draws one face upright in a w×h millimetre box. Wrap in an <svg> that
 * includes <ArtDefs uid d/> (or use <FaceSvg/>).
 *
 * Brand rule: the "K" icon never sits on top of / next to the KANSOTEX
 * wordmark. The wordmark leads the main faces; the icon lives alone on the
 * secondary faces (sides, inside of the lid, seals).
 */
export function FaceArt({ face, w, h, d, uid, print = false }: { face: ArtFace; w: number; h: number; d: Design; uid: string; print?: boolean }) {
  const c = d.colors;
  const t = d.texts;
  const m = Math.min(w, h);
  const M = Math.max(10, Math.min(40, m * 0.09)); // safe margin
  const iconOnly = d.logo === "icon";
  const iconAlone = d.logo !== "wordmark"; // icon shown on its own faces
  const wallsPatterned = d.patternOn.walls;
  const isRsc = d.kind === "box" && d.box.structure === "rsc";

  // --- inside -----------------------------------------------------------------
  if (face === "inside" || face === "insideWall" || face === "insideBottom") {
    const show = d.box.printInside;
    const insideBg = show ? c.inside : d.kraft ? "#b88e60" : "#efe9de";
    const dd = show ? d : { ...d, colors: { ...c, inside: insideBg } };
    const fs = Math.min(m * 0.05, w * 0.03);
    return (
      <g>
        <Surface uid={uid} d={dd} w={w} h={h} inside patterned={show && d.patternOn.inside} />
        {face === "inside" && show && (
          <g>
            {iconAlone && <Icon uid={uid} d={d} cx={w / 2} cy={h * 0.3} size={m * 0.14} color={c.insideInk} plain />}
            {wrap(t.inside, w * 0.62, fs).map((line, i, arr) => (
              <text key={i} x={w / 2} y={h * 0.56 + (i - (arr.length - 1) / 2) * fs * 1.45} textAnchor="middle" fontSize={fs} fontFamily={SANS} fontStyle="italic" fontWeight={300} fill={c.insideInk}>
                {line}
              </text>
            ))}
          </g>
        )}
      </g>
    );
  }

  // The closing tape runs along the length of the carton (on the seam of the
  // long flaps), folds over the edges and drops down the two short ends.
  // The tape zone is reserved on the plan too (nothing printed under it), and
  // drawn there as a non-printing guide for the manufacturer.
  const hasTape = isRsc && d.box.tape !== "none";
  const drop = tapeDrop(h);
  const tape = !hasTape || (face !== "left" && face !== "right") ? null : print ? (
    <g>
      <rect x={w / 2 - TAPE_W / 2} y={0} width={TAPE_W} height={drop} fill="none" stroke="#8e24aa" strokeWidth="0.8" strokeDasharray="4 3" />
      <text x={w / 2} y={drop + 7} textAnchor="middle" fontSize={4.2} fontFamily={SANS} fill="#8e24aa">
        Scotch {TAPE_W} mm · non imprimé
      </text>
    </g>
  ) : (
      <g>
        <Tape kind={d.box.tape as "kraft" | "clear" | "branded"} style={d.box.tapeStyle} uid={uid} x={w / 2 - TAPE_W / 2} y={0} w={TAPE_W} h={drop} vertical dir={face === "right" ? "down" : "up"} />
        {/* soft shadow of the tape edge on the board */}
        <rect x={w / 2 - TAPE_W / 2} y={drop} width={TAPE_W} height={1.2} fill="#000" opacity="0.08" />
      </g>
    );

  if (face === "flap") return <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />;
  // Hot-foil only (no ink): the lid still carries the stamped marks, in foil.
  const foilOnly = d.kind === "box" && d.estimate.printing === "none" && d.foil !== "none" && d.foil !== "blind" && face === "lid";
  if (foilOnly) {
    const foil = FOILS.find((f) => f.id === d.foil);
    const tone = foil?.stops[Math.floor((foil.stops.length - 1) / 2)] || c.accent;
    return <FaceArt face="lid" w={w} h={h} d={{ ...d, estimate: { ...d.estimate, printing: "1c" as const }, colors: { ...c, ink: tone } }} uid={uid} print={print} />;
  }
  if (d.kind === "box" && d.estimate.printing === "none" && face !== "bottom") {
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={false} />
        {tape}
      </g>
    );
  }

  const handling: PictoKind[] = d.icons.fragile ? ["up", "dry", "fragile"] : [];
  const eco: PictoKind[] = [...(d.icons.recycle ? (["recycle"] as PictoKind[]) : []), ...(d.icons.madeIn ? (["madeIn"] as PictoKind[]) : [])];

  // --- shipping cartons (RSC): long sides → the wordmark, centred ---------------
  if (isRsc && (face === "front" || face === "back")) {
    const ps = Math.min(h * 0.1, 28);
    const idW = Math.min(w * 0.34, 230);
    const idH = Math.min(h * 0.34, 110);
    const showId = d.icons.idZone && face === "front";
    const qrS = Math.min(h * 0.22, 46);
    const showQr = face === "back" && d.icons.qr;
    const ecoS = Math.min(ps * 0.8, 20);
    const webFs = Math.max(4.5, Math.min(ps * 0.42, 11));
    // free band for the brand: between the top margin and the bottom row
    const bottomRow = Math.max(showId ? idH : 0, showQr ? qrS : 0, ecoS + 4);
    const top = M + (handling.length ? ps * 0.4 : 0);
    const bottom = h - M - bottomRow - M * 0.6;
    const band = Math.max(20, bottom - top);
    const hasTag = !!t.front;
    const wmW = Math.min(w * 0.52, (band * (hasTag ? 0.62 : 0.8)) * WORDMARK_RATIO, 520) * d.logoScale;
    const wmH = wmW / WORDMARK_RATIO;
    const tagFs = Math.max(4, Math.min(wmH * 0.26, 14));
    const iconS = Math.min(band * 0.7, w * 0.22) * d.logoScale;
    const blockH = (iconOnly ? iconS : wmH) + (hasTag ? tagFs * 2.4 : 0);
    const y0 = top + (band - blockH) / 2;
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {iconOnly ? <Icon uid={uid} d={d} cx={w / 2} cy={y0 + iconS / 2} size={iconS} color={c.ink} /> : <Wordmark uid={uid} d={d} x={w / 2 - wmW / 2} y={y0} w={wmW} color={c.ink} />}
        {hasTag && (
          <text x={w / 2} y={y0 + (iconOnly ? iconS : wmH) + tagFs * 2.1} textAnchor="middle" fontSize={tagFs} letterSpacing={tagFs * 0.32} fontFamily={SANS} fontWeight={500} fill={c.ink}>
            {t.front.toUpperCase()}
          </text>
        )}
        {handling.length > 0 && <PictoRow color={c.ink} kinds={handling} x={w - M} y={M} s={ps} anchor="end" />}
        {showId && <IdZone x={w - M - idW} y={h - M - idH} w={idW} h={idH} color={c.ink} bg={c.outside} />}
        {showQr && (
          <g>
            <QR x={w - M - qrS} y={h - M - qrS} size={qrS} text={d.qrUrl} color={d.kraft ? c.ink : "#161513"} bg={d.kraft ? c.outside : "#ffffff"} />
            <text x={w - M - qrS - 4} y={h - M - 2} textAnchor="end" fontSize={Math.max(3.5, qrS * 0.1)} fontFamily={SANS} fill={c.ink}>
              Scannez pour le suivi
            </text>
          </g>
        )}
        <g>
          <PictoRow color={c.ink} kinds={eco} x={M} y={h - M - ecoS} s={ecoS} />
          <text x={M + (eco.length ? eco.length * ecoS * 1.35 + 2 : 0)} y={h - M - ecoS / 2 + webFs * 0.36} fontSize={webFs} letterSpacing={webFs * 0.14} fontFamily={SANS} fontWeight={500} fill={c.ink}>
            KANSOTEX.COM
          </text>
        </g>
        {tape}
      </g>
    );
  }

  // --- shipping cartons (RSC): short sides → the icon, alone, clear of the tape --
  if (isRsc && (face === "left" || face === "right")) {
    const ps = Math.min(h * 0.1, 28);
    const below = hasTape ? drop + M * 0.8 : M;
    const room = h - below - M;
    // enough room under the tape: centre the icon there; otherwise put it beside the tape
    const under = room >= Math.min(w, h) * 0.3;
    const size = (under ? Math.min(w * 0.34, room * 0.8, 200) : Math.min((w - TAPE_W) / 2 - M * 1.5, h * 0.4)) * d.logoScale;
    const cx = under ? w / 2 : (w / 2 - TAPE_W / 2) / 2;
    const cy = under ? below + room / 2 : h / 2;
    const wmW = Math.min(w * 0.5, 320);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {iconAlone ? (
          size > 12 && <Icon uid={uid} d={d} cx={cx} cy={cy} size={size} color={c.ink} />
        ) : (
          <Wordmark uid={uid} d={d} x={w / 2 - wmW / 2} y={under ? below + room / 2 - wmW / WORDMARK_RATIO / 2 : h * 0.62} w={wmW} color={c.ink} />
        )}
        {face === "right" && handling.length > 0 && <PictoRow color={c.ink} kinds={handling} x={w - M} y={M} s={ps} anchor="end" />}
        {tape}
      </g>
    );
  }

  // --- retail boxes -----------------------------------------------------------------
  if (face === "lid") {
    const wmW = Math.min(w * 0.56, h * 1.7) * d.logoScale;
    const wmH = wmW / WORDMARK_RATIO;
    const iconS = Math.min(w, h) * 0.24 * d.logoScale;
    const subFs = Math.max(3.2, Math.min(m * 0.028, 7));
    const inset = M * 0.6;
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={d.patternOn.lid} />
        {d.frame && <rect x={inset} y={inset} width={w - 2 * inset} height={h - 2 * inset} fill="none" stroke={c.accent} strokeWidth="0.45" opacity="0.8" />}
        {t.lid && (
          <text x={w / 2} y={M + subFs} textAnchor="middle" fontSize={subFs} letterSpacing={subFs * 0.4} fontFamily={displayFamily(t.lid)} fill={c.ink} opacity="0.8">
            {t.lid}
          </text>
        )}
        {iconOnly ? <Icon uid={uid} d={d} cx={w / 2} cy={h / 2} size={iconS} color={c.ink} /> : <Wordmark uid={uid} d={d} x={w / 2 - wmW / 2} y={h / 2 - wmH / 2} w={wmW} color={c.ink} />}
        {t.lidSub && (
          <text x={w / 2} y={h - M} textAnchor="middle" fontSize={subFs} letterSpacing={subFs * 0.45} fontFamily={SANS} fontWeight={500} fill={c.ink} opacity="0.75">
            {t.lidSub.toUpperCase()}
          </text>
        )}
      </g>
    );
  }

  if (face === "front") {
    const fs = Math.min(h * 0.11, w * 0.028);
    const lines = wrap(t.front, w * 0.7, fs, 0.55).slice(0, 2);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {lines.map((line, i, arr) => (
          <text key={i} x={w / 2} y={h / 2 + (i - (arr.length - 1) / 2) * fs * 1.4 + fs * 0.35} textAnchor="middle" fontSize={fs} letterSpacing={fs * 0.04} fontFamily={SANS} fontWeight={400} fill={c.ink}>
            {line}
          </text>
        ))}
      </g>
    );
  }

  if (face === "back") {
    const fs = Math.min(h * 0.075, w * 0.02);
    const hasQr = d.icons.qr;
    const textW = hasQr ? w * 0.58 : w * 0.8;
    const lines = wrap(t.back, textW, fs, 0.53).slice(0, 5);
    const qrS = Math.min(h * 0.5, w * 0.16);
    const care: PictoKind[] = d.icons.care ? ["wash", "noBleach", "iron", "noDryer"] : [];
    const ps = Math.min(h * 0.12, 9);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {lines.map((line, i) => (
          <text key={i} x={M} y={M + fs + i * fs * 1.45} fontSize={fs} fontFamily={SANS} fill={c.ink} opacity="0.88">
            {line}
          </text>
        ))}
        <PictoRow color={c.ink} kinds={[...care, ...eco, ...handling]} x={M} y={h - M - ps} s={ps} />
        {hasQr && <QR x={w - M - qrS} y={h / 2 - qrS / 2} size={qrS} text={d.qrUrl} color="#161513" bg="#ffffff" />}
      </g>
    );
  }

  if (face === "left" || face === "right") {
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {face === "left" && iconAlone && <Icon uid={uid} d={d} cx={w / 2} cy={h / 2} size={Math.min(h * 0.42, w * 0.3)} color={d.kraft ? c.ink : c.accent} />}
        {face === "right" && (
          <text x={w / 2} y={h / 2 + 2} textAnchor="middle" fontSize={Math.max(3.5, Math.min(h * 0.08, 7))} letterSpacing={2} fontFamily={SANS} fill={c.ink} opacity="0.8">
            {t.side ? t.side : "KANSOTEX.COM"}
          </text>
        )}
      </g>
    );
  }

  if (face === "bottom") {
    const fs = Math.max(4, m * 0.03);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={false} />
        <text x={w / 2} y={h * 0.5} textAnchor="middle" fontSize={fs} fontFamily={SANS} fill={c.ink} opacity="0.8">
          {t.bottom}
        </text>
        <PictoRow color={c.ink} kinds={eco} x={w / 2 - (eco.length * fs * 2.4) / 2} y={h * 0.56} s={fs * 2} />
      </g>
    );
  }

  // lid skirts (coffret): sober, the icon alone on the left skirt
  return (
    <g>
      <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
      {face === "lidSkirtFront" && t.lidSub && (
        <text x={w / 2} y={h / 2 + 1.5} textAnchor="middle" fontSize={Math.max(3, Math.min(h * 0.16, 5))} letterSpacing={2} fontFamily={SANS} fill={c.ink} opacity="0.75">
          {t.lidSub.toUpperCase()}
        </text>
      )}
      {face === "lidSkirtLeft" && iconAlone && <Icon uid={uid} d={d} cx={w / 2} cy={h / 2} size={h * 0.46} color={c.accent} />}
    </g>
  );
}

/** Self-contained SVG for one face (used by the 3D faces and thumbnails). */
export function FaceSvg({ face, w, h, d, className, style }: { face: ArtFace; w: number; h: number; d: Design; className?: string; style?: React.CSSProperties }) {
  const uid = useUid("f");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className} style={style} xmlns="http://www.w3.org/2000/svg">
      <ArtDefs uid={uid} d={d} />
      <FaceArt face={face} w={w} h={h} d={d} uid={uid} />
    </svg>
  );
}
