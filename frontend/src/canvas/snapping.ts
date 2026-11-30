import { dist, projectOnSegment } from "../geometry";
import type { Floor, Pt, Wall } from "../types";

export interface SnapContext {
  /** grid step, meters */
  grid: number;
  vertices: Pt[];
  /** straight walls the cursor may snap onto */
  walls: Wall[];
  /** world-space distance considered "close" */
  tolerance: number;
  /** "Grilla": snap to grid points / grid lines (and the axis lock) */
  gridOn: boolean;
  /** "Objetos": snap to wall ends, room corners and wall bodies */
  objectsOn: boolean;
  /** previous point of a drawing tool: enables the horizontal/vertical axis lock */
  anchor?: Pt | null;
  /** Shift held: no snapping at all */
  disabled?: boolean;
  /** vertices to ignore (e.g. the one being dragged); walls ending there are ignored too */
  exclude?: Pt[];
}

/** What a tool asks for; the canvas turns it into a `SnapContext`. */
export interface SnapOptions {
  anchor?: Pt | null;
  exclude?: Pt[];
  /** Shift held */
  free?: boolean;
  /** grid only: ignore vertices and walls */
  gridOnly?: boolean;
}

export type SnapKind = "none" | "grid" | "vertex" | "wall" | "axis";

export interface SnapResult {
  pt: Pt;
  kind: SnapKind;
}

const SAME = 1e-6;
const roundTo = (v: number, step: number) => Math.round(v / step) * step;
/** strips float noise (0.30000000000000004 → 0.3) and turns -0 into 0 */
const clean = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
const validStep = (g: number) => Number.isFinite(g) && g > 0;

/** Nearest grid point; `raw` unchanged for an invalid step. */
export function gridPoint(raw: Pt, grid: number): Pt {
  if (!validStep(grid)) return { x: raw.x, y: raw.y };
  return { x: clean(roundTo(raw.x, grid)), y: clean(roundTo(raw.y, grid)) };
}

/** Where wall `w` crosses the vertical line x = `x`, if inside the wall. */
function crossX(w: Wall, x: number): Pt | null {
  const dx = w.b.x - w.a.x;
  if (Math.abs(dx) < SAME) return null;
  const t = (x - w.a.x) / dx;
  return t < -SAME || t > 1 + SAME ? null : { x, y: w.a.y + t * (w.b.y - w.a.y) };
}

/** Where wall `w` crosses the horizontal line y = `y`, if inside the wall. */
function crossY(w: Wall, y: number): Pt | null {
  const dy = w.b.y - w.a.y;
  if (Math.abs(dy) < SAME) return null;
  const t = (y - w.a.y) / dy;
  return t < -SAME || t > 1 + SAME ? null : { x: w.a.x + t * (w.b.x - w.a.x), y };
}

function nearest(pts: (Pt | null)[], to: Pt): Pt | null {
  let best: Pt | null = null;
  let bestD = Infinity;
  for (const q of pts) {
    if (!q) continue;
    const d = dist(q, to);
    if (d < bestD) {
      best = q;
      bestD = d;
    }
  }
  return best;
}

/**
 * Point on straight wall `w` for a cursor at `raw` (`on` = raw projected onto w). With the grid on:
 * where w crosses the horizontal/vertical through the anchor when that is within tolerance of the
 * cursor, else where it crosses the nearest grid line; null when no grid line crosses the wall.
 * With the grid off: the projection itself.
 */
function wallSnapPoint(w: Wall, on: Pt, raw: Pt, ctx: SnapContext): Pt | null {
  if (!ctx.gridOn || !validStep(ctx.grid)) return on;
  const a = ctx.anchor;
  if (a) {
    const axis = nearest(
      [crossX(w, a.x), crossY(w, a.y)].filter((q) => q !== null && dist(q, raw) <= ctx.tolerance),
      raw,
    );
    if (axis) return axis;
  }
  const g = ctx.grid;
  return nearest(
    [
      crossX(w, Math.floor(on.x / g) * g),
      crossX(w, Math.ceil(on.x / g) * g),
      crossY(w, Math.floor(on.y / g) * g),
      crossY(w, Math.ceil(on.y / g) * g),
    ],
    on,
  );
}

/**
 * Snap priority: vertex (Objetos) > wall at a grid-line crossing (Objetos) > horizontal/vertical
 * axis lock from the anchor (Grilla) > grid point (Grilla) > free.
 */
export function snapPoint(raw: Pt, ctx: SnapContext): SnapResult {
  if (ctx.disabled) return { pt: raw, kind: "none" };
  const excluded = (p: Pt) => ctx.exclude?.some((e) => dist(e, p) < SAME) ?? false;

  if (ctx.objectsOn) {
    let best: Pt | null = null;
    let bestD = ctx.tolerance;
    for (const v of ctx.vertices) {
      if (excluded(v)) continue;
      const d = dist(v, raw);
      if (d <= bestD) {
        best = v;
        bestD = d;
      }
    }
    if (best) return { pt: { x: best.x, y: best.y }, kind: "vertex" };

    const near = ctx.walls
      .filter((w) => !w.curve && !excluded(w.a) && !excluded(w.b))
      .map((w) => {
        const proj = projectOnSegment(raw, w.a, w.b);
        const on = { x: proj.x, y: proj.y };
        return { w, on, d: dist(on, raw) };
      })
      .filter((h) => h.d <= ctx.tolerance)
      .sort((x, y) => x.d - y.d);
    for (const h of near) {
      const pt = wallSnapPoint(h.w, h.on, raw, ctx);
      if (pt) return { pt: { x: clean(pt.x), y: clean(pt.y) }, kind: "wall" };
    }
  }

  if (!ctx.gridOn || !validStep(ctx.grid)) return { pt: raw, kind: "none" };

  const a = ctx.anchor;
  if (a) {
    const offH = Math.abs(raw.y - a.y);
    const offV = Math.abs(raw.x - a.x);
    if (Math.min(offH, offV) <= ctx.tolerance) {
      const g = gridPoint(raw, ctx.grid);
      return { pt: offH <= offV ? { x: g.x, y: a.y } : { x: a.x, y: g.y }, kind: "axis" };
    }
  }

  return { pt: gridPoint(raw, ctx.grid), kind: "grid" };
}

/** Snap context for a floor: wall ends + room corners as vertices, straight walls as wall targets. */
export function snapContextFor(
  floor: Floor | undefined,
  base: { grid: number; tolerance: number; gridOn: boolean; objectsOn: boolean },
  opts: SnapOptions = {},
): SnapContext {
  const objects = base.objectsOn && !opts.gridOnly;
  return {
    grid: base.grid,
    tolerance: base.tolerance,
    gridOn: base.gridOn,
    objectsOn: objects,
    vertices: objects && floor ? [...floor.walls.flatMap((w) => [w.a, w.b]), ...floor.rooms.flatMap((r) => r.points)] : [],
    walls: objects && floor ? floor.walls.filter((w) => !w.curve) : [],
    anchor: opts.anchor ?? null,
    disabled: opts.free,
    exclude: opts.exclude,
  };
}

/** Snap toggles from stored panel prefs; anything but an explicit boolean means on. */
export function readSnapPrefs(raw: unknown): { snapGrid: boolean; snapObjects: boolean } {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    snapGrid: typeof o.snapGrid === "boolean" ? o.snapGrid : true,
    snapObjects: typeof o.snapObjects === "boolean" ? o.snapObjects : true,
  };
}

const NICE_STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];

/**
 * Grid lines to draw. `minor` is the snap step when that step is at least `minPx` on screen;
 * otherwise it is the smallest legible "nice" multiple of it, so every drawn line lies on snap points.
 * `major` is every meter, or 5 × minor once minor reaches 1 m.
 */
export function gridSteps(snap: number, scale: number, minPx = 6): { minor: number; major: number } {
  const step = validStep(snap) ? snap : 0.25;
  const isMultiple = (v: number) => Math.abs(v / step - Math.round(v / step)) < 1e-6;
  const candidates = [step, ...NICE_STEPS.filter((s) => s > step + 1e-9 && isMultiple(s))];
  const minor = candidates.find((s) => s * scale >= minPx) ?? candidates[candidates.length - 1];
  return { minor, major: minor < 1 ? 1 : minor * 5 };
}
