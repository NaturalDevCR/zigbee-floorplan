import { dist, wallPolyline } from "./geometry";
import type { Pt, Wall } from "./types";

/** Same tolerance as `SAME_POINT` in project/ops.ts: wall ends closer than this share a junction. */
const SAME_POINT = 1e-6;
/** A miter reaching further than this many half-thicknesses from the junction becomes a bevel. */
const MITER_LIMIT = 3;
/** Directions within 1° of each other (or of opposite) count as parallel. */
const PARALLEL_SIN = Math.sin(Math.PI / 180);

/** One end of a wall, seen from the junction it sits on. */
interface End {
  wall: Wall;
  p: Pt;
  /** unit vector from the end into the wall body (first/last polyline segment) */
  u: Pt;
  /** half the wall thickness */
  h: number;
  /** atan2 of `u`, in [0, 2π) */
  angle: number;
}

const ccwOf = (u: Pt): Pt => ({ x: -u.y, y: u.x });
const cwOf = (u: Pt): Pt => ({ x: u.y, y: -u.x });
const along = (p: Pt, v: Pt, k: number): Pt => ({ x: p.x + v.x * k, y: p.y + v.y * k });
const dot = (a: Pt, b: Pt): number => a.x * b.x + a.y * b.y;
const crossV = (a: Pt, b: Pt): number => a.x * b.y - a.y * b.x;
const unit = (from: Pt, to: Pt): Pt => {
  const l = dist(from, to);
  return { x: (to.x - from.x) / l, y: (to.y - from.y) / l };
};

/** Centerline with zero-length steps removed (a curve's control point can sit on an end). */
function centerline(w: Wall): Pt[] {
  const out: Pt[] = [];
  for (const pt of wallPolyline(w)) {
    if (!out.length || dist(out[out.length - 1], pt) > SAME_POINT) out.push(pt);
  }
  return out;
}

function makeEnd(wall: Wall, p: Pt, next: Pt): End {
  const u = unit(p, next);
  let angle = Math.atan2(u.y, u.x);
  if (angle < 0) angle += 2 * Math.PI;
  return { wall, p, u, h: wall.thickness / 2, angle };
}

/** Square end exactly at the endpoint, listed from the end's clockwise side to its counter-clockwise side. */
const buttCap = (e: End): Pt[] => [along(e.p, cwOf(e.u), e.h), along(e.p, ccwOf(e.u), e.h)];

/** Caps for every end sharing one junction point. */
function junctionCaps(ends: End[], caps: Map<End, Pt[]>): void {
  const sorted = [...ends].sort((x, y) => x.angle - y.angle);
  const k = sorted.length;
  const node = sorted[0].p;
  const cwPart = new Map<End, Pt[]>();
  const ccwPart = new Map<End, Pt[]>();
  for (let i = 0; i < k; i++) {
    const ei = sorted[i];
    const ej = sorted[(i + 1) % k];
    // counter-clockwise sweep from ei to ej; the last pair wraps around
    const sweep = ej.angle - ei.angle + (i === k - 1 ? 2 * Math.PI : 0);
    const p1 = along(node, ccwOf(ei.u), ei.h);
    const p2 = along(node, cwOf(ej.u), ej.h);
    const den = crossV(ei.u, ej.u);
    if (Math.abs(den) < PARALLEL_SIN) {
      // collinear: each side ends on the perpendicular through the junction
      ccwPart.set(ei, [p1]);
      cwPart.set(ej, [p2]);
      continue;
    }
    const t = crossV({ x: p2.x - p1.x, y: p2.y - p1.y }, ej.u) / den;
    const miter = along(p1, ei.u, t);
    if (dist(miter, node) <= MITER_LIMIT * Math.max(ei.h, ej.h)) {
      ccwPart.set(ei, [miter]);
      cwPart.set(ej, [miter]);
    } else {
      // bevel: on the outside of a sharp turn, ei also fills the triangle p2–p1 across the gap;
      // on the inside the two bodies already overlap, so each just ends on its own perpendicular
      ccwPart.set(ei, sweep > Math.PI ? [p2, p1] : [p1]);
      cwPart.set(ej, [p2]);
    }
  }
  for (const e of sorted) {
    // with 3+ ends the corners don't meet across the center, so each cap passes through it
    caps.set(e, [...cwPart.get(e)!, ...(k >= 3 ? [node] : []), ...ccwPart.get(e)!]);
  }
}

/** Offset of a centerline's inner vertices by ±h, mitered between adjacent segments. */
function sideVertices(line: Pt[], h: number): { left: Pt[]; right: Pt[] } {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let k = 1; k < line.length - 1; k++) {
    const n0 = ccwOf(unit(line[k - 1], line[k]));
    const n1 = ccwOf(unit(line[k], line[k + 1]));
    const den = 1 + dot(n0, n1);
    const m = { x: (n0.x + n1.x) / den, y: (n0.y + n1.y) / den };
    left.push(along(line[k], m, h));
    right.push(along(line[k], m, -h));
  }
  return { left, right };
}

/**
 * Filled outline of every wall, joined cleanly to its neighbours.
 *
 * Ends closer than SAME_POINT form a junction: the ends are sorted by angle and each
 * neighbouring pair shares the corner where their facing faces meet (miter), or a
 * bevel when that corner is further than 3 half-thicknesses away. A lone end is cut
 * square at the endpoint. Each polygon is listed as: cap at `a` (right face → left
 * face), left face, cap at `b` (left → right), right face back.
 */
export function wallOutlines(walls: Wall[]): Map<string, Pt[][]> {
  const lines = new Map<string, Pt[]>();
  const nodes: End[][] = [];
  const endsOf = new Map<string, [End, End]>();
  for (const w of walls) {
    const line = centerline(w);
    if (line.length < 2) continue;
    lines.set(w.id, line);
    const ea = makeEnd(w, line[0], line[1]);
    const eb = makeEnd(w, line[line.length - 1], line[line.length - 2]);
    endsOf.set(w.id, [ea, eb]);
    for (const e of [ea, eb]) {
      const node = nodes.find((n) => dist(n[0].p, e.p) <= SAME_POINT);
      if (node) node.push(e);
      else nodes.push([e]);
    }
  }
  const caps = new Map<End, Pt[]>();
  for (const node of nodes) {
    if (node.length === 1) caps.set(node[0], buttCap(node[0]));
    else junctionCaps(node, caps);
  }
  const out = new Map<string, Pt[][]>();
  for (const w of walls) {
    const line = lines.get(w.id);
    if (!line) continue;
    const [ea, eb] = endsOf.get(w.id)!;
    const { left, right } = sideVertices(line, w.thickness / 2);
    out.set(w.id, [[...caps.get(ea)!, ...left, ...caps.get(eb)!, ...right.reverse()]]);
  }
  return out;
}
