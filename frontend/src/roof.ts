import { distToSegment, lerp, pointInPolygon, projectOnSegment, roomPolyline, segIntersectPoint } from "./geometry";
import type { Pt, Roof, Room } from "./types";

const clean = (v: number) => Math.round(v * 1e9) / 1e9;

/** Ridge direction u and its perpendicular n (the slope direction, pointing toward the high side). */
function axes(roof: Roof) {
  const a = (roof.ridgeAngleDeg * Math.PI) / 180;
  const u = { x: Math.cos(a), y: Math.sin(a) };
  const n = { x: -u.y, y: u.x };
  return { u, n };
}

function extents(outline: Pt[], roof: Roof) {
  const { u, n } = axes(roof);
  let umin = Infinity, umax = -Infinity, smin = Infinity, smax = -Infinity;
  for (const pt of outline) {
    const pu = pt.x * u.x + pt.y * u.y;
    const ps = pt.x * n.x + pt.y * n.y;
    umin = Math.min(umin, pu);
    umax = Math.max(umax, pu);
    smin = Math.min(smin, ps);
    smax = Math.max(smax, ps);
  }
  return { u, n, umin, umax, smin, smax };
}

export function roofHeightAt(outline: Pt[], roof: Roof, pt: Pt): number {
  if (roof.shape === "flat") return roof.lowHeight;
  const { n, smin, smax } = extents(outline, roof);
  const span = smax - smin;
  if (span <= 0) return roof.lowHeight;
  const s = pt.x * n.x + pt.y * n.y;
  const t = roof.shape === "shed" ? (s - smin) / span : 1 - Math.abs(s - (smin + smax) / 2) / (span / 2);
  return roof.lowHeight + (roof.highHeight - roof.lowHeight) * Math.min(1, Math.max(0, t));
}

/** `ridge` is the ridge (gable) or high edge (shed); `eaves` the low edge(s); `low`/`high` label anchors. */
export function roofLines(outline: Pt[], roof: Roof): { ridge: [Pt, Pt]; eaves: [Pt, Pt][]; low: Pt; high: Pt } {
  const { u, n, umin, umax, smin, smax } = extents(outline, roof);
  const at = (pu: number, ps: number): Pt => ({ x: clean(pu * u.x + ps * n.x), y: clean(pu * u.y + ps * n.y) });
  const line = (ps: number): [Pt, Pt] => [at(umin, ps), at(umax, ps)];
  const umid = (umin + umax) / 2;
  if (roof.shape === "gable") {
    const sc = (smin + smax) / 2;
    return { ridge: line(sc), eaves: [line(smin), line(smax)], low: at(umid, smin), high: at(umid, sc) };
  }
  return { ridge: line(smax), eaves: [line(smin)], low: at(umid, smin), high: at(umid, smax) };
}

const onOrInside = (pt: Pt, outline: Pt[], eps: number) =>
  pointInPolygon(pt, outline) || outline.some((a, i) => distToSegment(pt, a, outline[(i + 1) % outline.length]) <= eps);

/** True when the polygon `corners` lies inside `outline`, touching walls allowed. Each edge is
 * split wherever it meets the outline and every piece must stay inside, so edges that cross a
 * wall, or run across a notch while only touching its corners, are rejected. */
export function rectFitsOutline(corners: Pt[], outline: Pt[], eps = 1e-6): boolean {
  if (!corners.every((c) => onOrInside(c, outline, eps))) return false;
  return corners.every((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const ts = [0, 1];
    outline.forEach((c, k) => {
      const d = outline[(k + 1) % outline.length];
      const hit = segIntersectPoint(a, b, c, d);
      if (hit) ts.push(hit.t);
      if (distToSegment(c, a, b) <= eps) ts.push(projectOnSegment(c, a, b).t);
    });
    ts.sort((x, y) => x - y);
    return ts.every((t, k) => k === 0 || t - ts[k - 1] <= eps || onOrInside(lerp(a, b, (t + ts[k - 1]) / 2), outline, eps));
  });
}

/** `room` without the skylights its current outline no longer contains; the same object when all fit. */
export function pruneSkylights(room: Room): Room {
  const openings = room.roof?.openings;
  if (!openings?.length) return room;
  const outline = roomPolyline(room);
  const kept = openings.filter((o) => rectFitsOutline(o.points, outline));
  if (kept.length === openings.length) return room;
  const { openings: _drop, ...roof } = room.roof!;
  return { ...room, roof: kept.length ? { ...roof, openings: kept } : roof };
}
