"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Design } from "./brand";
import { BOARDS } from "./brand";
import { FaceSvg, Icon, ArtDefs, Tape, TAPE_W, useUid, type ArtFace } from "./faces";
import { coffretSkirt } from "./geometry";

// =============================================================================
// Real-time 3D box (CSS 3D, vector faces): drag to rotate, open the lid,
// see the inside print, tissue paper and thank-you card.
// =============================================================================

type Props = { d: Design; open: number; autoRotate: boolean; zoom: number; view: { rx: number; ry: number } | null; stage: "studio" | "dark" | "linen" };

const STAGES: Record<Props["stage"], CSSProperties> = {
  studio: { background: "radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f4efe6 55%, #e7dfd1 100%)" },
  dark: { background: "radial-gradient(120% 90% at 50% 30%, #3a3631 0%, #1d1b18 60%, #0f0e0c 100%)" },
  linen: {
    background:
      "repeating-linear-gradient(0deg, rgba(0,0,0,0.018) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.018) 0 1px, transparent 1px 3px), radial-gradient(120% 90% at 50% 35%, #f6f1e7 0%, #e9e0cf 100%)",
  },
};

function Side({ w, h, style, outer, inner, light = 0, flipInner = "y" }: { w: number; h: number; style: CSSProperties; outer: ReactNode; inner?: ReactNode; light?: number; flipInner?: "x" | "y" }) {
  const shade = light >= 0 ? `rgba(255,255,255,${light})` : `rgba(0,0,0,${-light})`;
  return (
    <div style={{ position: "absolute", width: w, height: h, transformStyle: "preserve-3d", ...style }}>
      <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
        {outer}
        <div style={{ position: "absolute", inset: 0, background: shade, pointerEvents: "none" }} />
      </div>
      {inner && (
        <div style={{ position: "absolute", inset: 0, transform: flipInner === "x" ? "rotateX(180deg)" : "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
          {inner}
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.12)", pointerEvents: "none" }} />
        </div>
      )}
    </div>
  );
}

const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" };

export function Box3D({ d, open, autoRotate, zoom, view, stage }: Props) {
  const [rot, setRot] = useState({ rx: -24, ry: -34 });
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const raf = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(640);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setVw(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (view) queueMicrotask(() => setRot(view));
  }, [view]);

  useEffect(() => {
    if (!autoRotate) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (!drag.current) setRot((r) => ({ ...r, ry: r.ry + dt * 0.012 }));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [autoRotate]);

  const { L, W, H, structure } = d.box;
  const stageH = Math.min(520, Math.max(340, vw * 0.62));
  const base = Math.min(vw * 0.5, stageH * 0.62) / Math.max(L, W * 0.95, H * 1.6);
  const s = base * zoom;
  const X = L * s;
  const Y = H * s;
  const Z = W * s;
  const angle = open * (structure === "coffret" ? 0 : 108);

  const outerFace = (face: ArtFace, w: number, h: number) => <FaceSvg face={face} w={w} h={h} d={d} style={fill} />;
  const innerFace = (face: ArtFace, w: number, h: number) => <FaceSvg face={face} w={w} h={h} d={d} style={fill} />;

  const center = (w: number, h: number, transform: string): CSSProperties => ({ left: "50%", top: "50%", marginLeft: -w / 2, marginTop: -h / 2, transform });

  // lid (mailer / tuck): hinged at the back-top edge
  const T = structure === "tuck" ? 15 : Math.max(20, Math.min(H - 6, 60));
  const t = BOARDS.find((b) => b.id === d.box.board)?.thickness || 2;
  const hs = coffretSkirt(H);
  const Lx = (L + 2 * t + 1) * s;
  const Wz = (W + 2 * t + 1) * s;
  const S = hs * s;
  const lift = open * (Y * 0.9 + 40);
  const F = (W / 2 + 1) * s;

  const onDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, rx: rot.rx, ry: rot.ry };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    setRot({ ry: g.ry + (e.clientX - g.x) * 0.45, rx: Math.max(-85, Math.min(12, g.rx - (e.clientY - g.y) * 0.35)) });
  };
  const onUp = () => (drag.current = null);

  const innerOn = open > 0.02;
  const uid = useUid("c");

  return (
    <div
      ref={wrapRef}
      className="relative w-full cursor-grab select-none overflow-hidden rounded-2xl touch-none active:cursor-grabbing"
      style={{ height: stageH, ...STAGES[stage] }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div style={{ position: "absolute", inset: 0, perspective: 1500, perspectiveOrigin: "50% 38%" }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "56%",
            width: 0,
            height: 0,
            transformStyle: "preserve-3d",
            transform: `rotateX(${rot.rx}deg) rotateY(${rot.ry}deg)`,
          }}
        >
          {/* floor shadow */}
          <div
            style={{
              position: "absolute",
              ...center(X * 1.7, Z * 1.7, `translateY(${Y / 2 + 1}px) rotateX(90deg)`),
              width: X * 1.7,
              height: Z * 1.7,
              background: `radial-gradient(closest-side, rgba(0,0,0,${stage === "dark" ? 0.55 : 0.32}), rgba(0,0,0,0.12) 60%, transparent)`,
              filter: "blur(6px)",
            }}
          />
          {/* walls */}
          <Side w={X} h={Y} style={center(X, Y, `translateZ(${Z / 2}px)`)} outer={outerFace("front", L, H)} inner={innerOn ? innerFace("insideWall", L, H) : undefined} light={0.03} />
          <Side w={X} h={Y} style={center(X, Y, `rotateY(180deg) translateZ(${Z / 2}px)`)} outer={outerFace("back", L, H)} inner={innerOn ? innerFace("insideWall", L, H) : undefined} light={-0.16} />
          <Side w={Z} h={Y} style={center(Z, Y, `rotateY(90deg) translateZ(${X / 2}px)`)} outer={outerFace("right", W, H)} inner={innerOn ? innerFace("insideWall", W, H) : undefined} light={-0.12} />
          <Side w={Z} h={Y} style={center(Z, Y, `rotateY(-90deg) translateZ(${X / 2}px)`)} outer={outerFace("left", W, H)} inner={innerOn ? innerFace("insideWall", W, H) : undefined} light={-0.06} />
          <Side w={X} h={Z} style={center(X, Z, `rotateX(-90deg) translateZ(${Y / 2}px)`)} outer={outerFace("bottom", L, W)} inner={innerFace("insideBottom", L, W)} light={-0.25} />

          {/* contents: tissue paper, seal and card */}
          {innerOn && d.box.contents === "polybag" && <Polybags d={d} X={X} Y={Y} Z={Z} uid={uid} />}
          {innerOn && structure === "rsc" && <Dividers d={d} X={X} Y={Y} Z={Z} />}

          {innerOn && d.box.contents !== "polybag" && (d.estimate.tissue || d.estimate.card) && (
            <div
              style={{
                position: "absolute",
                ...center(X * 0.94, Z * 0.94, `translateY(${Y / 2 - Y * 0.42}px) rotateX(90deg)`),
                width: X * 0.94,
                height: Z * 0.94,
              }}
            >
              <svg viewBox={`0 0 ${L} ${W}`} preserveAspectRatio="none" style={fill}>
                <ArtDefs uid={uid} d={d} />
                {d.estimate.tissue ? (
                  <g>
                    <rect width={L} height={W} fill="#fbfaf6" />
                    {Array.from({ length: 14 }).map((_, i) => (
                      <path key={i} d={`M${(i * L) / 13} 0 Q ${(i * L) / 13 + 14} ${W / 2} ${(i * L) / 13 - 6} ${W}`} stroke="#e6e0d3" strokeWidth="1.4" fill="none" />
                    ))}
                    <rect width={L} height={W} fill={`url(#${uid}-monogram)`} opacity="0.12" />
                    <line x1={L / 2} y1="0" x2={L / 2} y2={W} stroke="#e2dccf" strokeWidth="1.2" />
                  </g>
                ) : (
                  <rect width={L} height={W} fill="#e9e1d2" />
                )}
                {d.estimate.sticker && (
                  <g>
                    <circle cx={L / 2} cy={W / 2} r={Math.min(L, W) * 0.09} fill={d.colors.outside} stroke={d.colors.accent} strokeWidth="0.8" />
                    <Icon uid={uid} d={d} cx={L / 2} cy={W / 2} size={Math.min(L, W) * 0.09} color={d.colors.accent} />
                  </g>
                )}
                {d.estimate.card && (
                  <g transform={`translate(${L * 0.62} ${W * 0.16}) rotate(-6)`}>
                    <rect width={Math.min(105, L * 0.3)} height={Math.min(74, W * 0.32)} fill="#ffffff" stroke="#e5dfd5" strokeWidth="0.6" />
                    <text x={Math.min(105, L * 0.3) / 2} y={Math.min(74, W * 0.32) * 0.58} textAnchor="middle" fontSize={Math.min(74, W * 0.32) * 0.22} fontFamily="var(--font-termina), Arial" fill="#161513">
                      MERCI
                    </text>
                  </g>
                )}
              </svg>
            </div>
          )}

          {structure === "rsc" ? (
            <>
              <Flap hinge={`translate3d(0, ${-Y / 2}px, ${Z / 2}px)`} w={X} depth={F} angle={90 - open * 112} outer={outerFace("flap", L, W / 2)} inner={innerFace("insideWall", L, W / 2)} light={0.04} />
              <Flap hinge={`translate3d(0, ${-Y / 2}px, ${-Z / 2}px) rotateY(180deg)`} w={X} depth={F} angle={90 - open * 108} outer={outerFace("flap", L, W / 2)} inner={innerFace("insideWall", L, W / 2)} light={0.04} />
              <Flap hinge={`translate3d(${X / 2}px, ${-Y / 2 + 0.8}px, 0) rotateY(90deg)`} w={Z} depth={F} angle={90 - open * 122} outer={outerFace("flap", W, W / 2)} inner={innerFace("insideWall", W, W / 2)} light={-0.1} />
              <Flap hinge={`translate3d(${-X / 2}px, ${-Y / 2 + 0.8}px, 0) rotateY(-90deg)`} w={Z} depth={F} angle={90 - open * 118} outer={outerFace("flap", W, W / 2)} inner={innerFace("insideWall", W, W / 2)} light={-0.06} />
              {open < 0.03 && d.box.tape !== "none" && (
                <div style={{ position: "absolute", ...center(X + 2, TAPE_W * s, `translateY(${-Y / 2 - 0.9}px) rotateX(90deg)`), width: X + 2, height: TAPE_W * s }}>
                  <svg viewBox={`0 0 ${L} ${TAPE_W}`} preserveAspectRatio="none" style={fill}>
                    <ArtDefs uid={`${uid}t`} d={d} />
                    <Tape kind={d.box.tape as "kraft" | "clear" | "branded"} style={d.box.tapeStyle} uid={`${uid}t`} x={0} y={0} w={L} h={TAPE_W} vertical={false} />
                  </svg>
                </div>
              )}
            </>
          ) : structure !== "coffret" ? (
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transformStyle: "preserve-3d", transform: `translate3d(0, ${-Y / 2}px, ${-Z / 2}px) rotateX(${angle}deg)` }}>
              <div style={{ position: "absolute", left: -X / 2, top: 0, width: X, height: Z, transformStyle: "preserve-3d", transformOrigin: "50% 0", transform: "rotateX(90deg)" }}>
                <Side w={X} h={Z} style={{ left: 0, top: 0 }} outer={outerFace("lid", L, W)} inner={innerFace("inside", L, W)} light={0.06} flipInner="x" />
                {/* tuck flap: folds inside the front wall when closed */}
                <div style={{ position: "absolute", left: 0, top: Z, width: X, height: T * s, transformStyle: "preserve-3d", transformOrigin: "50% 0", transform: `translateY(${-3 * (1 - open)}px) rotateX(${-90 + open * 70}deg)` }}>
                  <Side w={X} h={T * s} style={{ left: 0, top: 0 }} outer={outerFace("flap", L, T)} inner={innerFace("insideWall", L, T)} light={-0.1} />
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
                transform: `translate3d(${open * X * 0.18}px, ${-Y / 2 - lift}px, ${open * -Z * 0.15}px) rotateZ(${open * -7}deg) rotateX(${open * 12}deg)`,
              }}
            >
              <Side w={Lx} h={Wz} style={{ left: -Lx / 2, top: -Wz / 2, transform: "rotateX(90deg)" }} outer={outerFace("lid", L + 2 * t + 1, W + 2 * t + 1)} inner={innerFace("inside", L + 2 * t + 1, W + 2 * t + 1)} light={0.06} flipInner="x" />
              <Side w={Lx} h={S} style={{ left: -Lx / 2, top: 0, transform: `translateZ(${Wz / 2}px)` }} outer={outerFace("lidSkirtFront", L, hs)} inner={innerFace("insideWall", L, hs)} light={0.03} />
              <Side w={Lx} h={S} style={{ left: -Lx / 2, top: 0, transform: `rotateY(180deg) translateZ(${Wz / 2}px)` }} outer={outerFace("lidSkirtBack", L, hs)} inner={innerFace("insideWall", L, hs)} light={-0.16} />
              <Side w={Wz} h={S} style={{ left: -Wz / 2, top: 0, transform: `rotateY(90deg) translateZ(${Lx / 2}px)` }} outer={outerFace("lidSkirtRight", W, hs)} inner={innerFace("insideWall", W, hs)} light={-0.12} />
              <Side w={Wz} h={S} style={{ left: -Wz / 2, top: 0, transform: `rotateY(-90deg) translateZ(${Lx / 2}px)` }} outer={outerFace("lidSkirtLeft", W, hs)} inner={innerFace("insideWall", W, hs)} light={-0.06} />
            </div>
          )}
        </div>
      </div>
      {d.finish === "gloss" && <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.08) 48%, transparent 56%)" }} />}
    </div>
  );
}

function Flap({ hinge, w, depth, angle, outer, inner, light }: { hinge: string; w: number; depth: number; angle: number; outer: ReactNode; inner: ReactNode; light: number }) {
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transformStyle: "preserve-3d", transform: hinge }}>
      <div style={{ position: "absolute", left: -w / 2, top: -depth, width: w, height: depth, transformStyle: "preserve-3d", transformOrigin: "50% 100%", transform: `rotateX(${angle}deg)` }}>
        <Side w={w} h={depth} style={{ left: 0, top: 0 }} outer={outer} inner={inner} light={light} />
      </div>
    </div>
  );
}

const KRAFT_WALL = "linear-gradient(180deg, #c9a274, #b98f5f)";

/** Cardboard dividers (croisillons) inside an RSC carton. */
function Dividers({ d, X, Y, Z }: { d: Design; X: number; Y: number; Z: number }) {
  const cols = Math.max(1, d.box.cols || 1);
  const rows = Math.max(1, d.box.rows || 1);
  const h = Y * 0.9;
  const out: ReactNode[] = [];
  const plane = (key: string, w: number, transform: string) => (
    <div key={key} style={{ position: "absolute", left: "50%", top: "50%", width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform, background: KRAFT_WALL, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)" }} />
  );
  const edge = (key: string, w: number, hh: number, transform: string) => (
    <div key={key} style={{ position: "absolute", left: "50%", top: "50%", width: w, height: hh, marginLeft: -w / 2, marginTop: -hh / 2, transform, background: "#d8b688" }} />
  );
  for (let i = 1; i < cols; i++) {
    const x = -X / 2 + (X * i) / cols;
    out.push(plane(`c${i}`, Z * 0.98, `translate3d(${x}px, ${Y / 2 - h / 2}px, 0) rotateY(90deg)`));
    out.push(edge(`ce${i}`, 4, Z * 0.98, `translate3d(${x}px, ${Y / 2 - h}px, 0) rotateX(90deg)`));
  }
  for (let j = 1; j < rows; j++) {
    const z = -Z / 2 + (Z * j) / rows;
    out.push(plane(`r${j}`, X * 0.98, `translate3d(0, ${Y / 2 - h / 2}px, ${z}px)`));
    out.push(edge(`re${j}`, X * 0.98, 4, `translate3d(0, ${Y / 2 - h}px, ${z}px) rotateX(90deg)`));
  }
  return <>{out}</>;
}

/** Folded linen in clear polybags, one stack per compartment. */
function Polybags({ d, X, Y, Z, uid }: { d: Design; X: number; Y: number; Z: number; uid: string }) {
  let cols = Math.max(1, d.box.structure === "rsc" ? d.box.cols || 1 : 1);
  const rows = Math.max(1, d.box.structure === "rsc" ? d.box.rows || 1 : 1);
  if (cols === 1 && rows === 1) cols = 2;
  const cw = X / cols;
  const cd = Z / rows;
  const top = Y / 2 - Y * 0.62;
  const out: ReactNode[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const cx = -X / 2 + cw * (i + 0.5);
      const cz = -Z / 2 + cd * (j + 0.5);
      const w = cw * 0.86;
      const h = cd * 0.86;
      out.push(
        <div key={`${i}-${j}`} style={{ position: "absolute", left: "50%", top: "50%", width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `translate3d(${cx}px, ${top}px, ${cz}px) rotateX(90deg)` }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={fill}>
            <defs>
              <linearGradient id={`${uid}-pb${i}${j}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.55" stopColor="#f3f1ec" />
                <stop offset="1" stopColor="#e6e2da" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="98" height="98" rx="5" fill={`url(#${uid}-pb${i}${j})`} />
            <path d="M8 30 Q50 26 92 31 M8 62 Q50 58 92 63" stroke="#dcd6cb" strokeWidth="1.2" fill="none" />
            <path d="M0 18 L34 0 L52 0 L0 30Z" fill="#ffffff" opacity="0.55" />
            <path d="M60 100 L100 70 L100 80 L74 100Z" fill="#ffffff" opacity="0.4" />
            <rect x="1" y="1" width="98" height="98" rx="5" fill="none" stroke="#cfc9bd" strokeWidth="0.8" />
            <g transform="translate(72 70)">
              <Icon uid={uid} d={d} cx={8} cy={8} size={12} color="#6b665e" plain />
            </g>
          </svg>
        </div>
      );
    }
  return <>{out}</>;
}
