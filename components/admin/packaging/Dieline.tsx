"use client";

import { forwardRef } from "react";
import type { Design } from "./brand";
import { BOARDS, STRUCTURES, FOILS } from "./brand";
import { ArtDefs, FaceArt, Wordmark, useUid, SANS, type ArtFace } from "./faces";
import { buildDieline, type Dieline as DL, type Pt } from "./geometry";

// =============================================================================
// 2D production plan: printed art + cut / fold lines + dimensions + title
// block. Units are millimetres (1:1), "vue côté impression".
// =============================================================================

export type Layers = { art: boolean; cut: boolean; fold: boolean; dims: boolean; labels: boolean };
const CUT = "#e1251b";
const FOLD = "#1565c0";

const poly = (pts: Pt[]) => pts.map((p) => p.join(",")).join(" ");

export const Dieline = forwardRef<SVGSVGElement, { d: Design; name: string; reference: string; layers: Layers; className?: string }>(function Dieline(
  { d, name, reference, layers, className },
  ref
) {
  const uid = useUid("d");
  const dl: DL = buildDieline(d);
  const k = Math.max(1, Math.max(dl.bounds.w, dl.bounds.h) / 420); // annotation scale for big sheets
  const pad = 22 * k;
  const block = 46 * k;
  const vx = dl.bounds.x - pad;
  const vy = dl.bounds.y - pad;
  const vw = Math.max(dl.bounds.w + pad * 2, 300);
  const vh = dl.bounds.h + pad * 2 + block;
  const by = dl.bounds.y + dl.bounds.h + pad * 0.6;
  const board = BOARDS.find((b) => b.id === d.box.board)?.label || d.box.board;
  const structure = STRUCTURES.find((s) => s.id === d.box.structure)?.label || d.box.structure;
  const foil = FOILS.find((f) => f.id === d.foil)?.label || "";

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      className={className}
      data-mm-width={vw}
      data-mm-height={vh}
      style={{ background: "#ffffff" }}
    >
      <ArtDefs uid={uid} d={d} />
      <defs>
        {dl.pieces.map((p) => (
          <clipPath key={p.id} id={`${uid}-c-${p.id}`}>
            <polygon points={poly(p.pts)} />
          </clipPath>
        ))}
      </defs>
      <rect x={vx} y={vy} width={vw} height={vh} fill="#ffffff" />

      {/* Art + bleed */}
      {layers.art &&
        dl.pieces.map((p) => {
          const color = d.colors.outside;
          return (
            <g key={p.id}>
              <polygon points={poly(p.pts)} fill={color} stroke={color} strokeWidth="6" strokeLinejoin="round" />
              <g clipPath={`url(#${uid}-c-${p.id})`}>
                {p.art ? (
                  <ArtPlaced art={p.art} d={d} uid={uid} />
                ) : (
                  <g>
                    <polygon points={poly(p.pts)} fill={color} />
                    {d.patternOn.walls && d.pattern !== "none" && <polygon points={poly(p.pts)} fill={`url(#${uid}-${d.pattern})`} opacity={d.patternOpacity} />}
                  </g>
                )}
              </g>
            </g>
          );
        })}
      {!layers.art && dl.pieces.map((p) => <polygon key={p.id} points={poly(p.pts)} fill="#faf8f5" />)}

      {/* Folds then cuts */}
      {layers.fold && (
        <g stroke={FOLD} strokeWidth="1.3" strokeDasharray="7 4" fill="none" vectorEffect="non-scaling-stroke">
          {dl.folds.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}
      {layers.cut && (
        <g stroke={CUT} strokeWidth="1.5" fill="none" strokeLinecap="round">
          {dl.cuts.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}

      {layers.labels &&
        dl.pieces
          .filter((p) => p.art && p.art.face !== "flap")
          .map((p) => {
            const a = p.art!;
            return (
              <g key={`l-${p.id}`}>
                <rect x={a.x + a.w / 2 - ((p.label.length * 1.9 + 6) * k) / 2} y={a.y + a.h - 9 * k} width={(p.label.length * 1.9 + 6) * k} height={6 * k} rx={3 * k} fill="#ffffff" opacity="0.92" />
                <text x={a.x + a.w / 2} y={a.y + a.h - 4.7 * k} textAnchor="middle" fontSize={3.4 * k} fontFamily={SANS} fontWeight={600} fill="#161513">
                  {p.label}
                </text>
              </g>
            );
          })}

      {layers.dims &&
        dl.dims.map((m, i) => {
          const vertical = !!m.vertical;
          const off = 9 * k;
          const a: Pt = vertical ? [m.a[0] + off, m.a[1]] : [m.a[0], m.a[1] + off];
          const b: Pt = vertical ? [m.b[0] + off, m.b[1]] : [m.b[0], m.b[1] + off];
          const cx = (a[0] + b[0]) / 2;
          const cy = (a[1] + b[1]) / 2;
          return (
            <g key={i} stroke="#161513" strokeWidth={0.3 * k} fill="#161513">
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
              {vertical ? (
                <>
                  <line x1={a[0] - 2 * k} y1={a[1]} x2={a[0] + 2 * k} y2={a[1]} />
                  <line x1={b[0] - 2 * k} y1={b[1]} x2={b[0] + 2 * k} y2={b[1]} />
                </>
              ) : (
                <>
                  <line x1={a[0]} y1={a[1] - 2 * k} x2={a[0]} y2={a[1] + 2 * k} />
                  <line x1={b[0]} y1={b[1] - 2 * k} x2={b[0]} y2={b[1] + 2 * k} />
                </>
              )}
              <g transform={vertical ? `translate(${cx} ${cy}) rotate(-90) scale(${k})` : `translate(${cx} ${cy}) scale(${k})`}>
                <rect x={-m.label.length * 1.15 - 2} y={-3.4} width={m.label.length * 2.3 + 4} height={6.2} rx={1.5} fill="#ffffff" stroke="none" />
                <text y={1.4} textAnchor="middle" fontSize={3.6} fontFamily={SANS} fontWeight={600} stroke="none">
                  {m.label}
                </text>
              </g>
            </g>
          );
        })}

      {/* Title block */}
      <g transform={`translate(${vx + pad * 0.6} ${by}) scale(${k})`}>
        <rect width={(vw - pad * 1.2) / k} height={block / k - 6} fill="#ffffff" stroke="#161513" strokeWidth="0.35" />
        <rect width={48} height={block / k - 6} fill="#161513" />
        <Wordmark uid={uid} d={{ ...d, foil: "none" }} x={6} y={17} w={36} color="#f8f6f0" />
        <g fontFamily={SANS} fill="#161513">
          <text x={54} y={8} fontSize={4.2} fontWeight={700}>
            {name || "Design sans titre"}
          </text>
          <text x={54} y={14} fontSize={3}>
            Réf. {reference} · {structure} · {d.box.L} × {d.box.W} × {d.box.H} mm (intérieur L × l × h)
          </text>
          <text x={54} y={19.5} fontSize={3}>
            Support : {board} · Impression : {d.estimate.printing === "cmyk" ? "CMJN" : d.estimate.printing === "none" ? "aucune" : d.estimate.printing.replace("c", " couleur(s)")}
            {d.box.printInside ? " + intérieur" : ""} · Finition : {d.estimate.lamination === "none" ? "sans" : d.estimate.lamination === "soft" ? "soft-touch" : "pelliculage mat"}
            {d.foil !== "none" ? ` · ${foil}` : ""}
          </text>
          <text x={54} y={25} fontSize={3}>
            Couleurs : extérieur {d.colors.outside.toUpperCase()} · encre {d.colors.ink.toUpperCase()} · accent {d.colors.accent.toUpperCase()} · intérieur {d.colors.inside.toUpperCase()}
          </text>
          <text x={54} y={31} fontSize={2.8} opacity="0.75">
            Vue côté impression · échelle 1:1 · cotes en mm · fond perdu 3 mm inclus · {new Date().toLocaleDateString("fr-FR")}
          </text>
          <g transform={`translate(${(vw - pad * 1.2) / k - 78} 6)`}>
            <line x1={0} y1={2} x2={10} y2={2} stroke={CUT} strokeWidth="0.6" />
            <text x={13} y={3.2} fontSize={3}>
              Coupe
            </text>
            <line x1={0} y1={9} x2={10} y2={9} stroke={FOLD} strokeWidth="0.6" strokeDasharray="3 2" />
            <text x={13} y={10.2} fontSize={3}>
              Pli (rainage)
            </text>
            <rect x={0} y={14.5} width={10} height={4} fill={d.colors.outside} stroke="#161513" strokeWidth="0.2" />
            <text x={13} y={18} fontSize={3}>
              Zone imprimée
            </text>
            {d.kind === "box" && d.box.structure === "rsc" && d.box.tape !== "none" && (
              <>
                <rect x={44} y={0.5} width={10} height={3} fill="none" stroke="#8e24aa" strokeWidth="0.4" strokeDasharray="1.5 1" />
                <text x={57} y={3.2} fontSize={3}>
                  Pose du scotch
                </text>
              </>
            )}
            <text x={0} y={27} fontSize={2.8} opacity="0.75">
              Coupe totale {(dl.cutLength / 1000).toFixed(2)} m · {dl.sheetArea.toFixed(3)} m²
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
});

function ArtPlaced({ art, d, uid }: { art: NonNullable<DL["pieces"][number]["art"]>; d: Design; uid: string }) {
  const rotated = art.rotate === 90 || art.rotate === -90;
  const uw = rotated ? art.h : art.w;
  const uh = rotated ? art.w : art.h;
  const cx = art.x + art.w / 2;
  const cy = art.y + art.h / 2;
  // extend 3 mm bleed beyond the panel on every side
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${art.rotate}) translate(${-uw / 2} ${-uh / 2})`}>
      <g transform="translate(-3 -3)">
        <svg x={0} y={0} width={uw + 6} height={uh + 6} viewBox={`-3 -3 ${uw + 6} ${uh + 6}`} overflow="visible">
          <FaceArt face={art.face as ArtFace} w={uw} h={uh} d={d} uid={uid} print />
        </svg>
      </g>
    </g>
  );
}

export { buildDieline };
