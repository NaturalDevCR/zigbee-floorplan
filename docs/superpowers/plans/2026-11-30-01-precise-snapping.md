# Precise Snapping Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every snapped point land exactly on the visible grid (or on a real vertex / wall line), let the user switch grid and object snapping on and off, and make drawn wall lengths match their measured and edited lengths.

**Architecture:** `canvas/snapping.ts` gets new rules: vertex, then wall-at-grid-line crossing, then axis lock from the anchor, then grid point. The 15° angle snap is removed. The rules are gated by two new `SnapContext` flags (`gridOn`, `objectsOn`), which come from the `snapGrid` / `snapObjects` canvas properties the panel keeps in prefs. Devices and furniture snap their center through a new `ToolHost.snapGrid`. The grid is drawn at the snap step, or at a legible multiple of it, and drawing tools show an "x, y" readout. Walls render with butt caps. A new `setWallLength` op makes the inspector's length field editable.

**Tech Stack:** TypeScript, Lit, Vitest

## Global Constraints

- Old saved projects load and render identically, except for the intended visual change to wall joins (feature F). Every new field is optional and validated in `normalizeProject`; hostile JSON is clamped or dropped, never thrown.
- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Every model change is an immutable op in `frontend/src/project/ops.ts` with Vitest coverage; one user gesture = one undo step.
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The RF worker request (`rfProject`) only carries fields the RF model reads. Wall `height` is one of them; text labels are not.

This plan adds no persisted project fields. The only new persisted values are two panel prefs (`snapGrid`, `snapObjects`) in localStorage, read through `readSnapPrefs`, which treats anything other than a boolean as "on".

Interfaces this plan produces for later plans:
- `SnapContext` (`canvas/snapping.ts`) has `gridOn: boolean` and `objectsOn: boolean`. `SnapKind` is `"none" | "grid" | "vertex" | "wall" | "axis"`; `"angle"` is gone.
- `ZfpCanvas` properties `snapGrid: boolean` and `snapObjects: boolean` (default `true`). The panel prefs keys `snapGrid` and `snapObjects` default to `true`.
- `ToolHost.snapGrid(pt: Pt, free: boolean): Pt` returns the grid point (or `pt` unchanged when `free` is set or "Grilla" is off).
- `setWallLength(p: Project, floorId: string, wallId: string, length: number): Project` and `MIN_WALL_LENGTH` in `project/ops.ts`.
- Walls render with `stroke-linecap: butt` and exact segment ends. Plan 02 replaces wall rendering with polygons; until it lands, L-corners show a small notch.

Commands run from `frontend/`.

---

### Task 1: Precise snap rules

**Files:**
- Modify: `frontend/src/canvas/snapping.ts` (full rewrite)
- Modify: `frontend/src/canvas/tools.ts` (lines 44, 88, 115-128: `SnapOptions` import, `ToolHost.snap` signature, `snapMarker` axis case)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (line 37 import, line 104 `SNAP_PX`, properties block 113-138, declarations 140-165, constructor 186-210, `snap()` 595-608)
- Test: `frontend/test/canvas-math.test.ts` (replace the `describe("snapPoint")` block, lines 44-77)

**Interfaces:**
- Consumes: `dist`, `projectOnSegment` from `geometry.ts`; `Floor`, `Pt`, `Wall` from `types.ts`.
- Produces:
  - `interface SnapContext { grid: number; vertices: Pt[]; walls: Wall[]; tolerance: number; gridOn: boolean; objectsOn: boolean; anchor?: Pt | null; disabled?: boolean; exclude?: Pt[] }`
  - `interface SnapOptions { anchor?: Pt | null; exclude?: Pt[]; free?: boolean; gridOnly?: boolean }`
  - `type SnapKind = "none" | "grid" | "vertex" | "wall" | "axis"`
  - `snapPoint(raw: Pt, ctx: SnapContext): SnapResult`
  - `gridPoint(raw: Pt, grid: number): Pt`
  - `snapContextFor(floor: Floor | undefined, base: { grid: number; tolerance: number; gridOn: boolean; objectsOn: boolean }, opts?: SnapOptions): SnapContext`
  - `ZfpCanvas.snapGrid: boolean`, `ZfpCanvas.snapObjects: boolean` (default `true`)

- [ ] **Step 1: Write the failing tests**

In `frontend/test/canvas-math.test.ts`, replace the import lines 1-4 with:

```ts
import { describe, expect, it } from "vitest";
import { gridPoint, snapContextFor, snapPoint, type SnapContext } from "../src/canvas/snapping";
import { fitViewport, toScreen, toWorld, zoomAt } from "../src/canvas/viewport";
import { addBuilding, addFloor, addRoom, addWalls, createProject, setWallCurve } from "../src/project/ops";
import type { Pt, Wall } from "../src/types";
```

Replace the whole `describe("snapPoint", ...)` block (lines 44-77) with:

```ts
describe("snapPoint", () => {
  const wall = (id: string, a: Pt, b: Pt): Wall => ({ id, a, b, thickness: 0.1, material: "brick" });
  const walls = [wall("w", { x: 0, y: 0 }, { x: 10, y: 0 })];
  const base: SnapContext = {
    grid: 0.5,
    vertices: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
    walls,
    tolerance: 0.3,
    gridOn: true,
    objectsOn: true,
  };

  it("prefers vertices", () => {
    expect(snapPoint({ x: 9.85, y: 0.1 }, base)).toEqual({ kind: "vertex", pt: { x: 10, y: 0 } });
  });

  it("snaps onto a wall where it crosses the nearest grid line, never an arbitrary projection", () => {
    expect(snapPoint({ x: 4.33, y: 0.2 }, base)).toEqual({ kind: "wall", pt: { x: 4.5, y: 0 } });
  });

  it("keeps an off-grid wall's own line when snapping onto it", () => {
    const off = [wall("o", { x: 0, y: 1.03 }, { x: 10, y: 1.03 })];
    expect(snapPoint({ x: 2.2, y: 1.1 }, { ...base, vertices: [], walls: off })).toEqual({ kind: "wall", pt: { x: 2, y: 1.03 } });
  });

  it("snaps onto a diagonal wall at its nearest grid-line crossing", () => {
    const diag = [wall("d", { x: 0, y: 0 }, { x: 4, y: 2 })];
    expect(snapPoint({ x: 2.1, y: 1.15 }, { ...base, vertices: [], walls: diag })).toEqual({ kind: "wall", pt: { x: 2, y: 1 } });
  });

  it("prefers the crossing with the anchor's axis when snapping onto a wall", () => {
    const vert = [wall("v", { x: 5.03, y: -5 }, { x: 5.03, y: 5 })];
    const res = snapPoint({ x: 5.1, y: 1.1 }, { ...base, vertices: [], walls: vert, anchor: { x: 0, y: 1.03 } });
    expect(res).toEqual({ kind: "wall", pt: { x: 5.03, y: 1.03 } });
  });

  it("ignores walls ending at an excluded vertex", () => {
    const res = snapPoint({ x: 4.33, y: 0.2 }, { ...base, vertices: [], exclude: [{ x: 10, y: 0 }] });
    expect(res).toEqual({ kind: "grid", pt: { x: 4.5, y: 0 } });
  });

  it("locks to the horizontal through the anchor and grid-snaps x", () => {
    const res = snapPoint({ x: 3.4, y: 1.2 }, { ...base, vertices: [], walls: [], anchor: { x: 0, y: 1.03 } });
    expect(res).toEqual({ kind: "axis", pt: { x: 3.5, y: 1.03 } });
  });

  it("locks to the vertical through the anchor and grid-snaps y", () => {
    const res = snapPoint({ x: 0.1, y: 2.7 }, { ...base, vertices: [], walls: [], anchor: { x: 0.07, y: 0 } });
    expect(res).toEqual({ kind: "axis", pt: { x: 0.07, y: 2.5 } });
  });

  it("has no angle snap: diagonal moves land on grid points", () => {
    const res = snapPoint({ x: 5.1, y: 5.13 }, { ...base, vertices: [], walls: [], anchor: { x: 2, y: 2 } });
    expect(res).toEqual({ kind: "grid", pt: { x: 5, y: 5 } });
  });

  it("falls back to grid", () => {
    expect(snapPoint({ x: 3.2, y: 4.8 }, base)).toEqual({ kind: "grid", pt: { x: 3, y: 5 } });
  });

  it("lands exactly on fine grid steps", () => {
    expect(snapPoint({ x: 3.27, y: 0.93 }, { ...base, grid: 0.05, vertices: [], walls: [] }).pt).toEqual({ x: 3.25, y: 0.95 });
  });

  it("with Objetos off skips vertices and walls", () => {
    expect(snapPoint({ x: 9.85, y: 0.1 }, { ...base, objectsOn: false }).kind).toBe("grid");
    expect(snapPoint({ x: 4.33, y: 0.2 }, { ...base, objectsOn: false }).kind).toBe("grid");
  });

  it("with Grilla off leaves points free except vertex and wall snaps", () => {
    const ctx = { ...base, gridOn: false };
    expect(snapPoint({ x: 3.21, y: 4.79 }, ctx)).toEqual({ kind: "none", pt: { x: 3.21, y: 4.79 } });
    expect(snapPoint({ x: 9.85, y: 0.1 }, ctx)).toEqual({ kind: "vertex", pt: { x: 10, y: 0 } });
    expect(snapPoint({ x: 4.33, y: 0.2 }, ctx)).toEqual({ kind: "wall", pt: { x: 4.33, y: 0 } });
    expect(snapPoint({ x: 3.4, y: 1.2 }, { ...ctx, walls: [], anchor: { x: 0, y: 1.03 } }).kind).toBe("none");
  });

  it("can be disabled", () => {
    expect(snapPoint({ x: 9.9, y: 0.1 }, { ...base, disabled: true })).toEqual({ kind: "none", pt: { x: 9.9, y: 0.1 } });
  });

  it("excludes given vertices", () => {
    const res = snapPoint({ x: 0.05, y: 0.05 }, { ...base, walls: [], exclude: [{ x: 0, y: 0 }] });
    expect(res).toEqual({ kind: "grid", pt: { x: 0, y: 0 } });
  });
});

describe("gridPoint", () => {
  it("rounds to the step without float noise", () => {
    expect(gridPoint({ x: 0.31, y: 0.29 }, 0.1)).toEqual({ x: 0.3, y: 0.3 });
  });

  it("returns the point unchanged for a non-positive or non-finite step", () => {
    expect(gridPoint({ x: 1.23, y: 4.56 }, 0)).toEqual({ x: 1.23, y: 4.56 });
    expect(gridPoint({ x: 1.23, y: 4.56 }, Number.NaN)).toEqual({ x: 1.23, y: 4.56 });
  });
});

describe("snapContextFor", () => {
  function floorWithShapes() {
    const b = addBuilding(createProject(), "H");
    const f = addFloor(b.project, "G", b.buildingId);
    const w = addWalls(f.project, f.floorId, [
      { a: { x: 0, y: 0 }, b: { x: 4, y: 0 }, thickness: 0.1, material: "brick" },
      { a: { x: 0, y: 2 }, b: { x: 4, y: 2 }, thickness: 0.1, material: "brick" },
    ]);
    const curved = setWallCurve(w.project, f.floorId, w.ids[1], { x: 2, y: 3 });
    return addRoom(curved, f.floorId, "R", [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }]).project.floors[0];
  }
  const base = { grid: 0.25, tolerance: 0.2, gridOn: true, objectsOn: true };

  it("offers wall ends, room corners and only straight walls", () => {
    const floor = floorWithShapes();
    const ctx = snapContextFor(floor, base, { anchor: { x: 1, y: 1 }, exclude: [{ x: 0, y: 0 }] });
    expect(ctx.vertices).toEqual([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 2 }, { x: 4, y: 2 },
      { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 },
    ]);
    expect(ctx.walls.map((w) => w.id)).toEqual([floor.walls[0].id]);
    expect(ctx).toMatchObject({ grid: 0.25, tolerance: 0.2, gridOn: true, objectsOn: true, anchor: { x: 1, y: 1 }, exclude: [{ x: 0, y: 0 }] });
    expect(ctx.disabled).toBeFalsy();
  });

  it("drops objects for grid-only snaps and when Objetos is off", () => {
    const floor = floorWithShapes();
    for (const ctx of [snapContextFor(floor, base, { gridOnly: true }), snapContextFor(floor, { ...base, objectsOn: false })]) {
      expect(ctx.vertices).toEqual([]);
      expect(ctx.walls).toEqual([]);
      expect(ctx.objectsOn).toBe(false);
    }
  });

  it("Shift (free) disables snapping", () => {
    expect(snapContextFor(floorWithShapes(), base, { free: true }).disabled).toBe(true);
  });

  it("works without a floor", () => {
    const ctx = snapContextFor(undefined, base);
    expect(ctx.vertices).toEqual([]);
    expect(ctx.walls).toEqual([]);
    expect(ctx.anchor).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run test/canvas-math.test.ts`
Expected: FAIL. The import fails with `gridPoint`/`snapContextFor` not exported, or with TypeError `snapContextFor is not a function`.

- [ ] **Step 3: Implement**

Replace `frontend/src/canvas/snapping.ts` entirely with:

```ts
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
```

In `frontend/src/canvas/tools.ts`:

Line 44, replace `import type { SnapResult } from "./snapping";` with:

```ts
import type { SnapOptions, SnapResult } from "./snapping";
```

Line 88 (in `ToolHost`), replace the `snap(...)` member with:

```ts
  snap(raw: Pt, opts?: SnapOptions): SnapResult;
```

In `snapMarker` (lines 123-124), replace:

```ts
    case "angle":
      return svg`<circle class="snap angle" cx=${s.x} cy=${s.y} r="6"></circle>`;
```

with:

```ts
    case "axis":
      return svg`<circle class="snap axis" cx=${s.x} cy=${s.y} r="6"></circle>`;
```

In `frontend/src/canvas/zfp-canvas.ts`:

Line 37, replace `import { snapPoint, type SnapResult } from "./snapping";` with:

```ts
import { snapContextFor, snapPoint, type SnapOptions, type SnapResult } from "./snapping";
```

Line 104, replace `const SNAP_PX = 10;` with:

```ts
/** screen pixels within which vertex / wall / axis snaps engage */
const SNAP_PX = 8;
```

In `static properties`, after `gridSize: { attribute: false },` add:

```ts
    snapGrid: { attribute: false },
    snapObjects: { attribute: false },
```

After `declare gridSize: number;` add:

```ts
  /** "Grilla" toggle: grid points, grid-line crossings and the axis lock */
  declare snapGrid: boolean;
  /** "Objetos" toggle: wall ends, room corners and wall bodies */
  declare snapObjects: boolean;
```

In the constructor, after `this.gridSize = 0.25;` add:

```ts
    this.snapGrid = true;
    this.snapObjects = true;
```

Replace the `snap()` method (lines 595-608) with:

```ts
  private snap(raw: Pt, opts: SnapOptions = {}): SnapResult {
    // snap against the committed floor: a preview would offer a dragged vertex's own last position
    const floor = this.project?.floors.find((f) => f.id === this.floorId);
    return snapPoint(
      raw,
      snapContextFor(
        floor,
        { grid: this.gridSize, tolerance: SNAP_PX / this._vp.scale, gridOn: this.snapGrid, objectsOn: this.snapObjects },
        opts,
      ),
    );
  }
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx vitest run test/canvas-math.test.ts`
Expected: PASS.
Then: `npm run typecheck && npm test`. Expected: no type errors, all tests green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/snapping.ts frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/test/canvas-math.test.ts
git commit -m "feat(snap): precise snap rules on grid lines, axis lock, no angle snap

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Devices and furniture snap their center to the grid

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`ToolHost` lines 77-96; `SelectTool.down` 323-337, `move` 356-366, `up` 433-444; `ItemTool.down`/`move` 861-877; `placeAt` 1268-1278)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (line 37 import, `host()` 534-580, `placeAtView` 732-738 and its callers at 757 and 970)
- Modify test fakes: `frontend/test/curve-tool.test.ts`, `frontend/test/door-tool.test.ts`, `frontend/test/roof-tool.test.ts`, `frontend/test/select-tool.test.ts`
- Test: `frontend/test/select-tool.test.ts`

**Interfaces:**
- Consumes: `gridPoint` (Task 1), `ZfpCanvas.snapGrid` (Task 1).
- Produces: `ToolHost.snapGrid(pt: Pt, free: boolean): Pt`. `placeAt(p, ieee, floorId, pt)` stores `pt` exactly; callers snap first.

- [ ] **Step 1: Update the fake hosts and write the failing tests**

In `frontend/test/curve-tool.test.ts`, `frontend/test/door-tool.test.ts` and `frontend/test/roof-tool.test.ts`, directly after the line `snap: (raw) => ({ pt: raw, kind: "grid" }),` in each fake host, add:

```ts
    snapGrid: (pt) => pt,
```

In `frontend/test/select-tool.test.ts`, directly after `snap: (raw) => ({ pt: raw, kind: "grid" }),` add a fake that rounds to the host's 0.1 m grid:

```ts
    snapGrid: (pt, free) => (free ? pt : { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 }),
```

Change its imports (lines 2-3) to:

```ts
import { ItemTool, placeAt, SelectTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addRoom, addWalls, createProject, placeDevice, setRoomEdgeCurve, setWallCurve } from "../src/project/ops";
```

Below the existing `const ev = ...` line add:

```ts
const evShift = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: true }) as PointerEvent;
```

Append at the end of the file:

```ts
describe("grid snapping of centers", () => {
  it("drags a device so its center lands on the grid", () => {
    const { project, floorId } = withFloor();
    const placed = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(placed, floorId, [], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(ev(p(2.04, 3.17)), host);
    expect(state.preview!.placements["0x1"]).toMatchObject({ x: 2, y: 3.2 });
    tool.up(ev(p(2.04, 3.17)), host);
    expect(state.project.placements["0x1"]).toMatchObject({ x: 2, y: 3.2, floorId });
  });

  it("Shift drags a device freely", () => {
    const { project, floorId } = withFloor();
    const placed = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(placed, floorId, [], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(evShift(p(2.04, 3.17)), host);
    tool.up(evShift(p(2.04, 3.17)), host);
    expect(state.project.placements["0x1"].x).toBeCloseTo(2.04, 9);
    expect(state.project.placements["0x1"].y).toBeCloseTo(3.17, 9);
  });

  it("drags a lone item by its center so an off-grid item lands on the grid", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2.03, 1.97), "Chair");
    const { host, state } = fakeHost(p1, floorId, [], { kind: "item", id });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 2)), host);
    tool.move(ev(p(3.5, 3)), host);
    tool.up(ev(p(3.5, 3)), host);
    const it = state.project.floors[0].items![0];
    expect(it.x).toBeCloseTo(3, 9);
    expect(it.y).toBeCloseTo(3, 9);
  });

  it("ItemTool places on the grid, or freely with Shift", () => {
    const { project, floorId } = withFloor();
    const { host, state } = fakeHost(project, floorId);
    new ItemTool().down(ev(p(2.04, 3.17)), host);
    new ItemTool().down(evShift(p(5.04, 1.17)), host);
    const [a, b] = state.project.floors[0].items!;
    expect(a).toMatchObject({ x: 2, y: 3.2 });
    expect(b.x).toBeCloseTo(5.04, 9);
    expect(b.y).toBeCloseTo(1.17, 9);
  });

  it("placeAt stores the given point exactly (callers snap)", () => {
    const { project, floorId } = withFloor();
    const placed = placeAt(project, "0x1", floorId, p(1.234, 5.678));
    expect(placed.placements["0x1"]).toEqual({ floorId, x: 1.234, y: 5.678, height: 1 });
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run test/select-tool.test.ts`
Expected: FAIL. The device drag gives `x: 2.05` (old 5 cm rounding) instead of `2`. The lone item lands at `x ≈ 3.03`. ItemTool's Shift placement is snapped. `placeAt` gives `x: 1.25`.

- [ ] **Step 3: Implement**

In `frontend/src/canvas/tools.ts`, add this to `ToolHost` right after the `snap(...)` member:

```ts
  /** `pt` rounded to the grid; unchanged when `free` (Shift) or the "Grilla" toggle is off */
  snapGrid(pt: Pt, free: boolean): Pt;
```

In `SelectTool.down`, replace:

```ts
      const geom = ids.filter((i) => !i.startsWith(DEVICE_PREFIX));
      if (geom.length) {
        this.drag = { kind: "move", ids: geom, start: world, startScreen: screen, moved: false, anchor: host.snap(world, { gridOnly: true }).pt };
      }
      return;
```

with:

```ts
      const geom = ids.filter((i) => !i.startsWith(DEVICE_PREFIX));
      if (geom.length) {
        // a lone item drags by its center so the center lands on the grid; anything else moves in grid steps
        const lone = geom.length === 1 ? host.floor.items?.find((it) => it.id === geom[0]) : undefined;
        const anchor = lone ? { x: lone.x, y: lone.y } : host.snapGrid(world, false);
        this.drag = { kind: "move", ids: geom, start: world, startScreen: screen, moved: false, anchor };
      }
      return;
```

In `SelectTool.move`, replace:

```ts
      const target = host.snap(sub(world, sub(d.start, d.anchor)), { free: ev.shiftKey, gridOnly: true }).pt;
```

with:

```ts
      const target = host.snapGrid(sub(world, sub(d.start, d.anchor)), ev.shiftKey);
```

and replace:

```ts
    } else if (d.kind === "device") {
      const raw = sub(world, d.offset);
      const pt = ev.shiftKey ? raw : { x: Math.round(raw.x * 20) / 20, y: Math.round(raw.y * 20) / 20 };
      host.setPreview(updatePlacement(host.project, d.ieee, pt));
```

with:

```ts
    } else if (d.kind === "device") {
      host.setPreview(updatePlacement(host.project, d.ieee, host.snapGrid(sub(world, d.offset), ev.shiftKey)));
```

In `SelectTool.up`, replace:

```ts
      const target = host.snap(sub(world, sub(d.start, d.anchor)), { free: ev.shiftKey, gridOnly: true }).pt;
```

with:

```ts
      const target = host.snapGrid(sub(world, sub(d.start, d.anchor)), ev.shiftKey);
```

and replace:

```ts
    } else if (d.kind === "device") {
      const raw = sub(world, d.offset);
      const pt = ev.shiftKey ? raw : { x: Math.round(raw.x * 20) / 20, y: Math.round(raw.y * 20) / 20 };
      host.commit((p) => updatePlacement(p, d.ieee, pt));
    }
```

with:

```ts
    } else if (d.kind === "device") {
      const pt = host.snapGrid(sub(world, d.offset), ev.shiftKey);
      host.commit((p) => updatePlacement(p, d.ieee, pt));
    }
```

In `ItemTool.down`, replace `const pt = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;` with:

```ts
    const pt = host.snapGrid(host.world(ev), ev.shiftKey);
```

In `ItemTool.move`, replace `this.hover = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;` with:

```ts
    this.hover = host.snapGrid(host.world(ev), ev.shiftKey);
```

Replace `placeAt` (lines 1268-1278) with:

```ts
/** Place a device at a world point (used by drag-and-drop and place mode). Callers snap `pt` first. */
export function placeAt(p: Project, ieee: string, floorId: string, pt: Pt): Project {
  const existing = p.placements[ieee];
  return placeDevice(p, ieee, {
    floorId,
    x: pt.x,
    y: pt.y,
    height: existing?.height ?? 1,
    ...(existing?.txPower !== undefined ? { txPower: existing.txPower } : {}),
  });
}
```

In `frontend/src/canvas/zfp-canvas.ts`:

Change the snapping import to:

```ts
import { gridPoint, snapContextFor, snapPoint, type SnapOptions, type SnapResult } from "./snapping";
```

In `host()`, after `snap: (raw, opts) => this.snap(raw, opts),` add:

```ts
      snapGrid: (pt, free) => this.gridSnap(pt, free),
```

Directly after the `snap()` method add:

```ts
  /** Grid point for a device / furniture center; free with Shift or when "Grilla" is off. */
  private gridSnap(pt: Pt, free: boolean): Pt {
    return free || !this.snapGrid ? pt : gridPoint(pt, this.gridSize);
  }
```

Replace `placeAtView`:

```ts
  private placeAtView(ieee: string, pt: Pt, free: boolean): boolean {
    const layer = this.layerAt(pt);
    if (!layer) return false;
    // snap in the floor's own coordinates so the center lands on that floor's grid
    const local = this.gridSnap({ x: pt.x - layer.dx, y: pt.y - layer.dy }, free);
    this.emit("zfp-commit", { fn: (p: Project) => placeAt(p, ieee, layer.floor.id, local) });
    return true;
  }
```

In `onPointerDown`, replace `if (this.placeAtView(ieee, this.eventWorld(ev))) {` with:

```ts
      if (this.placeAtView(ieee, this.eventWorld(ev), ev.shiftKey)) {
```

In `onDrop`, replace `if (!this.placeAtView(ieee, this.eventWorld(ev))) return;` with:

```ts
    if (!this.placeAtView(ieee, this.eventWorld(ev), ev.shiftKey)) return;
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx vitest run test/select-tool.test.ts test/door-tool.test.ts`
Expected: PASS. The existing "SelectTool drags an item to move it" test still lands at (3, 3).
Then: `npm run typecheck && npm test`. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/test/select-tool.test.ts frontend/test/curve-tool.test.ts frontend/test/door-tool.test.ts frontend/test/roof-tool.test.ts
git commit -m "feat(snap): devices and furniture snap their center to the grid

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: "Grilla" / "Objetos" toggles in tool options

**Files:**
- Modify: `frontend/src/canvas/snapping.ts` (add `readSnapPrefs`)
- Modify: `frontend/src/panel/zfp-panel.ts` (imports; `Prefs` 102-110; properties 129-156; declarations 158-184; constructor 193-221; `persistPrefs` 393-403; `renderCanvas` 928-960; tool-options condition 997; `renderToolOptions` 1044-1077; styles after `.tool-options select` around 1633-1641)
- Modify: `frontend/src/i18n.ts` (en block after `"layers.roof"` line 74; es block after `"layers.roof"` line 348)
- Test: `frontend/test/canvas-math.test.ts`

**Interfaces:**
- Consumes: `ZfpCanvas.snapGrid` / `snapObjects` (Task 1).
- Produces: `readSnapPrefs(raw: unknown): { snapGrid: boolean; snapObjects: boolean }`. Panel prefs keys `snapGrid` and `snapObjects` (default `true`), passed to the canvas as `.snapGrid` / `.snapObjects`.

- [ ] **Step 1: Write the failing tests**

In `frontend/test/canvas-math.test.ts`, extend the snapping import to `import { gridPoint, readSnapPrefs, snapContextFor, snapPoint, type SnapContext } from "../src/canvas/snapping";` and append:

```ts
describe("readSnapPrefs", () => {
  it("defaults both toggles on for old prefs", () => {
    expect(readSnapPrefs({})).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs({ gridSize: 0.25, layers: {} })).toEqual({ snapGrid: true, snapObjects: true });
  });

  it("keeps explicit booleans", () => {
    expect(readSnapPrefs({ snapGrid: false, snapObjects: true })).toEqual({ snapGrid: false, snapObjects: true });
    expect(readSnapPrefs({ snapGrid: true, snapObjects: false })).toEqual({ snapGrid: true, snapObjects: false });
  });

  it("treats hostile values as on", () => {
    expect(readSnapPrefs({ snapGrid: "no", snapObjects: 0 })).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs(null)).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs("x")).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs([false, false])).toEqual({ snapGrid: true, snapObjects: true });
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run test/canvas-math.test.ts -t readSnapPrefs`
Expected: FAIL with `readSnapPrefs is not a function`.

- [ ] **Step 3: Implement**

Append to `frontend/src/canvas/snapping.ts`:

```ts
/** Snap toggles from stored panel prefs; anything but an explicit boolean means on. */
export function readSnapPrefs(raw: unknown): { snapGrid: boolean; snapObjects: boolean } {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    snapGrid: typeof o.snapGrid === "boolean" ? o.snapGrid : true,
    snapObjects: typeof o.snapObjects === "boolean" ? o.snapObjects : true,
  };
}
```

In `frontend/src/i18n.ts`, add after `"layers.roof": "Roofs",` in the `en` block:

```ts
  "snap.grid": "Grid",
  "snap.objects": "Objects",
  "snap.grid_title": "Snap to the grid · hold Shift to ignore all snapping",
  "snap.objects_title": "Snap to wall ends, room corners and walls",
  "snap.grid_size": "Grid size",
```

and after `"layers.roof": "Techos",` in the `es` block:

```ts
  "snap.grid": "Grilla",
  "snap.objects": "Objetos",
  "snap.grid_title": "Ajustar a la grilla · Shift ignora todos los ajustes",
  "snap.objects_title": "Ajustar a extremos de paredes, esquinas de habitaciones y paredes",
  "snap.grid_size": "Tamaño de la grilla",
```

In `frontend/src/panel/zfp-panel.ts`:

Add an import next to the canvas imports (after line 3):

```ts
import { readSnapPrefs } from "../canvas/snapping";
```

Extend `interface Prefs` with:

```ts
  snapGrid?: boolean;
  snapObjects?: boolean;
```

In `static properties`, after `_gridSize: { state: true },` add:

```ts
    _snapGrid: { state: true },
    _snapObjects: { state: true },
```

After `declare _gridSize: number;` add:

```ts
  declare _snapGrid: boolean;
  declare _snapObjects: boolean;
```

In the constructor, after `this._gridSize = prefs.gridSize ?? 0.25;` add:

```ts
    const snap = readSnapPrefs(prefs);
    this._snapGrid = snap.snapGrid;
    this._snapObjects = snap.snapObjects;
```

In `persistPrefs`, after `gridSize: this._gridSize,` add:

```ts
      snapGrid: this._snapGrid,
      snapObjects: this._snapObjects,
```

In `renderCanvas`, after `.gridSize=${this._gridSize}` add:

```ts
      .snapGrid=${this._snapGrid}
      .snapObjects=${this._snapObjects}
```

In `renderOverlays`, change the tool-options condition to include the measure tool:

```ts
        ${this.canEdit && !this._site && (this._tool === "wall" || this._tool === "room" || this._tool === "select" || this._tool === "item" || this._tool === "measure")
```

In `renderToolOptions`, replace the trailing grid `<select title="Grid" ...>...</select>` (lines 1070-1075) with:

```ts
      <button class="snap-toggle ${this._snapGrid ? "active" : ""}" aria-pressed=${this._snapGrid ? "true" : "false"}
        title=${t("snap.grid_title")} @click=${() => {
          this._snapGrid = !this._snapGrid;
          this.persistPrefs();
        }}>${t("snap.grid")}</button>
      <button class="snap-toggle ${this._snapObjects ? "active" : ""}" aria-pressed=${this._snapObjects ? "true" : "false"}
        title=${t("snap.objects_title")} @click=${() => {
          this._snapObjects = !this._snapObjects;
          this.persistPrefs();
        }}>${t("snap.objects")}</button>
      <select title=${t("snap.grid_size")} @change=${(e: Event) => {
        this._gridSize = parseFloat((e.target as HTMLSelectElement).value);
        this.persistPrefs();
      }}>
        ${GRID_SIZES.map((g) => html`<option value=${g} ?selected=${g === this._gridSize}># ${g * 100} cm</option>`)}
      </select>
```

In the styles, after the `.tool-options select { ... }` rule add:

```css
      .snap-toggle {
        height: 28px;
        border-radius: 14px;
        border: none;
        padding: 0 10px;
        font: inherit;
        font-size: 13px;
        white-space: nowrap;
        cursor: pointer;
        background: var(--zfp-surface-2);
        color: var(--zfp-text-2);
      }
      .snap-toggle.active {
        background: var(--zfp-accent-soft);
        color: var(--zfp-accent);
        font-weight: 600;
      }
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx vitest run test/canvas-math.test.ts`
Expected: PASS.
Then: `npm run typecheck && npm test`. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/snapping.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts frontend/test/canvas-math.test.ts
git commit -m "feat(snap): Grid and Objects snapping toggles kept in prefs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Grid drawn at the snap step, plus an "x, y" readout

**Files:**
- Modify: `frontend/src/canvas/snapping.ts` (add `gridSteps`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (import; grid block in `drawBase`, lines 492-514; styles after `.snap.grid`, around line 1897)
- Modify: `frontend/src/canvas/tools.ts` (add `fmtCoord` and `coordTag`; `snapMarker` gains `readout`; call sites in `SelectTool.overlay`, `WallTool.overlay`, `RoomTool.overlay`, `TwoPointTool.overlay`)
- Test: `frontend/test/canvas-math.test.ts`, `frontend/test/select-tool.test.ts`

**Interfaces:**
- Produces:
  - `gridSteps(snap: number, scale: number, minPx?: number): { minor: number; major: number }`
  - `fmtCoord(pt: Pt): string`
  - `snapMarker(host: ToolHost, snap: SnapResult | null, readout?: boolean)`

- [ ] **Step 1: Write the failing tests**

In `frontend/test/canvas-math.test.ts`, add `gridSteps` to the snapping import and append:

```ts
describe("gridSteps", () => {
  it("draws minor lines at the snap step when it is at least 6 px", () => {
    expect(gridSteps(0.25, 40)).toEqual({ minor: 0.25, major: 1 });
    expect(gridSteps(0.05, 120)).toEqual({ minor: 0.05, major: 1 });
  });

  it("falls back to the next legible multiple of the snap step", () => {
    expect(gridSteps(0.25, 20)).toEqual({ minor: 0.5, major: 1 });
    expect(gridSteps(0.1, 40)).toEqual({ minor: 0.2, major: 1 });
    expect(gridSteps(0.1, 25)).toEqual({ minor: 0.5, major: 1 });
    expect(gridSteps(0.05, 100)).toEqual({ minor: 0.1, major: 1 });
    expect(gridSteps(0.25, 4)).toEqual({ minor: 2, major: 10 });
  });

  it("always uses whole multiples of the snap step", () => {
    for (const snap of [0.05, 0.1, 0.25, 0.5]) {
      for (const scale of [4, 6, 9, 13, 20, 33, 50, 80, 150, 400, 800]) {
        const { minor, major } = gridSteps(snap, scale);
        expect(Math.abs(minor / snap - Math.round(minor / snap))).toBeLessThan(1e-6);
        expect(Math.abs(major / minor - Math.round(major / minor))).toBeLessThan(1e-6);
        expect(minor >= snap).toBe(true);
      }
    }
  });

  it("survives an invalid snap step", () => {
    expect(gridSteps(0, 40).minor).toBeGreaterThan(0);
    expect(gridSteps(Number.NaN, 40).minor).toBeGreaterThan(0);
  });
});
```

In `frontend/test/select-tool.test.ts`, change the tools import to:

```ts
import { fmtCoord, ItemTool, MeasureTool, placeAt, SelectTool, snapMarker, WallTool, type Hit, type ToolHost } from "../src/canvas/tools";
```

and append:

```ts
/** Text of a Lit template tree (static strings + interpolated strings/numbers). */
function flat(t: unknown): string {
  if (Array.isArray(t)) return t.map(flat).join("");
  if (t && typeof t === "object" && "strings" in t && "values" in t) {
    const r = t as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof t === "string" || typeof t === "number" ? String(t) : "";
}

describe("coordinate readout", () => {
  it("formats meters with at most two decimals", () => {
    expect(fmtCoord(p(3.25, 1.5))).toBe("3.25, 1.5");
    expect(fmtCoord(p(2.0000001, -0.004))).toBe("2, 0");
    expect(fmtCoord(p(-1.237, 10))).toBe("-1.24, 10");
  });

  it("shows x, y next to the cursor while drawing walls and measuring", () => {
    const { project, floorId } = withFloor();
    const { host } = fakeHost(project, floorId);
    const wall = new WallTool();
    wall.move(ev(p(3.25, 1.5)), host);
    expect(flat(wall.overlay(host))).toContain("3.25, 1.5");
    wall.down(ev(p(3.25, 1.5)), host);
    wall.move(ev(p(6, 1.5)), host);
    expect(flat(wall.overlay(host))).toContain("6, 1.5");
    const measure = new MeasureTool();
    measure.move(ev(p(0.5, 2)), host);
    expect(flat(measure.overlay(host))).toContain("0.5, 2");
  });

  it("marks axis-locked points and leaves the readout off unless asked", () => {
    const { project, floorId } = withFloor();
    const { host } = fakeHost(project, floorId);
    const axis = flat(snapMarker(host, { pt: p(1, 2), kind: "axis" }));
    expect(axis).toContain("snap axis");
    expect(axis).not.toContain("1, 2");
    expect(flat(snapMarker(host, { pt: p(1, 2), kind: "grid" }, true))).toContain("1, 2");
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run test/canvas-math.test.ts test/select-tool.test.ts`
Expected: FAIL with `gridSteps is not a function` and `fmtCoord is not a function`.

- [ ] **Step 3: Implement**

Append to `frontend/src/canvas/snapping.ts`:

```ts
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
```

In `frontend/src/canvas/zfp-canvas.ts`, add `gridSteps` to the snapping import:

```ts
import { gridPoint, gridSteps, snapContextFor, snapPoint, type SnapOptions, type SnapResult } from "./snapping";
```

In `drawBase`, replace lines 492-514 (from the `// grid:` comment through `lines(majorStep, 0.1);`) with:

```ts
    // grid: minor lines at the snap step (or the next legible multiple of it), majors every meter / 5× minor
    const { minor: minorStep, major: majorStep } = gridSteps(this.gridSize, vp.scale);
    const tl = toWorld(vp, { x: 0, y: 0 });
    const br = toWorld(vp, { x: this.size.w, y: this.size.h });
    const lines = (step: number, alpha: number) => {
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // index-based so long runs don't accumulate float error and drift off the snap points
      for (let i = Math.floor(tl.x / step); i * step <= br.x; i++) {
        const sx = Math.round(i * step * vp.scale + vp.tx) + 0.5;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this.size.h);
      }
      for (let i = Math.floor(tl.y / step); i * step <= br.y; i++) {
        const sy = Math.round(i * step * vp.scale + vp.ty) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(this.size.w, sy);
      }
      ctx.stroke();
    };
    lines(minorStep, 0.05);
    lines(majorStep, 0.1);
```

Also add `changed.has("snapGrid") ||` to the `updated()` redraw condition, next to `changed.has("gridSize")`. This keeps the base canvas in sync if a later plan ties grid visibility to the toggle; today it only costs a redraw.

In the styles, after the `.snap.grid { ... }` rule add:

```css
      .coord rect {
        fill: var(--zfp-surface);
        stroke: var(--zfp-divider);
        stroke-width: 1px;
        opacity: 0.92;
      }
      .coord text {
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text);
      }
```

In `frontend/src/canvas/tools.ts`, replace the whole `snapMarker` function (lines 115-128) with:

```ts
const trimCoord = (v: number) => String(Math.round(v * 100) / 100 + 0);

/** "x, y" in meters, two decimals at most (trailing zeros trimmed). */
export const fmtCoord = (pt: Pt): string => `${trimCoord(pt.x)}, ${trimCoord(pt.y)}`;

function coordTag(host: ToolHost, pt: Pt): SVGTemplateResult {
  const s = host.toScreen(pt);
  const text = fmtCoord(pt);
  const w = text.length * 6.5 + 10;
  return svg`<g class="coord" transform="translate(${s.x + 12} ${s.y + 14})">
    <rect width=${w} height="18" rx="4"></rect>
    <text x="5" y="13">${text}</text>
  </g>`;
}

/** Snap indicator at the snapped point; `readout` adds the "x, y" tag used while drawing. */
export function snapMarker(host: ToolHost, snap: SnapResult | null, readout = false): SVGTemplateResult | typeof nothing {
  if (!snap) return nothing;
  const s = host.toScreen(snap.pt);
  const tag = readout ? coordTag(host, snap.pt) : nothing;
  switch (snap.kind) {
    case "vertex":
      return svg`<rect class="snap vertex" x=${s.x - 6} y=${s.y - 6} width="12" height="12" rx="2"></rect>${tag}`;
    case "wall":
      return svg`<path class="snap wall" d="M${s.x} ${s.y - 7}L${s.x + 7} ${s.y}L${s.x} ${s.y + 7}L${s.x - 7} ${s.y}Z"></path>${tag}`;
    case "axis":
      return svg`<circle class="snap axis" cx=${s.x} cy=${s.y} r="6"></circle>${tag}`;
    default:
      return svg`<circle class="snap grid" cx=${s.x} cy=${s.y} r="3.5"></circle>${tag}`;
  }
}
```

Turn the readout on at the drawing call sites:
- `SelectTool.overlay`: `if (d?.kind === "vertex") return snapMarker(host, this.snap, true);`
- `WallTool.overlay`: `parts.push(snapMarker(host, this.hover, true));`
- `RoomTool.overlay`: both calls become `snapMarker(host, this.hover, true)`. One is `if (!this.pts.length) return ...`, the other is the last line of the template.
- `TwoPointTool.overlay`: both calls become `snapMarker(host, this.hover, true)`. One is `if (!this.a) return ...`, the other is `${this.done ? nothing : snapMarker(host, this.hover, true)}`.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx vitest run test/canvas-math.test.ts test/select-tool.test.ts`
Expected: PASS.
Then: `npm run typecheck && npm test`. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/snapping.ts frontend/src/canvas/zfp-canvas.ts frontend/src/canvas/tools.ts frontend/test/canvas-math.test.ts frontend/test/select-tool.test.ts
git commit -m "feat(snap): draw the grid at the snap step and show an x, y readout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Exact wall lengths (editable length, butt caps)

**Files:**
- Modify: `frontend/src/project/ops.ts` (add `MIN_WALL_LENGTH` near line 29; add `setWallLength` right after `moveVertex`, around line 675)
- Modify: `frontend/src/panel/panes.ts` (imports lines 4 and 10; `PaneContext` lines 43-87; walls section lines 154-178)
- Modify: `frontend/src/panel/zfp-panel.ts` (ops import lines 18-39; pane context around line 1117)
- Modify: `frontend/src/i18n.ts` (en after `"inspector.length"` line 120; es after `"inspector.length"` line 391)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`renderWalls` straight-wall body, lines 1175-1193; `.wall` style, lines 1655-1657)
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Consumes: `moveVertex`, `getFloor`, `dist` (existing).
- Produces: `setWallLength(p: Project, floorId: string, wallId: string, length: number): Project`, `MIN_WALL_LENGTH = 0.01`, `PaneContext.setWallLength(id: string, length: number): void`.

- [ ] **Step 1: Write the failing tests**

In `frontend/test/ops.test.ts`, add `setWallLength` to the ops import list and append:

```ts
describe("setWallLength", () => {
  function withWalls(walls: { a: { x: number; y: number }; b: { x: number; y: number } }[]) {
    const { project, floorId } = withFloor();
    const res = addWalls(project, floorId, walls.map((w) => ({ ...w, thickness: 0.15, material: "brick" as const })));
    return { project: res.project, floorId, ids: res.ids };
  }

  it("moves end b along the wall to the exact length", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(2.98, 0) }]);
    const next = setWallLength(project, floorId, ids[0], 3);
    expect(next.floors[0].walls[0].a).toEqual(p(0, 0));
    expect(next.floors[0].walls[0].b).toEqual(p(3, 0));
  });

  it("keeps the direction of a diagonal wall", () => {
    const { project, floorId, ids } = withWalls([{ a: p(1, 1), b: p(4, 5) }]);
    expect(setWallLength(project, floorId, ids[0], 10).floors[0].walls[0].b).toEqual(p(7, 9));
  });

  it("walls attached at b follow; walls at a stay", () => {
    const { project, floorId, ids } = withWalls([
      { a: p(0, 0), b: p(2.98, 0) },
      { a: p(2.98, 0), b: p(2.98, 2) },
      { a: p(0, 2), b: p(0, 0) },
    ]);
    const walls = setWallLength(project, floorId, ids[0], 3).floors[0].walls;
    expect(walls[1].a).toEqual(p(3, 0));
    expect(walls[1].b).toEqual(p(2.98, 2));
    expect(walls[2]).toEqual(project.floors[0].walls[2]);
  });

  it("refits doors, keeping their distance from a", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(5, 0) }]);
    const { project: p1 } = addOpening(project, floorId, ids[0], 0.2);
    const o = setWallLength(p1, floorId, ids[0], 4).floors[0].walls[0].openings!;
    expect(o[0].offset).toBeCloseTo(0.25);
  });

  it("returns the same project for curved walls, unknown ids, unchanged or hostile lengths", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(4, 0) }]);
    const curved = setWallCurve(project, floorId, ids[0], p(2, 2));
    expect(setWallLength(curved, floorId, ids[0], 6)).toBe(curved);
    expect(setWallLength(project, floorId, "nope", 6)).toBe(project);
    expect(setWallLength(project, "nofloor", ids[0], 6)).toBe(project);
    expect(setWallLength(project, floorId, ids[0], 4)).toBe(project);
    for (const bad of [Number.NaN, Infinity, -Infinity, 0, -2, 0.001]) {
      expect(setWallLength(project, floorId, ids[0], bad)).toBe(project);
    }
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run test/ops.test.ts -t setWallLength`
Expected: FAIL with `setWallLength is not a function`.

- [ ] **Step 3: Implement**

In `frontend/src/project/ops.ts`, after `export const MIN_OPENING_WIDTH = 0.2;` add:

```ts
/** meters; shorter lengths typed into the inspector are ignored */
export const MIN_WALL_LENGTH = 0.01;
```

Directly after `moveVertex` add:

```ts
/**
 * Give a straight wall an exact length by moving end `b` along the wall's direction. Walls attached
 * at `b` follow (same rule as dragging that vertex) and doors are refitted. Curved walls, unknown
 * ids, an unchanged length and non-finite or too-short lengths return `p` unchanged.
 */
export function setWallLength(p: Project, floorId: string, wallId: string, length: number): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  if (!wall || wall.curve || !Number.isFinite(length) || length < MIN_WALL_LENGTH) return p;
  const current = dist(wall.a, wall.b);
  if (current <= SAME_POINT || Math.abs(current - length) < SAME_POINT) return p;
  const k = length / current;
  // strip float noise so 2.98 → 3 m lands on exactly 3
  const r = (v: number) => Math.round(v * 1e9) / 1e9 + 0;
  const to = { x: r(wall.a.x + (wall.b.x - wall.a.x) * k), y: r(wall.a.y + (wall.b.y - wall.a.y) * k) };
  return moveVertex(p, floorId, { kind: "wall", id: wallId, end: "b" }, to);
}
```

In `frontend/src/i18n.ts`, add after `"inspector.length": "Length",`:

```ts
  "inspector.length_m": "Length (m)",
```

and after `"inspector.length": "Longitud",` in `es`:

```ts
  "inspector.length_m": "Largo (m)",
```

In `frontend/src/panel/panes.ts`:
- Line 4: `import { dist, polygonArea, polylineLength, roomPolyline, wallPolyline } from "../geometry";`
- Line 10: `import { BUILDING_COLORS, floorsOf, MIN_OPENING_WIDTH, MIN_WALL_LENGTH } from "../project/ops";`
- In `PaneContext`, after `editWalls(...)` add:

```ts
  /** exact length for one straight wall (moves end b; attached walls follow) */
  setWallLength(id: string, length: number): void;
```

- In the walls section, after `const total = ...;` add:

```ts
    const straight = walls.length === 1 && !walls[0].curve ? walls[0] : null;
```

and replace line 175 (the read-only length `<label>`) with:

```ts
        ${straight
          ? numberField(
              t("inspector.length_m"),
              Math.round(dist(straight.a, straight.b) * 1000) / 1000,
              (v) => ctx.setWallLength(straight.id, v),
              { min: MIN_WALL_LENGTH, step: 0.01, disabled: !ctx.canEdit },
            )
          : html`<label class="field"><span>${t("inspector.length")}</span><input type="text" readonly .value=${`${fmt(total)} m`} /></label>`}
```

In `frontend/src/panel/zfp-panel.ts`, add `setWallLength,` to the `../project/ops` import list. In the pane context, after the `editWalls:` line add:

```ts
      setWallLength: (id, length) => this.edit((p) => setWallLength(p, fid, id, length)),
```

In `frontend/src/canvas/zfp-canvas.ts`, `renderWalls`: replace the straight-wall `body` computation (lines 1176-1193, from `const body = wallSegmentsExcludingOpenings(w).map((seg) => {` through its closing `});`) with:

```ts
        // butt caps: each piece ends exactly at its wall end / door jamb, so drawn length = measured length
        const body = wallSegmentsExcludingOpenings(w).map((seg) => svg`<line class="wall" x1=${seg.a.x} y1=${seg.a.y}
            x2=${seg.b.x} y2=${seg.b.y} stroke=${m.color} stroke-width=${width}></line>
          ${glass
            ? svg`<line class="wall-glass" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                stroke-width=${Math.max(w.thickness * 0.3, px)}></line>`
            : m.pattern === "dense"
              ? svg`<line class="wall-core" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                  stroke-width=${Math.max(w.thickness * 0.25, px)} stroke-dasharray=${`${4 * px} ${3 * px}`}></line>`
              : nothing}`);
```

Then change the `.wall` style:

```css
      .wall {
        stroke-linecap: butt;
      }
```

Corners get proper joins in plan 02 (`wall-joins.ts`). Until then an L-corner shows a small notch; that is expected.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx vitest run test/ops.test.ts -t setWallLength`
Expected: PASS.
Then: `npm run typecheck && npm test`. Expected: green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/project/ops.ts frontend/src/panel/panes.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts frontend/src/canvas/zfp-canvas.ts frontend/test/ops.test.ts
git commit -m "feat(walls): editable exact wall length; butt caps so drawn length matches

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Manual verification

No code. Run `npm run dev` from `frontend/` (dev harness with mock hass), switch to Edit mode and check each item:

- [ ] Wall tool, grid 25 cm, zoom so cells are clearly visible. Every clicked point sits exactly on a grid intersection. A wall drawn over 12 cells reports "3.00 m" in the rubber-band label.
- [ ] Move the cursor near the horizontal or vertical through the last point. The point locks to that line (circle marker), and the free coordinate still steps by the grid. There is no diagonal 15° snapping anymore.
- [ ] Start a wall at an off-grid vertex (e.g. one made with Shift). The axis lock keeps that vertex's x or y exactly.
- [ ] Hover close to an existing wall. The diamond marker sits where the wall crosses a grid line, not under the cursor. Hover near the end of a wall: the square vertex marker wins.
- [ ] A small "x, y" readout follows the snapped point while drawing walls, rooms, measuring and dragging a vertex.
- [ ] Hold Shift: no snapping at all, and the readout shows free values.
- [ ] Toggle "Grilla" off: points are free except near wall ends and walls (projection onto the wall). Toggle "Objetos" off: vertices and walls are ignored, and grid snap still works. Reload the panel: both toggles keep their state. Old prefs without the keys open with both on.
- [ ] Zoom far out with grid 5 cm. Minor lines switch to a coarser multiple and points still land on drawn lines. Zoom in: lines return to the snap step once it is ≥ 6 px.
- [ ] Drag a device and a piece of furniture. Their centers land on grid points, and Shift drags freely. Drop a device from the list and use click-to-place: it lands on the grid.
- [ ] Select one straight wall. "Largo (m)" is editable. Typing 3 makes it exactly 3 m, an attached wall at end b follows, and Ctrl+Z undoes it in one step. Curved walls and multi-selections still show the read-only "Longitud".
- [ ] Wall ends render flush with the endpoints (no square overhang). Door gaps match the door width. Corner notches remain until plan 02.
- [ ] Spanish UI (`es`): "Grilla", "Objetos", "Tamaño de la grilla", "Largo (m)" read correctly. Old saved projects open and look the same apart from the wall caps.
