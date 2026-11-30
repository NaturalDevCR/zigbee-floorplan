import { dist, lerp, projectOnSegment, wallPolyline, wallSegmentsExcludingOpenings } from "./geometry";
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

/** Corners where a lone end meets the near face of another wall's body, or null when it doesn't. */
function tJointCap(e: End, walls: Wall[], lines: Map<string, Pt[]>): Pt[] | null {
  let best: { d: number; s0: Pt; n: Pt; face: number } | null = null;
  for (const host of walls) {
    if (host === e.wall) continue;
    const line = lines.get(host.id);
    if (!line) continue;
    const hh = host.thickness / 2;
    for (let k = 1; k < line.length; k++) {
      const q = projectOnSegment(e.p, line[k - 1], line[k]);
      const d = dist(e.p, q);
      if (d > hh + SAME_POINT) continue;
      // touching the host's own ends is a junction matter, not a T
      if (dist(q, host.a) <= SAME_POINT || dist(q, host.b) <= SAME_POINT) continue;
      const n = ccwOf(unit(line[k - 1], line[k]));
      const incidence = dot(e.u, n);
      // running along the host: no face to trim to
      if (Math.abs(incidence) < PARALLEL_SIN) continue;
      // the near face is on the side the end's body extends to
      if (!best || d < best.d) best = { d, s0: line[k - 1], n, face: Math.sign(incidence) * hh };
    }
  }
  if (!best) return null;
  const { s0, n, face } = best;
  const onFace = (side: Pt): Pt => {
    const start = along(e.p, side, e.h);
    const t = (face - dot({ x: start.x - s0.x, y: start.y - s0.y }, n)) / dot(e.u, n);
    return along(start, e.u, t);
  };
  return [onFace(cwOf(e.u)), onFace(ccwOf(e.u))];
}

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

/** Sutherland–Hodgman against one half-plane: keeps points where `inside(p) >= 0`. */
function clipHalf(poly: Pt[], inside: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const fc = inside(cur);
    const fp = inside(prev);
    if (fc >= 0) {
      if (fp < 0 && fc > 0) out.push(lerp(prev, cur, fp / (fp - fc)));
      out.push(cur);
    } else if (fp > 0) {
      out.push(lerp(prev, cur, fp / (fp - fc)));
    }
  }
  return out;
}

/** A straight wall's joined outline cut perpendicular to the wall at each opening's jambs. */
function splitAtOpenings(w: Wall, outline: Pt[]): Pt[][] {
  const d = unit(w.a, w.b);
  const s = (p: Pt) => (p.x - w.a.x) * d.x + (p.y - w.a.y) * d.y;
  const pieces: Pt[][] = [];
  for (const seg of wallSegmentsExcludingOpenings(w)) {
    let piece = outline;
    // a span that starts/ends at the wall's own end keeps that end's join untouched
    if (dist(seg.a, w.a) > SAME_POINT) {
      const lo = s(seg.a);
      piece = clipHalf(piece, (p) => s(p) - lo);
    }
    if (dist(seg.b, w.b) > SAME_POINT) {
      const hi = s(seg.b);
      piece = clipHalf(piece, (p) => hi - s(p));
    }
    if (piece.length >= 3) pieces.push(piece);
  }
  return pieces;
}

/**
 * Filled outline of every wall, joined cleanly to its neighbours.
 *
 * Ends closer than SAME_POINT form a junction: the ends are sorted by angle and each
 * neighbouring pair shares the corner where their facing faces meet (miter), or a
 * bevel when that corner is further than 3 half-thicknesses away. A lone end is cut
 * square at the endpoint, or trimmed to the near face of a wall whose body it touches
 * (T-junction). Each polygon is listed as: cap at `a` (right face → left face), left
 * face, cap at `b` (left → right), right face back. Straight walls with openings are
 * split into one polygon per solid piece (curved walls never carry openings).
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
    if (node.length === 1) caps.set(node[0], tJointCap(node[0], walls, lines) ?? buttCap(node[0]));
    else junctionCaps(node, caps);
  }
  const out = new Map<string, Pt[][]>();
  for (const w of walls) {
    const line = lines.get(w.id);
    if (!line) continue;
    const [ea, eb] = endsOf.get(w.id)!;
    const { left, right } = sideVertices(line, w.thickness / 2);
    const outline = [...caps.get(ea)!, ...left, ...caps.get(eb)!, ...right.reverse()];
    out.set(w.id, !w.curve && w.openings?.length ? splitAtOpenings(w, outline) : [outline]);
  }
  return out;
}

const cache = new WeakMap<Wall[], Map<string, Pt[][]>>();

/** `wallOutlines`, memoized on the walls array identity (ops replace the array on every wall change). */
export function cachedWallOutlines(walls: Wall[]): Map<string, Pt[][]> {
  let hit = cache.get(walls);
  if (!hit) cache.set(walls, (hit = wallOutlines(walls)));
  return hit;
}

/** SVG path data for a wall's pieces: one closed subpath per piece. */
export function outlinePath(pieces: Pt[][]): string {
  return pieces
    .map((poly) => `${poly.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")} Z`)
    .join(" ");
}

/** Centerline path data, for overlays drawn along the wall (clipped to its outline). */
export function wallCenterPath(w: Wall): string {
  return w.curve
    ? `M${w.a.x} ${w.a.y} Q${w.curve.x} ${w.curve.y} ${w.b.x} ${w.b.y}`
    : `M${w.a.x} ${w.a.y} L${w.b.x} ${w.b.y}`;
}

/** Classes on a wall's body group (fill + pattern overlays, not doors); per-wall styles hang off this. */
export function wallBodyClass(_w: Wall): string {
  return "wall-body";
}
