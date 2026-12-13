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
  const { d, size: n } = qrPath(text || "https://www.kansotex.com");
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
export function Picto({ kind, x, y, s, color }: { kind: "recycle" | "madeIn" | "wash" | "iron" | "noBleach" | "noDryer" | "fragile" | "up"; x: number; y: number; s: number; color: string }) {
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
    </g>
  );
}

/** Packing tape strip (kraft, clear or printed KANSOTEX), drawn along a rectangle. */
export function Tape({ kind, x, y, w, h, vertical }: { kind: "kraft" | "clear" | "branded"; x: number; y: number; w: number; h: number; vertical: boolean }) {
  const bg = kind === "kraft" ? "#b98a55" : kind === "clear" ? "rgba(255,255,255,0.28)" : "#161513";
  const len = vertical ? h : w;
  const thick = vertical ? w : h;
  const n = Math.max(1, Math.floor(len / 70));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={bg} />
      {kind === "clear" && <rect x={x} y={y} width={w} height={h} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.4" />}
      {kind === "branded" &&
        Array.from({ length: n }).map((_, i) => {
          const c = ((i + 0.5) * len) / n;
          return (
            <text
              key={i}
              x={vertical ? x + thick / 2 : x + c}
              y={vertical ? y + c : y + thick / 2}
              transform={vertical ? `rotate(90 ${x + thick / 2} ${y + c})` : undefined}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={thick * 0.32}
              letterSpacing={thick * 0.08}
              fontFamily="var(--font-termina), Termina, Arial, sans-serif"
              fill="#c5a059"
            >
              KANSOTEX
            </text>
          );
        })}
    </g>
  );
}

function FoilLine({ uid, d, x1, x2, y, color }: { uid: string; d: Design; x1: number; x2: number; y: number; color: string }) {
  const fill = d.foil !== "none" && d.foil !== "blind" ? `url(#${uid}-foil)` : color;
  return <rect x={x1} y={y} width={x2 - x1} height={0.5} fill={fill} />;
}

/**
 * Draws one face upright in a w×h millimetre box. Wrap in an <svg> that
 * includes <ArtDefs uid d/> (or use <FaceSvg/>).
 */
export function FaceArt({ face, w, h, d, uid, print = false }: { face: ArtFace; w: number; h: number; d: Design; uid: string; print?: boolean }) {
  const c = d.colors;
  const t = d.texts;
  const m = Math.min(w, h);

  if (face === "inside" || face === "insideWall" || face === "insideBottom") {
    const show = d.box.printInside;
    const insideBg = show ? c.inside : d.kraft ? "#b88e60" : "#efe9de";
    const dd = show ? d : { ...d, colors: { ...c, inside: insideBg } };
    return (
      <g>
        <Surface uid={uid} d={dd} w={w} h={h} inside patterned={show && d.patternOn.inside} />
        {face === "inside" && show && (
          <g>
            <Icon uid={uid} d={d} cx={w / 2} cy={h * 0.3} size={m * 0.16} color={c.insideInk} plain />
            {wrap(t.inside, w * 0.7, m * 0.055).map((line, i, arr) => (
              <text
                key={i}
                x={w / 2}
                y={h * 0.56 + (i - (arr.length - 1) / 2) * m * 0.075}
                textAnchor="middle"
                fontSize={m * 0.055}
                fontFamily={SANS}
                fontStyle="italic"
                fontWeight={300}
                fill={c.insideInk}
              >
                {line}
              </text>
            ))}
            <text x={w / 2} y={h * 0.84} textAnchor="middle" fontSize={m * 0.03} letterSpacing={m * 0.012} fontFamily={SANS} fontWeight={600} fill={c.insideInk} opacity="0.75">
              MAISON KANSOTEX · MARRAKECH
            </text>
          </g>
        )}
      </g>
    );
  }

  const wallsPatterned = d.patternOn.walls;
  const isRsc = d.kind === "box" && d.box.structure === "rsc";
  const tape = !print && isRsc && d.box.tape !== "none" && (face === "front" || face === "back") ? (
    <Tape kind={d.box.tape as "kraft" | "clear" | "branded"} x={w / 2 - 24} y={0} w={48} h={Math.min(70, h * 0.35)} vertical />
  ) : null;
  if (face === "flap") return <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />;
  if (d.kind === "box" && d.estimate.printing === "none" && face !== "bottom") {
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={false} />
        {tape}
      </g>
    );
  }

  if (face === "lid") {
    const showIcon = d.logo !== "wordmark";
    const showWord = d.logo !== "icon";
    const ls = d.logoScale;
    const wmW = Math.min(w * 0.46, h * 1.6) * ls;
    const wmH = wmW / WORDMARK_RATIO;
    const iconS = m * 0.2 * ls;
    const block = (showIcon ? iconS + m * 0.06 : 0) + (showWord ? wmH : 0);
    const top = h / 2 - block / 2 - m * 0.02;
    const iconCy = top + iconS / 2;
    const wmY = top + (showIcon ? iconS + m * 0.06 : 0);
    const inset = m * 0.055;
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={d.patternOn.lid} />
        <rect x={inset} y={inset} width={w - 2 * inset} height={h - 2 * inset} fill="none" stroke={c.accent} strokeWidth="0.45" opacity="0.8" />
        {t.lid && (
          <text x={w / 2} y={inset + m * 0.09} textAnchor="middle" fontSize={m * 0.032} letterSpacing={m * 0.014} fontFamily={displayFamily(t.lid)} fill={c.ink} opacity="0.85">
            {t.lid}
          </text>
        )}
        {showIcon && <Icon uid={uid} d={d} cx={w / 2} cy={iconCy} size={iconS} color={c.accent} />}
        {showWord && <Wordmark uid={uid} d={d} x={w / 2 - wmW / 2} y={wmY} w={wmW} color={c.ink} />}
        {t.lidSub && (
          <text x={w / 2} y={h - inset - m * 0.07} textAnchor="middle" fontSize={m * 0.03} letterSpacing={m * 0.01} fontFamily={SANS} fontWeight={500} fill={c.ink} opacity="0.75">
            {t.lidSub.toUpperCase()}
          </text>
        )}
      </g>
    );
  }

  if (face === "front" && isRsc) {
    const wmW = Math.min(w * 0.46, h * 1.5) * d.logoScale;
    const wmH = wmW / WORDMARK_RATIO;
    const fs = Math.min(h * 0.06, w * 0.026);
    const showIcon = d.logo !== "wordmark";
    const iconS = Math.min(h * 0.16, w * 0.09) * d.logoScale;
    const blockH = wmH + (showIcon ? iconS + 6 : 0) + (t.front ? fs * 2.6 : 0);
    const tapeH = d.box.tape !== "none" ? Math.min(70, h * 0.35) + 6 : 0;
    const top = Math.max(tapeH, h * 0.5 - blockH / 2);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {showIcon && <Icon uid={uid} d={d} cx={w / 2} cy={top + iconS / 2} size={iconS} color={c.ink} />}
        {d.logo !== "icon" && <Wordmark uid={uid} d={d} x={w / 2 - wmW / 2} y={top + (showIcon ? iconS + 6 : 0)} w={wmW} color={c.ink} />}
        {t.front && (
          <text x={w / 2} y={top + (showIcon ? iconS + 6 : 0) + wmH + fs * 2.2} textAnchor="middle" fontSize={fs} letterSpacing={fs * 0.12} fontFamily={SANS} fontWeight={500} fill={c.ink}>
            {t.front}
          </text>
        )}
        {d.icons.fragile && <Picto kind="up" x={w - Math.min(h * 0.14, 22) - 8} y={8} s={Math.min(h * 0.14, 22)} color={c.ink} />}
        {tape}
      </g>
    );
  }

  if (face === "front") {
    const fs = Math.min(h * 0.17, w * 0.042);
    const lines = wrap(t.front, w * 0.8, fs, 0.55);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {lines.slice(0, 2).map((line, i, arr) => (
          <text key={i} x={w / 2} y={h * 0.5 + (i - (arr.length - 1) / 2) * fs * 1.25 + fs * 0.35} textAnchor="middle" fontSize={fs} fontFamily={displayFamily(line)} fontWeight={500} fill={c.ink}>
            {line}
          </text>
        ))}
        <FoilLine uid={uid} d={d} x1={w / 2 - m * 0.12} x2={w / 2 + m * 0.12} y={h * 0.5 + (lines.length > 1 ? fs * 1.3 : fs * 0.8)} color={c.accent} />
        <Icon uid={uid} d={d} cx={w - m * 0.18} cy={h - m * 0.16} size={m * 0.12} color={c.accent} />
        {tape}
      </g>
    );
  }

  if (face === "back") {
    const fs = Math.min(h * 0.085, w * 0.022);
    const hasQr = d.icons.qr;
    const textW = hasQr ? w * 0.6 : w * 0.82;
    const lines = wrap(t.back, textW, fs, 0.53).slice(0, 5);
    const qrS = Math.min(h * 0.56, w * 0.2);
    const pictos: ("recycle" | "madeIn" | "wash" | "iron" | "noBleach" | "noDryer" | "fragile")[] = [];
    if (d.icons.recycle) pictos.push("recycle");
    if (d.icons.madeIn) pictos.push("madeIn");
    if (d.icons.care) pictos.push("wash", "noBleach", "iron", "noDryer");
    if (d.icons.fragile) pictos.push("fragile");
    const ps = Math.min(h * 0.13, 8);
    const left = hasQr ? w * 0.07 : (w - textW) / 2;
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        <Wordmark uid={uid} d={d} x={left} y={h * 0.14} w={Math.min(w * 0.18, h * 0.9)} color={c.ink} />
        {lines.map((line, i) => (
          <text key={i} x={left} y={h * 0.36 + i * fs * 1.35} fontSize={fs} fontFamily={SANS} fill={c.ink} opacity="0.88">
            {line}
          </text>
        ))}
        <g>
          {pictos.map((p, i) => (
            <Picto key={p} kind={p} x={left + i * (ps + 2.4)} y={h - ps - h * 0.1} s={ps} color={c.ink} />
          ))}
          <text x={left + pictos.length * (ps + 2.4) + 1} y={h - h * 0.1 - ps * 0.3} fontSize={ps * 0.45} fontFamily={SANS} fill={c.ink} opacity="0.75">
            kansotex.com
          </text>
        </g>
        {hasQr && (
          <g>
            <QR x={w - w * 0.07 - qrS} y={h / 2 - qrS / 2 - h * 0.04} size={qrS} text={d.qrUrl} color={d.kraft ? c.ink : "#161513"} bg={d.kraft ? c.outside : "#ffffff"} />
            <text x={w - w * 0.07 - qrS / 2} y={h / 2 + qrS / 2 + h * 0.06} textAnchor="middle" fontSize={qrS * 0.1} fontFamily={SANS} fontWeight={600} letterSpacing={qrS * 0.02} fill={c.ink}>
              SCANNEZ-MOI
            </text>
          </g>
        )}
        {tape}
      </g>
    );
  }

  if (face === "left" || face === "right") {
    const fs = Math.min(h * 0.14, w * 0.05);
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
        {face === "left" ? (
          <g>
            <Icon uid={uid} d={d} cx={w / 2} cy={h * 0.34} size={Math.min(h * 0.28, w * 0.18)} color={c.accent} />
            <text x={w / 2} y={h * 0.72} textAnchor="middle" fontSize={fs} letterSpacing={fs * 0.35} fontFamily={displayFamily(t.side)} fill={c.ink}>
              {t.side}
            </text>
          </g>
        ) : (
          <g>
            <Wordmark uid={uid} d={d} x={w / 2 - Math.min(w * 0.5, h * 1.8) / 2} y={h * 0.38} w={Math.min(w * 0.5, h * 1.8)} color={c.ink} />
            {d.icons.fragile && <Picto kind="up" x={w - h * 0.32} y={h * 0.12} s={h * 0.2} color={c.ink} />}
            <text x={w / 2} y={h * 0.78} textAnchor="middle" fontSize={fs * 0.7} letterSpacing={fs * 0.2} fontFamily={SANS} fill={c.ink} opacity="0.8">
              WWW.KANSOTEX.COM
            </text>
          </g>
        )}
      </g>
    );
  }

  if (face === "bottom") {
    const fs = m * 0.035;
    return (
      <g>
        <Surface uid={uid} d={d} w={w} h={h} patterned={false} />
        <Icon uid={uid} d={d} cx={w / 2} cy={h * 0.42} size={m * 0.14} color={c.ink} plain />
        <text x={w / 2} y={h * 0.62} textAnchor="middle" fontSize={fs} fontFamily={SANS} fill={c.ink} opacity="0.8">
          {t.bottom}
        </text>
        {d.icons.recycle && <Picto kind="recycle" x={w / 2 - fs * 1.2} y={h * 0.68} s={fs * 2.4} color={c.ink} />}
      </g>
    );
  }

  // lid skirts (coffret)
  return (
    <g>
      <Surface uid={uid} d={d} w={w} h={h} patterned={wallsPatterned} />
      {face === "lidSkirtFront" && <Wordmark uid={uid} d={d} x={w / 2 - Math.min(w * 0.22, h * 2.6) / 2} y={h / 2 - Math.min(w * 0.22, h * 2.6) / WORDMARK_RATIO / 2} w={Math.min(w * 0.22, h * 2.6)} color={c.ink} />}
      {face === "lidSkirtLeft" && <Icon uid={uid} d={d} cx={w / 2} cy={h / 2} size={h * 0.5} color={c.accent} />}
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
