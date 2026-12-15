// =============================================================================
// Dieline geometry (mm). Every piece is a polygon; an edge shared by two
// pieces is a fold (pli), an edge used once is a cut (coupe). Art faces carry
// the rotation needed so their "top" ends up at the rim once folded.
// Drawings are "vue côté impression" (outside face).
// =============================================================================
import type { Board, Design, Estimate, Structure, Tariffs } from "./brand";
import { BOARDS, TIERS } from "./brand";

export type Pt = [number, number];
export type FaceId = "lid" | "front" | "back" | "left" | "right" | "bottom" | "flap" | "lidSkirtFront" | "lidSkirtBack" | "lidSkirtLeft" | "lidSkirtRight";
export type Piece = {
  id: string;
  label: string;
  pts: Pt[];
  /** Art panel inside the piece (axis-aligned rect) */
  art?: { face: FaceId; x: number; y: number; w: number; h: number; rotate: 0 | 90 | 180 | -90 };
  group?: string;
};
export type Dieline = {
  structure: Structure;
  pieces: Piece[];
  folds: [Pt, Pt][];
  cuts: [Pt, Pt][];
  bounds: { x: number; y: number; w: number; h: number };
  cutLength: number; // mm
  sheetArea: number; // m² (bounding boxes)
  dims: { label: string; a: Pt; b: Pt; offset: number; vertical?: boolean }[];
};

const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** Trapezoid flap attached on one side of a base edge; inset = corner chamfer. */
function flap(a: Pt, b: Pt, depth: number, inset: number, outward: Pt): Pt[] {
  const [ox, oy] = outward;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const i = Math.min(inset, len / 2 - 1);
  return [a, b, [b[0] - ux * i + ox * depth, b[1] - uy * i + oy * depth], [a[0] + ux * i + ox * depth, a[1] + uy * i + oy * depth]];
}

const key = (p: Pt) => `${Math.round(p[0] * 100) / 100},${Math.round(p[1] * 100) / 100}`;
const ekey = (a: Pt, b: Pt) => {
  const ka = key(a);
  const kb = key(b);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
};

function finish(structure: Structure, pieces: Piece[], dims: Dieline["dims"], extraCuts: [Pt, Pt][] = []): Dieline {
  const count = new Map<string, { a: Pt; b: Pt; n: number }>();
  for (const p of pieces) {
    for (let i = 0; i < p.pts.length; i++) {
      const a = p.pts[i];
      const b = p.pts[(i + 1) % p.pts.length];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01) continue;
      const k = ekey(a, b);
      const e = count.get(k);
      if (e) e.n++;
      else count.set(k, { a, b, n: 1 });
    }
  }
  const folds: [Pt, Pt][] = [];
  const cuts: [Pt, Pt][] = [];
  let cutLength = 0;
  for (const [a, b] of extraCuts) {
    cuts.push([a, b]);
    cutLength += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  for (const { a, b, n } of count.values()) {
    if (n > 1) folds.push([a, b]);
    else {
      cuts.push([a, b]);
      cutLength += Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pieces)
    for (const [x, y] of p.pts) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  // sheet area: per group bounding boxes (coffret has two separate pieces)
  const groups = new Map<string, { x0: number; y0: number; x1: number; y1: number }>();
  for (const p of pieces) {
    const g = p.group || "main";
    const b = groups.get(g) || { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const [x, y] of p.pts) {
      b.x0 = Math.min(b.x0, x);
      b.y0 = Math.min(b.y0, y);
      b.x1 = Math.max(b.x1, x);
      b.y1 = Math.max(b.y1, y);
    }
    groups.set(g, b);
  }
  let sheetArea = 0;
  for (const b of groups.values()) sheetArea += ((b.x1 - b.x0 + 6) * (b.y1 - b.y0 + 6)) / 1e6;
  return { structure, pieces, folds, cuts, bounds: { x: minX, y: minY, w: maxX - minX, h: maxY - minY }, cutLength, sheetArea, dims };
}

/** FEFCO 0427-style mailer: bottom in the centre, lid + tuck above, front + inner front below. */
function mailer(L: number, W: number, H: number): Dieline {
  const T = Math.max(20, Math.min(H - 6, 60)); // tuck flap
  const x0 = H;
  const y = { tuck: 0, lid: T, back: T + W, bottom: T + W + H, front: T + 2 * W + H, inner: T + 2 * W + 2 * H };
  const innerH = Math.max(10, H - 3);
  const pieces: Piece[] = [
    { id: "tuck", label: "Rabat", pts: rect(x0, y.tuck, L, T), art: { face: "flap", x: x0, y: y.tuck, w: L, h: T, rotate: 180 } },
    { id: "lid", label: "Couvercle", pts: rect(x0, y.lid, L, W), art: { face: "lid", x: x0, y: y.lid, w: L, h: W, rotate: 180 } },
    { id: "back", label: "Dos", pts: rect(x0, y.back, L, H), art: { face: "back", x: x0, y: y.back, w: L, h: H, rotate: 0 } },
    { id: "bottom", label: "Fond", pts: rect(x0, y.bottom, L, W), art: { face: "bottom", x: x0, y: y.bottom, w: L, h: W, rotate: 0 } },
    { id: "front", label: "Face avant", pts: rect(x0, y.front, L, H), art: { face: "front", x: x0, y: y.front, w: L, h: H, rotate: 180 } },
    { id: "inner", label: "Contre-face", pts: rect(x0, y.inner, L, innerH), art: { face: "flap", x: x0, y: y.inner, w: L, h: innerH, rotate: 180 } },
    { id: "left", label: "Côté gauche", pts: rect(0, y.bottom, H, W), art: { face: "left", x: 0, y: y.bottom, w: H, h: W, rotate: -90 } },
    { id: "right", label: "Côté droit", pts: rect(x0 + L, y.bottom, H, W), art: { face: "right", x: x0 + L, y: y.bottom, w: H, h: W, rotate: 90 } },
    { id: "lidL", label: "Rabat anti-poussière", pts: flap([x0, y.lid + W], [x0, y.lid], H - 4, 12, [-1, 0]) },
    { id: "lidR", label: "Rabat anti-poussière", pts: flap([x0 + L, y.lid], [x0 + L, y.lid + W], H - 4, 12, [1, 0]) },
    { id: "earBL", label: "Oreille", pts: flap([x0, y.back + H], [x0, y.back], H - 3, 8, [-1, 0]) },
    { id: "earBR", label: "Oreille", pts: flap([x0 + L, y.back], [x0 + L, y.back + H], H - 3, 8, [1, 0]) },
    { id: "earFL", label: "Oreille", pts: flap([x0, y.front + H], [x0, y.front], H - 3, 8, [-1, 0]) },
    { id: "earFR", label: "Oreille", pts: flap([x0 + L, y.front], [x0 + L, y.front + H], H - 3, 8, [1, 0]) },
  ];
  const dims: Dieline["dims"] = [
    { label: `${L} mm`, a: [x0, y.bottom], b: [x0 + L, y.bottom], offset: 0 },
    { label: `${W} mm`, a: [x0 + L, y.bottom], b: [x0 + L, y.bottom + W], offset: 0, vertical: true },
    { label: `${H} mm`, a: [x0 + L, y.back], b: [x0 + L, y.back + H], offset: 0, vertical: true },
  ];
  return finish("mailer", pieces, dims);
}

/** FEFCO 0215-style tuck end carton: glue flap + 4 walls, lid hinged on the back wall. */
function tuck(L: number, W: number, H: number): Dieline {
  const G = 15;
  const T = 15;
  const xs = { glue: 0, left: G, front: G + W, right: G + W + L, back: G + 2 * W + L };
  const y0 = W + T;
  const pieces: Piece[] = [
    { id: "glue", label: "Patte de collage", pts: flap([xs.left, y0], [xs.left, y0 + H], G, 6, [-1, 0]) },
    { id: "left", label: "Côté gauche", pts: rect(xs.left, y0, W, H), art: { face: "left", x: xs.left, y: y0, w: W, h: H, rotate: 0 } },
    { id: "front", label: "Face avant", pts: rect(xs.front, y0, L, H), art: { face: "front", x: xs.front, y: y0, w: L, h: H, rotate: 0 } },
    { id: "right", label: "Côté droit", pts: rect(xs.right, y0, W, H), art: { face: "right", x: xs.right, y: y0, w: W, h: H, rotate: 0 } },
    { id: "back", label: "Dos", pts: rect(xs.back, y0, L, H), art: { face: "back", x: xs.back, y: y0, w: L, h: H, rotate: 0 } },
    // top: lid hinged on back wall + tuck
    { id: "lid", label: "Couvercle", pts: rect(xs.back, y0 - W, L, W), art: { face: "lid", x: xs.back, y: y0 - W, w: L, h: W, rotate: 180 } },
    { id: "lidTuck", label: "Languette", pts: flap([xs.back, y0 - W], [xs.back + L, y0 - W], T, 6, [0, -1]) },
    { id: "dustTL", label: "Rabat", pts: flap([xs.left, y0], [xs.left + W, y0], W * 0.55, 8, [0, -1]) },
    { id: "dustTR", label: "Rabat", pts: flap([xs.right, y0], [xs.right + W, y0], W * 0.55, 8, [0, -1]) },
    // bottom: closing panel on the front wall + tuck
    { id: "base", label: "Fond", pts: rect(xs.front, y0 + H, L, W), art: { face: "bottom", x: xs.front, y: y0 + H, w: L, h: W, rotate: 0 } },
    { id: "baseTuck", label: "Languette", pts: flap([xs.front + L, y0 + H + W], [xs.front, y0 + H + W], T, 6, [0, 1]) },
    { id: "dustBL", label: "Rabat", pts: flap([xs.left + W, y0 + H], [xs.left, y0 + H], W * 0.55, 8, [0, 1]) },
    { id: "dustBR", label: "Rabat", pts: flap([xs.right + W, y0 + H], [xs.right, y0 + H], W * 0.55, 8, [0, 1]) },
  ];
  const dims: Dieline["dims"] = [
    { label: `${L} mm`, a: [xs.front, y0 + H], b: [xs.front + L, y0 + H], offset: 0 },
    { label: `${W} mm`, a: [xs.right, y0 + H], b: [xs.right + W, y0 + H], offset: 0 },
    { label: `${H} mm`, a: [xs.back + L, y0], b: [xs.back + L, y0 + H], offset: 0, vertical: true },
  ];
  return finish("tuck", pieces, dims);
}

/** Two-piece rigid set-up box: printed wraps for the lid (shallow) and the base. */
function coffret(L: number, W: number, H: number, board: Board): Dieline {
  const t = BOARDS.find((b) => b.id === board)?.thickness || 2;
  const hs = Math.round(Math.min(H, Math.max(25, H * 0.35))); // lid skirt
  const Ll = L + 2 * t + 1;
  const Wl = W + 2 * t + 1;
  const turn = 15; // turn-in on wraps
  const pieces: Piece[] = [];
  // Base wrap (cross), origin offset ox
  const ob: Pt = [hs + turn + 2 * (H + turn) + Ll + 40, 0];
  const bx = ob[0] + H + turn;
  const by = H + turn;
  pieces.push(
    { id: "b-bottom", label: "Fond", group: "base", pts: rect(bx, by, L, W), art: { face: "bottom", x: bx, y: by, w: L, h: W, rotate: 0 } },
    { id: "b-back", label: "Dos", group: "base", pts: rect(bx, by - H, L, H), art: { face: "back", x: bx, y: by - H, w: L, h: H, rotate: 0 } },
    { id: "b-front", label: "Face avant", group: "base", pts: rect(bx, by + W, L, H), art: { face: "front", x: bx, y: by + W, w: L, h: H, rotate: 180 } },
    { id: "b-left", label: "Côté gauche", group: "base", pts: rect(bx - H, by, H, W), art: { face: "left", x: bx - H, y: by, w: H, h: W, rotate: -90 } },
    { id: "b-right", label: "Côté droit", group: "base", pts: rect(bx + L, by, H, W), art: { face: "right", x: bx + L, y: by, w: H, h: W, rotate: 90 } },
    { id: "b-tb", label: "Rempli", group: "base", pts: rect(bx, by - H - turn, L, turn) },
    { id: "b-tf", label: "Rempli", group: "base", pts: rect(bx, by + W + H, L, turn) },
    { id: "b-tl", label: "Rempli", group: "base", pts: rect(bx - H - turn, by, turn, W) },
    { id: "b-tr", label: "Rempli", group: "base", pts: rect(bx + L + H, by, turn, W) },
    { id: "b-c1", label: "Coin", group: "base", pts: flap([bx, by - H], [bx, by], 14, 4, [-1, 0]) },
    { id: "b-c2", label: "Coin", group: "base", pts: flap([bx + L, by], [bx + L, by - H], 14, 4, [1, 0]) },
    { id: "b-c3", label: "Coin", group: "base", pts: flap([bx, by + W], [bx, by + W + H], 14, 4, [-1, 0]) },
    { id: "b-c4", label: "Coin", group: "base", pts: flap([bx + L, by + W + H], [bx + L, by + W], 14, 4, [1, 0]) },
  );
  // Lid wrap
  const lx = hs + turn;
  const ly = hs + turn;
  pieces.push(
    { id: "l-top", label: "Couvercle", group: "lid", pts: rect(lx, ly, Ll, Wl), art: { face: "lid", x: lx, y: ly, w: Ll, h: Wl, rotate: 0 } },
    { id: "l-back", label: "Bord arrière", group: "lid", pts: rect(lx, ly - hs, Ll, hs), art: { face: "lidSkirtBack", x: lx, y: ly - hs, w: Ll, h: hs, rotate: 180 } },
    { id: "l-front", label: "Bord avant", group: "lid", pts: rect(lx, ly + Wl, Ll, hs), art: { face: "lidSkirtFront", x: lx, y: ly + Wl, w: Ll, h: hs, rotate: 0 } },
    { id: "l-left", label: "Bord gauche", group: "lid", pts: rect(lx - hs, ly, hs, Wl), art: { face: "lidSkirtLeft", x: lx - hs, y: ly, w: hs, h: Wl, rotate: 90 } },
    { id: "l-right", label: "Bord droit", group: "lid", pts: rect(lx + Ll, ly, hs, Wl), art: { face: "lidSkirtRight", x: lx + Ll, y: ly, w: hs, h: Wl, rotate: -90 } },
    { id: "l-tb", label: "Rempli", group: "lid", pts: rect(lx, ly - hs - turn, Ll, turn) },
    { id: "l-tf", label: "Rempli", group: "lid", pts: rect(lx, ly + Wl + hs, Ll, turn) },
    { id: "l-tl", label: "Rempli", group: "lid", pts: rect(lx - hs - turn, ly, turn, Wl) },
    { id: "l-tr", label: "Rempli", group: "lid", pts: rect(lx + Ll + hs, ly, turn, Wl) },
    { id: "l-c1", label: "Coin", group: "lid", pts: flap([lx, ly - hs], [lx, ly], 12, 4, [-1, 0]) },
    { id: "l-c2", label: "Coin", group: "lid", pts: flap([lx + Ll, ly], [lx + Ll, ly - hs], 12, 4, [1, 0]) },
    { id: "l-c3", label: "Coin", group: "lid", pts: flap([lx, ly + Wl], [lx, ly + Wl + hs], 12, 4, [-1, 0]) },
    { id: "l-c4", label: "Coin", group: "lid", pts: flap([lx + Ll, ly + Wl + hs], [lx + Ll, ly + Wl], 12, 4, [1, 0]) },
  );
  const dims: Dieline["dims"] = [
    { label: `${Ll.toFixed(0)} mm`, a: [lx, ly], b: [lx + Ll, ly], offset: 0 },
    { label: `${Wl.toFixed(0)} mm`, a: [lx + Ll, ly], b: [lx + Ll, ly + Wl], offset: 0, vertical: true },
    { label: `${L} mm`, a: [bx, by], b: [bx + L, by], offset: 0 },
    { label: `${W} mm`, a: [bx + L, by], b: [bx + L, by + W], offset: 0, vertical: true },
    { label: `${H} mm`, a: [bx + L, by - H], b: [bx + L, by], offset: 0, vertical: true },
  ];
  return finish("coffret", pieces, dims);
}

/**
 * FEFCO 0201 regular slotted container (caisse américaine): glue flap + 4 walls,
 * 4 top and 4 bottom flaps (depth W/2) separated by 4 mm slots.
 * Optional dividers (croisillons) are laid out as a second group.
 */
function rsc(L: number, W: number, H: number, cols: number, rows: number): Dieline {
  const G = 35;
  const F = Math.round(W / 2 + 1);
  const slot = 2; // half slot width
  const panels: { id: string; label: string; x: number; w: number; face: FaceId }[] = [];
  let x = G;
  const seq: [string, string, number, FaceId][] = [
    ["front", "Face avant", L, "front"],
    ["right", "Côté droit", W, "right"],
    ["back", "Dos", L, "back"],
    ["left", "Côté gauche", W, "left"],
  ];
  for (const [id, label, w, face] of seq) {
    panels.push({ id, label, x, w, face });
    x += w;
  }
  const y0 = F;
  const pieces: Piece[] = [];
  const extraCuts: [Pt, Pt][] = [];
  pieces.push({ id: "glue", label: "Patte de collage", pts: flap([G, y0 + H], [G, y0], G, 8, [-1, 0]) });
  for (const p of panels) {
    const a = p.x;
    const b = p.x + p.w;
    // wall with its top / bottom edges split around the slots
    pieces.push({
      id: p.id,
      label: p.label,
      pts: [
        [a, y0],
        [a + slot, y0],
        [b - slot, y0],
        [b, y0],
        [b, y0 + H],
        [b - slot, y0 + H],
        [a + slot, y0 + H],
        [a, y0 + H],
      ],
      art: { face: p.face, x: a, y: y0, w: p.w, h: H, rotate: 0 },
    });
    pieces.push({ id: `${p.id}-top`, label: "Rabat", pts: rect(a + slot, y0 - F, p.w - 2 * slot, F), art: { face: "flap", x: a + slot, y: y0 - F, w: p.w - 2 * slot, h: F, rotate: 180 } });
    pieces.push({ id: `${p.id}-bot`, label: "Rabat", pts: rect(a + slot, y0 + H, p.w - 2 * slot, F), art: { face: "flap", x: a + slot, y: y0 + H, w: p.w - 2 * slot, h: F, rotate: 0 } });
  }
  const dims: Dieline["dims"] = [
    { label: `${L} mm`, a: [panels[0].x, y0 + H], b: [panels[0].x + L, y0 + H], offset: 0 },
    { label: `${W} mm`, a: [panels[1].x, y0 + H], b: [panels[1].x + W, y0 + H], offset: 0 },
    { label: `${H} mm`, a: [panels[3].x + W, y0], b: [panels[3].x + W, y0 + H], offset: 0, vertical: true },
    { label: `${F} mm`, a: [panels[3].x + W, y0 - F], b: [panels[3].x + W, y0], offset: 0, vertical: true },
  ];
  // dividers: (cols-1) strips of W×(H-10) slotted from the top, (rows-1) strips of L×(H-10) slotted from the bottom
  const dh = H - 10;
  let dy = y0 + H + F + 30;
  const addStrip = (id: string, len: number, n: number, fromTop: boolean) => {
    const sx = G;
    pieces.push({ id, label: "Croisillon", group: "dividers", pts: rect(sx, dy, len, dh) });
    for (let k = 1; k < n; k++) {
      const cx = sx + (len * k) / n;
      const ya = fromTop ? dy : dy + dh / 2;
      const yb = fromTop ? dy + dh / 2 : dy + dh;
      extraCuts.push([[cx - 1.5, ya], [cx - 1.5, yb]], [[cx + 1.5, ya], [cx + 1.5, yb]], fromTop ? [[cx - 1.5, yb], [cx + 1.5, yb]] : [[cx - 1.5, ya], [cx + 1.5, ya]]);
    }
    dy += dh + 12;
  };
  for (let i = 1; i < cols; i++) addStrip(`div-c${i}`, W, rows, true);
  for (let j = 1; j < rows; j++) addStrip(`div-r${j}`, L, cols, false);
  return finish("rsc", pieces, dims, extraCuts);
}

export function buildDieline(d: Design): Dieline {
  const { L, W, H, structure, board } = d.box;
  const l = Math.max(60, Math.min(1200, L));
  const w = Math.max(40, Math.min(1000, W));
  const h = Math.max(20, Math.min(600, H));
  if (structure === "rsc") return rsc(l, w, h, Math.max(1, Math.min(6, d.box.cols || 1)), Math.max(1, Math.min(6, d.box.rows || 1)));
  if (structure === "tuck") return tuck(l, w, h);
  if (structure === "coffret") return coffret(l, w, h, board);
  return mailer(l, w, h);
}

/** Lid skirt height of a coffret (used by the 3D view). */
export const coffretSkirt = (H: number) => Math.round(Math.min(H, Math.max(25, H * 0.35)));

// -----------------------------------------------------------------------------
// Cost estimate
// -----------------------------------------------------------------------------

export type CostLine = { label: string; oneTime: number; perUnit: number };
export type Quote = { qty: number; lines: CostLine[]; setup: number; variable: number; marginPct: number; ht: number; unitHt: number; tva: number; ttc: number };

const COLORS = { none: 0, "1c": 1, "2c": 2, cmyk: 4 } as const;

export function estimateBox(d: Design, t: Tariffs, qty: number, tvaRate: number): Quote {
  const e: Estimate = d.estimate;
  const die = buildDieline(d);
  const area = die.sheetArea * (1 + t.waste / 100); // m² per unit incl. waste
  const lines: CostLine[] = [];
  lines.push({ label: `Carton ${BOARDS.find((b) => b.id === d.box.board)?.label || d.box.board} · ${area.toFixed(3)} m²/u`, oneTime: 0, perUnit: t.board[d.box.board] * area });
  if (e.printing !== "none") {
    const colors = COLORS[e.printing];
    const sides = d.box.printInside ? 1.6 : 1;
    lines.push({
      label: `Impression ${e.printing === "cmyk" ? "quadrichromie" : `${colors} couleur${colors > 1 ? "s" : ""}`}${d.box.printInside ? " recto + intérieur" : ""}`,
      oneTime: t.printSetupPerColor * colors * (d.box.printInside ? 2 : 1),
      perUnit: t.printPerM2[e.printing] * area * sides,
    });
  }
  if (e.lamination !== "none") lines.push({ label: `Pelliculage ${e.lamination === "soft" ? "soft-touch" : "mat"}`, oneTime: 0, perUnit: t.lamination[e.lamination] * area });
  if (e.varnish) lines.push({ label: "Vernis sélectif (logo)", oneTime: t.varnishSetup, perUnit: t.varnishPerM2 * area });
  if (d.foil !== "none") lines.push({ label: d.foil === "blind" ? "Gaufrage à sec (cliché)" : "Dorure à chaud (cliché)", oneTime: t.foilPlate, perUnit: t.foilPerUnit });
  if (d.box.structure === "rsc") lines.push({ label: "Calage slotter-colleuse (sans forme de découpe)", oneTime: 350, perUnit: 0 });
  else lines.push({ label: `Forme de découpe · ${(die.cutLength / 1000).toFixed(2)} m de coupe`, oneTime: t.dieTool + t.dieToolPerMeter * (die.cutLength / 1000), perUnit: 0 });
  lines.push({
    label: d.box.structure === "coffret" ? "Montage coffret + habillage" : d.box.structure === "rsc" ? "Rainage, encochage & collage patte" : "Façonnage, pliage & collage",
    oneTime: 0,
    perUnit: (d.box.structure === "rsc" ? t.converting * 0.6 : t.converting) + (d.box.structure === "coffret" ? t.rigidWrap : 0),
  });
  const cols = d.box.structure === "rsc" ? Math.max(1, d.box.cols || 1) : 1;
  const rows = d.box.structure === "rsc" ? Math.max(1, d.box.rows || 1) : 1;
  if (cols > 1 || rows > 1) {
    const divArea = (((cols - 1) * d.box.W + (rows - 1) * d.box.L) * (d.box.H - 10)) / 1e6;
    lines.push({ label: `Croisillons ${cols} × ${rows} (${cols * rows} cases)`, oneTime: 0, perUnit: t.board[d.box.board] * divArea * (1 + t.waste / 100) + t.dividerSlotting });
  }
  if (d.box.tape === "kraft" || d.box.tape === "clear") lines.push({ label: `Adhésif ${d.box.tape === "kraft" ? "kraft" : "transparent"} de fermeture`, oneTime: 0, perUnit: t.tapeKraft });
  if (d.box.tape === "branded") lines.push({ label: "Adhésif imprimé KANSOTEX", oneTime: t.tapeBrandedSetup, perUnit: t.tapeBranded });
  if (e.polybag) lines.push({ label: "Sachets transparents (lot par carton)", oneTime: 0, perUnit: t.polybag });
  if (e.tissue) lines.push({ label: "Papier de soie marqué", oneTime: 0, perUnit: t.tissue });
  if (e.sticker) lines.push({ label: "Sticker de fermeture", oneTime: 0, perUnit: t.sticker });
  if (e.card) lines.push({ label: "Carte de remerciement", oneTime: 0, perUnit: t.card });
  if (e.insert) lines.push({ label: "Calage / insert intérieur", oneTime: 0, perUnit: t.insert });
  return totals(lines, qty, e.margin, tvaRate);
}

export function estimateAccessory(d: Design, t: Tariffs, qty: number, tvaRate: number): Quote {
  const lines: CostLine[] = [];
  if (d.kind === "sticker") {
    const s = d.sticker.size;
    const areaFactor = (s * s) / 2500; // vs 50 mm
    lines.push({ label: `Sticker ${s} mm · vinyle/papier couché`, oneTime: 300, perUnit: t.sticker * areaFactor });
    if (d.foil !== "none") lines.push({ label: "Dorure à chaud (cliché)", oneTime: t.foilPlate, perUnit: t.foilPerUnit * 0.5 });
  } else if (d.kind === "card") {
    lines.push({ label: "Carte A6 couché 350 g recto-verso", oneTime: t.printSetupPerColor, perUnit: t.card });
    if (d.foil !== "none") lines.push({ label: "Dorure à chaud (cliché)", oneTime: t.foilPlate, perUnit: t.foilPerUnit });
  } else if (d.kind === "delivery" || d.kind === "packing") {
    lines.push({ label: "Impression A4 laser (bon / liasse)", oneTime: 0, perUnit: 0.6 });
  } else if (d.kind === "label") {
    lines.push({ label: "Étiquette thermique 100 × 150 mm (rouleau)", oneTime: 0, perUnit: 0.22 });
  } else {
    lines.push({ label: "Papier thermique 80 mm (par ticket)", oneTime: 0, perUnit: 0.08 });
  }
  return totals(lines, qty, d.estimate.margin, tvaRate);
}

function totals(lines: CostLine[], qty: number, marginPct: number, tvaRate: number): Quote {
  const setup = lines.reduce((s, l) => s + l.oneTime, 0);
  const variable = lines.reduce((s, l) => s + l.perUnit, 0) * qty;
  const base = setup + variable;
  const ht = base * (1 + (marginPct || 0) / 100);
  const tva = ht * (tvaRate / 100);
  return { qty, lines, setup, variable, marginPct, ht, unitHt: qty ? ht / qty : 0, tva, ttc: ht + tva };
}

export function estimate(d: Design, t: Tariffs, qty: number, tvaRate: number): Quote {
  return d.kind === "box" ? estimateBox(d, t, qty, tvaRate) : estimateAccessory(d, t, qty, tvaRate);
}

export const tiersFor = (qty: number) => Array.from(new Set([...TIERS, qty])).sort((a, b) => a - b);
