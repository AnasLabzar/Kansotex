"use client";

import type { Design } from "./brand";
import { FaceSvg, ArtDefs, Tape, TAPE_W, useUid } from "./faces";
import { AccessorySvg, type Company } from "./Accessories";

// Lightweight static 3D thumbnail (3 visible faces) for library cards.

const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export function MiniBox({ d, size = 150, company }: { d: Design; size?: number; company?: Company }) {
  if (d.kind !== "box") {
    const c = company || ({} as Company);
    return (
      <div className="flex h-full w-full items-center justify-center p-4">
        <AccessorySvg d={d} company={c} style={{ maxHeight: size, maxWidth: "100%", filter: "drop-shadow(0 10px 18px rgba(22,21,19,0.18))", borderRadius: d.kind === "label" || d.kind === "ticket" ? 2 : 0 }} />
      </div>
    );
  }
  const { L, W, H } = d.box;
  const s = size / Math.max(L, W * 0.95, H * 1.7);
  const X = L * s;
  const Y = H * s;
  const Z = W * s;
  const face = (w: number, h: number, transform: string, child: React.ReactNode, shade = 0) => (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform, backfaceVisibility: "hidden" }}>
      {child}
      {shade !== 0 && <div style={{ ...fill, background: shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})` }} />}
    </div>
  );
  return (
    <div className="relative h-full w-full" style={{ perspective: 900 }}>
      <div style={{ position: "absolute", left: "50%", top: "56%", width: 0, height: 0, transformStyle: "preserve-3d", transform: "rotateX(-26deg) rotateY(-36deg)" }}>
        <div style={{ position: "absolute", left: -X * 0.8, top: Y / 2 - Z * 0.8, width: X * 1.6, height: Z * 1.6, transform: "rotateX(90deg)", background: "radial-gradient(closest-side, rgba(0,0,0,0.25), transparent)", filter: "blur(4px)" }} />
        {face(X, Y, `translateZ(${Z / 2}px)`, <FaceSvg face="front" w={L} h={H} d={d} style={fill} />, 0.02)}
        {face(Z, Y, `rotateY(90deg) translateZ(${X / 2}px)`, <FaceSvg face="right" w={W} h={H} d={d} style={fill} />, -0.14)}
        {face(X, Z, `rotateX(90deg) translateZ(${Y / 2}px)`, d.box.structure === "rsc" ? <RscTop d={d} /> : <FaceSvg face="lid" w={L} h={W} d={d} style={fill} />, 0.05)}
      </div>
    </div>
  );
}

/** Closed RSC top: two long flaps meeting in the middle + closing tape. */
export function RscTop({ d }: { d: Design }) {
  const uid = useUid("t");
  const { L, W } = d.box;
  return (
    <svg viewBox={`0 0 ${L} ${W}`} preserveAspectRatio="none" style={fill}>
      <ArtDefs uid={uid} d={d} />
      <rect width={L} height={W} fill={d.colors.outside} />
      {d.kraft && <rect width={L} height={W} filter={`url(#${uid}-kraft)`} opacity="0.55" />}
      <line x1="0" y1={W / 2} x2={L} y2={W / 2} stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" />
      {d.box.tape !== "none" && <Tape kind={d.box.tape as "kraft" | "clear" | "branded"} style={d.box.tapeStyle} uid={uid} x={0} y={W / 2 - TAPE_W / 2} w={L} h={TAPE_W} vertical={false} />}
    </svg>
  );
}
