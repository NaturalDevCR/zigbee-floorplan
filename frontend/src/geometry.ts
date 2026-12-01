import type { Floor, Opening, Pt, Room, Wall } from "./types";

export interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const EPS = 1e-9;

export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: Pt, b: Pt, t: number): Pt => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

const onSegment = (a: Pt, b: Pt, q: Pt) =>
  Math.min(a.x, b.x) - EPS <= q.x &&
  q.x <= Math.max(a.x, b.x) + EPS &&
  Math.min(a.y, b.y) - EPS <= q.y &&
  q.y <= Math.max(a.y, b.y) + EPS;

/** True when segment ab touches or crosses segment cd. */
export function segIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) &&
      ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) {
    return true;
  }
  if (Math.abs(d1) <= EPS && onSegment(c, d, a)) return true;
  if (Math.abs(d2) <= EPS && onSegment(c, d, b)) return true;
  if (Math.abs(d3) <= EPS && onSegment(a, b, c)) return true;
  if (Math.abs(d4) <= EPS && onSegment(a, b, d)) return true;
  return false;
}

/** Intersection of segment ab with cd; t along ab, u along cd. */
export function segIntersectPoint(
  a: Pt,
  b: Pt,
  c: Pt,
  d: Pt,
): (Pt & { t: number; u: number }) | null {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < EPS) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / denom;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / denom;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return { x: a.x + t * rx, y: a.y + t * ry, t, u };
}

export function projectOnSegment(p: Pt, a: Pt, b: Pt): Pt & { t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 < EPS ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return { x: a.x + t * dx, y: a.y + t * dy, t };
}

export function distToSegment(p: Pt, a: Pt, b: Pt): number {
  return dist(p, projectOnSegment(p, a, b));
}

export function pointInPolygon(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

export function polygonArea(poly: Pt[]): number {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    s += (poly[j].x + poly[i].x) * (poly[j].y - poly[i].y);
  }
  return Math.abs(s) / 2;
}

export function polygonCentroid(poly: Pt[]): Pt {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return { x: x / poly.length, y: y / poly.length };
}

/** A wall's straight sub-segments that actually have material, with each door/
 * window opening's span cut out. A wall with no openings returns itself whole. */
export function wallSegmentsExcludingOpenings(wall: Wall): { a: Pt; b: Pt }[] {
  const openings = wall.openings;
  if (!openings?.length) return [{ a: wall.a, b: wall.b }];
  const total = dist(wall.a, wall.b);
  if (total <= EPS) return [{ a: wall.a, b: wall.b }];
  const cuts = openings
    .map((o): [number, number] => {
      const halfT = o.width / 2 / total;
      return [Math.max(0, o.offset - halfT), Math.min(1, o.offset + halfT)];
    })
    .sort((x, y) => x[0] - y[0]);
  const segs: { a: Pt; b: Pt }[] = [];
  let t = 0;
  for (const [t0, t1] of cuts) {
    if (t0 > t) segs.push({ a: lerp(wall.a, wall.b, t), b: lerp(wall.a, wall.b, t0) });
    t = Math.max(t, t1);
  }
  if (t < 1) segs.push({ a: lerp(wall.a, wall.b, t), b: wall.b });
  return segs;
}

/** Quadratic Bézier a→b bent toward `control`, sampled into a polyline. */
export function flattenEdge(a: Pt, b: Pt, control: Pt | null | undefined, steps = 12): Pt[] {
  if (!control) return [a, b];
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push({
      x: u * u * a.x + 2 * u * t * control.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * control.y + t * t * b.y,
    });
  }
  out[0] = a;
  out[steps] = b;
  return out;
}

export const curveMidpoint = (a: Pt, b: Pt, c: Pt): Pt => ({
  x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x,
  y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y,
});

export const controlFromMidpoint = (a: Pt, b: Pt, m: Pt): Pt => ({
  x: 2 * m.x - (a.x + b.x) / 2,
  y: 2 * m.y - (a.y + b.y) / 2,
});

/** `c` carried by the similarity transform that takes chord a→b onto a2→b2; undefined if a2→b2 is degenerate. */
export function remapControl(c: Pt, a: Pt, b: Pt, a2: Pt, b2: Pt): Pt | undefined {
  if (a.x === a2.x && a.y === a2.y && b.x === b2.x && b.y === b2.y) return c;
  const d2 = sub(b2, a2);
  if (Math.hypot(d2.x, d2.y) <= 1e-9) return undefined;
  const d = sub(b, a);
  const l2 = d.x * d.x + d.y * d.y;
  if (l2 <= 1e-18) return undefined;
  const v = sub(c, a);
  const u = (v.x * d.x + v.y * d.y) / l2;
  const w = (d.x * v.y - d.y * v.x) / l2;
  return { x: a2.x + u * d2.x - w * d2.y, y: a2.y + u * d2.y + w * d2.x };
}

export function polylineLength(pts: Pt[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
  return len;
}

export function wallPolyline(wall: Wall): Pt[] {
  return flattenEdge(wall.a, wall.b, wall.curve);
}

export const MIN_WALL_HEIGHT = 0.1;
export const MAX_WALL_HEIGHT = 20;

/** A wall height clamped to [MIN_WALL_HEIGHT, MAX_WALL_HEIGHT]; undefined when `h` is not a
 * finite number or reaches `floorHeight` (a wall that tall is a full-height wall). */
export function clampWallHeight(h: unknown, floorHeight: number): number | undefined {
  if (typeof h !== "number" || !Number.isFinite(h)) return undefined;
  const v = Math.min(MAX_WALL_HEIGHT, Math.max(MIN_WALL_HEIGHT, h));
  return v >= floorHeight ? undefined : v;
}

/** Height of a half wall on `floor`, or null for a full-height wall. */
export function halfWallHeight(wall: Wall, floor: Pick<Floor, "height">): number | null {
  return wall.height !== undefined && wall.height < floor.height ? wall.height : null;
}

/** Measurement label for a half wall ("h 1.0 m", "h 0.85 m"); null for a full-height wall. */
export function wallHeightLabel(wall: Wall, floor: Pick<Floor, "height">): string | null {
  const h = halfWallHeight(wall, floor);
  if (h === null) return null;
  const r = Math.round(h * 100) / 100;
  const oneDecimal = Math.abs(r * 10 - Math.round(r * 10)) < 1e-9;
  return `h ${r.toFixed(oneDecimal ? 1 : 2)} m`;
}

/** Centerline polylines of a wall's solid pieces (door spans cut out, curves flattened);
 * drawn dashed over half walls. */
export function halfWallAxis(wall: Wall): Pt[][] {
  if (wall.curve) return [wallPolyline(wall)];
  return wallSegmentsExcludingOpenings(wall).map((s) => [s.a, s.b]);
}

/** Room outline with curved edges sampled; returns `room.points` itself when no edge is curved. */
export function roomPolyline(room: Room): Pt[] {
  if (!room.curves?.some((c) => c)) return room.points;
  const n = room.points.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const seg = flattenEdge(room.points[i], room.points[(i + 1) % n], room.curves[i]);
    for (let k = 0; k < seg.length - 1; k++) out.push(seg[k]);
  }
  return out;
}

export interface DoorSymbol {
  /** the opening's two ends on the wall, in a→b order */
  jambs: [Pt, Pt];
  /** absent for a plain opening (swing "none") */
  swing: {
    hinge: Pt;
    /** free end of the open leaf, perpendicular to the wall */
    leafEnd: Pt;
    /** the jamb the leaf closes against */
    arcStart: Pt;
    radius: number;
    /** SVG arc sweep flag that keeps the quarter circle centered on the hinge */
    sweep: 0 | 1;
  } | null;
}

/** Unit vector toward the side of the wall a door's leaf opens to: the wall's left side
 * (a→b, `normal = (-dir.y, dir.x)`), mirrored when `flip` is set. Null without a leaf. */
export function doorOpenSide(wall: Wall, o: Opening): Pt | null {
  const length = dist(wall.a, wall.b);
  if (length <= EPS || o.swing === "none") return null;
  const dir = { x: (wall.b.x - wall.a.x) / length, y: (wall.b.y - wall.a.y) / length };
  const k = o.flip ? -1 : 1;
  return { x: -dir.y * k, y: dir.x * k };
}

/** Plan-view door symbol: the leaf drawn open at 90° from the hinge jamb, swinging into the
 * side given by `doorOpenSide` (`normal × (flip ? -1 : 1)`), plus the arc its free end travels. */
export function doorSymbol(wall: Wall, o: Opening): DoorSymbol | null {
  const length = dist(wall.a, wall.b);
  if (length <= EPS) return null;
  const halfT = o.width / 2 / length;
  const p0 = lerp(wall.a, wall.b, Math.max(0, o.offset - halfT));
  const p1 = lerp(wall.a, wall.b, Math.min(1, o.offset + halfT));
  const normal = doorOpenSide(wall, o);
  if (!normal) return { jambs: [p0, p1], swing: null };
  const hinge = o.swing === "right" ? p0 : p1;
  const arcStart = o.swing === "right" ? p1 : p0;
  const radius = dist(p0, p1);
  const leafEnd = add(hinge, scale(normal, radius));
  const sweep = cross(hinge, arcStart, leafEnd) > 0 ? 1 : 0;
  return { jambs: [p0, p1], swing: { hinge, leafEnd, arcStart, radius, sweep } };
}

const ARROWS = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];

/** Arrow character pointing along `v` on screen (SVG axes: +y is down). */
export function sideArrow(v: Pt): string {
  const i = Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4));
  return ARROWS[((i % 8) + 8) % 8];
}

/** Where a room's name/area label sits: the stored labelPos if it's inside the
 * room, else near the top-left corner, else the centroid as a last resort. */
export function roomLabelAnchor(room: Room, scale: number, offset: Pt = { x: 0, y: 0 }): Pt {
  const pts = roomPolyline(room).map((pt) => add(pt, offset));
  if (room.labelPos) {
    const lp = add(room.labelPos, offset);
    if (pointInPolygon(lp, pts)) return lp;
    return polygonCentroid(pts);
  }
  const box = bboxOf(pts)!;
  // top-left corner keeps labels clear of devices, which tend to sit mid-room
  const near = { x: box.minX + 10 / scale, y: box.minY + 18 / scale };
  if (pointInPolygon(near, pts)) return near;
  return polygonCentroid(pts);
}

export function bboxOf(points: Pt[]): BBox | null {
  if (!points.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function unionBBox(a: BBox | null, b: BBox | null): BBox | null {
  if (!a) return b;
  if (!b) return a;
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

export const bboxCenter = (b: BBox): Pt => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });

export function rectContains(r: BBox, p: Pt): boolean {
  return p.x >= r.minX && p.x <= r.maxX && p.y >= r.minY && p.y <= r.maxY;
}
