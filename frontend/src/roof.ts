import type { Pt, Roof } from "./types";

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
