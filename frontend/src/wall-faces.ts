import {
  bboxOf,
  dist,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  projectOnSegment,
  roomPolyline,
  segIntersectPoint,
  wallPolyline,
} from "./geometry";
import type { Pt, Room, Wall } from "./types";

/** Enclosed regions smaller than this (m²) are slivers between nearly-touching walls, not rooms. */
export const MIN_FACE_AREA = 0.25;
/** Points closer than this (m) become one graph node. */
const MERGE = 1e-4;

interface Seg {
  a: Pt;
  b: Pt;
  wall: number;
  /** points to split this segment at (crossings, T-junctions); a and b are implicit */
  cuts: Pt[];
}

interface EndSnap {
  pt: Pt;
  wall: number;
  seg: number;
}

/** A wall end lying on another wall's body (within that wall's half-thickness) is pulled onto its centerline. */
function snapEnd(p: Pt, walls: Wall[], polys: Pt[][]): EndSnap | null {
  let best: EndSnap | null = null;
  let bestD = Infinity;
  for (let i = 0; i < walls.length; i++) {
    const poly = polys[i];
    // walls that already end here are joined at a corner, not a T
    if (dist(poly[0], p) <= MERGE || dist(poly[poly.length - 1], p) <= MERGE) continue;
    const tol = walls[i].thickness / 2 + 1e-9;
    for (let k = 0; k < poly.length - 1; k++) {
      const q = projectOnSegment(p, poly[k], poly[k + 1]);
      const d = dist(p, q);
      if (d <= tol && d < bestD) {
        bestD = d;
        best = { pt: { x: q.x, y: q.y }, wall: i, seg: k };
      }
    }
  }
  return best;
}

/** Spatial hash that merges points closer than MERGE into one node id. */
class NodeIndex {
  readonly pts: Pt[] = [];
  private readonly grid = new Map<string, number[]>();

  id(p: Pt): number {
    const gx = Math.round(p.x / MERGE);
    const gy = Math.round(p.y / MERGE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const i of this.grid.get(`${gx + dx},${gy + dy}`) ?? []) {
          if (dist(this.pts[i], p) <= MERGE) return i;
        }
      }
    }
    const i = this.pts.length;
    this.pts.push({ x: p.x, y: p.y });
    const key = `${gx},${gy}`;
    const cell = this.grid.get(key);
    if (cell) cell.push(i);
    else this.grid.set(key, [i]);
    return i;
  }
}

const signedArea = (poly: Pt[]): number => {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += poly[j].x * poly[i].y - poly[i].x * poly[j].y;
  return s / 2;
};

/** Drop vertices that sit on a straight run between their neighbours (T and crossing points on a straight edge). */
function dropCollinear(poly: Pt[]): Pt[] {
  const out = poly.slice();
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length && out.length > 3; i++) {
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const vx = c.x - b.x;
      const vy = c.y - b.y;
      const lu = Math.hypot(ux, uy);
      const lv = Math.hypot(vx, vy);
      if (lu < 1e-12 || lv < 1e-12) continue;
      const sin = (ux * vy - uy * vx) / (lu * lv);
      if (Math.abs(sin) < 1e-6 && ux * vx + uy * vy > 0) {
        out.splice(i, 1);
        changed = true;
        i--;
      }
    }
  }
  return out;
}

/**
 * Regions enclosed by wall centerlines. Walls (curves flattened) are split at
 * crossings and T-junctions, dangling chains are pruned, and every bounded face
 * of the resulting planar graph is returned as a polygon (counter-clockwise in
 * math orientation). The outer face and faces under MIN_FACE_AREA are dropped.
 */
export function wallFaces(walls: Wall[]): Pt[][] {
  const polys = walls.map((w) => wallPolyline(w).map((p) => ({ x: p.x, y: p.y })));
  const snaps = walls.map((_, i) => ({
    a: snapEnd(polys[i][0], walls, polys),
    b: snapEnd(polys[i][polys[i].length - 1], walls, polys),
  }));
  // segments with snapped ends
  const segs: Seg[] = [];
  const firstSeg: number[] = [];
  polys.forEach((poly, i) => {
    const pts = poly.slice();
    if (snaps[i].a) pts[0] = snaps[i].a!.pt;
    if (snaps[i].b) pts[pts.length - 1] = snaps[i].b!.pt;
    firstSeg.push(segs.length);
    for (let k = 0; k < pts.length - 1; k++) segs.push({ a: pts[k], b: pts[k + 1], wall: i, cuts: [] });
  });
  // T-junctions: split the target wall where the end landed
  snaps.forEach((s) => {
    for (const end of [s.a, s.b]) if (end) segs[firstSeg[end.wall] + end.seg].cuts.push(end.pt);
  });
  // crossings between different walls
  const boxes = segs.map((s) => bboxOf([s.a, s.b])!);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      if (segs[i].wall === segs[j].wall) continue;
      const bi = boxes[i];
      const bj = boxes[j];
      if (bi.maxX < bj.minX - MERGE || bj.maxX < bi.minX - MERGE || bi.maxY < bj.minY - MERGE || bj.maxY < bi.minY - MERGE) continue;
      const x = segIntersectPoint(segs[i].a, segs[i].b, segs[j].a, segs[j].b);
      if (!x) continue;
      const pt = { x: x.x, y: x.y };
      segs[i].cuts.push(pt);
      segs[j].cuts.push(pt);
    }
  }
  // planar graph
  const nodes = new NodeIndex();
  const adj = new Map<number, Set<number>>();
  const link = (u: number, v: number) => {
    if (u === v) return;
    if (!adj.has(u)) adj.set(u, new Set());
    if (!adj.has(v)) adj.set(v, new Set());
    adj.get(u)!.add(v);
    adj.get(v)!.add(u);
  };
  for (const s of segs) {
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-18) continue;
    const pts = [s.a, ...s.cuts, s.b]
      .map((p) => ({ p, t: ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / len2 }))
      .sort((m, n) => m.t - n.t);
    for (let k = 0; k < pts.length - 1; k++) link(nodes.id(pts[k].p), nodes.id(pts[k + 1].p));
  }
  // prune dangling chains (open walls, stubs)
  const queue = [...adj.keys()].filter((n) => adj.get(n)!.size < 2);
  while (queue.length) {
    const n = queue.pop()!;
    const nb = adj.get(n);
    if (!nb) continue;
    adj.delete(n);
    for (const m of nb) {
      const mn = adj.get(m);
      if (!mn) continue;
      mn.delete(n);
      if (mn.size < 2) queue.push(m);
    }
  }
  // neighbours sorted by angle around each node
  const P = nodes.pts;
  const order = new Map<number, number[]>();
  for (const [n, nb] of adj) {
    order.set(
      n,
      [...nb].sort((u, v) => Math.atan2(P[u].y - P[n].y, P[u].x - P[n].x) - Math.atan2(P[v].y - P[n].y, P[v].x - P[n].x)),
    );
  }
  // trace faces: after u→v, turn to the neighbour of v just before u in angular order
  const N = P.length;
  const seen = new Set<number>();
  const faces: Pt[][] = [];
  for (const [u0, nb] of order) {
    for (const v0 of nb) {
      if (seen.has(u0 * N + v0)) continue;
      const cycle: number[] = [];
      let u = u0;
      let v = v0;
      while (!seen.has(u * N + v)) {
        seen.add(u * N + v);
        cycle.push(u);
        const around = order.get(v)!;
        const i = around.indexOf(u);
        const w = around[(i - 1 + around.length) % around.length];
        u = v;
        v = w;
      }
      const poly = cycle.map((n) => ({ x: P[n].x, y: P[n].y }));
      if (signedArea(poly) <= 0) continue; // the outer face of each connected group
      if (polygonArea(poly) < MIN_FACE_AREA) continue;
      faces.push(dropCollinear(poly));
    }
  }
  return faces;
}

const memo = new WeakMap<Wall[], Pt[][]>();

/** `wallFaces` memoized on the walls array identity (ops replace the array whenever a wall changes). */
export function floorFaces(walls: Wall[]): Pt[][] {
  let faces = memo.get(walls);
  if (!faces) {
    faces = wallFaces(walls);
    memo.set(walls, faces);
  }
  return faces;
}

/** A point well inside the polygon: the middle of the widest horizontal chord. */
export function interiorPoint(poly: Pt[]): Pt {
  const box = bboxOf(poly);
  if (!box) return { x: 0, y: 0 };
  let best: Pt | null = null;
  let bestW = -1;
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const y = box.minY + (box.maxY - box.minY) * f;
    const xs: number[] = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[j];
      const b = poly[i];
      if (a.y > y !== b.y > y) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const w = xs[k + 1] - xs[k];
      if (w > bestW) {
        bestW = w;
        best = { x: (xs[k] + xs[k + 1]) / 2, y };
      }
    }
  }
  return best ?? polygonCentroid(poly);
}

const onBoundary = (pt: Pt, poly: Pt[]): boolean => {
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (dist(pt, projectOnSegment(pt, poly[j], poly[i])) <= MERGE) return true;
  }
  return false;
};

const overlapMemo = new WeakMap<Pt[][], WeakMap<Room[], Pt[][]>>();
const ROOM_MATCH = 0.05;

/**
 * Faces no room represents or subdivides: a face is dropped when a room covers it
 * (the face's interior point is in the room and the areas are within 5%), or a room
 * sits inside it (the room's interior point, or any room vertex, lies strictly
 * inside the face). A walled closet inside a larger room still shows; a room that
 * only shares a wall with the face doesn't count. Memoized on the faces and rooms
 * array identities.
 */
export function facesWithoutRoom(faces: Pt[][], rooms: Room[]): Pt[][] {
  if (!rooms.length) return faces;
  let byRooms = overlapMemo.get(faces);
  if (!byRooms) {
    byRooms = new WeakMap();
    overlapMemo.set(faces, byRooms);
  }
  let out = byRooms.get(rooms);
  if (out) return out;
  const polys = rooms.map((r) => {
    const poly = roomPolyline(r);
    return { poly, inner: interiorPoint(poly), area: polygonArea(poly) };
  });
  out = faces.filter((face) => {
    const inner = interiorPoint(face);
    const area = polygonArea(face);
    return !polys.some(
      (r) =>
        (Math.abs(r.area - area) <= ROOM_MATCH * area && pointInPolygon(inner, r.poly)) ||
        (pointInPolygon(r.inner, face) && !onBoundary(r.inner, face)) ||
        r.poly.some((v) => pointInPolygon(v, face) && !onBoundary(v, face)),
    );
  });
  byRooms.set(rooms, out);
  return out;
}

/** The smallest face containing `pt`, or null. */
export function faceAt(faces: Pt[][], pt: Pt): Pt[] | null {
  let best: Pt[] | null = null;
  let bestArea = Infinity;
  for (const f of faces) {
    if (!pointInPolygon(pt, f)) continue;
    const a = polygonArea(f);
    if (a < bestArea) {
      bestArea = a;
      best = f;
    }
  }
  return best;
}
