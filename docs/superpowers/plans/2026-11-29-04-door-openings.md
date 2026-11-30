# Door Openings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user add a door (a real opening, with its own material and swing direction) to a wall, move it along the wall, edit it, and have the RF engine treat the opening as a gap (no material attenuation) rather than solid wall.

**Architecture:** `Wall` gains `openings: Opening[]`, each positioned by a `0..1` fraction along the wall. A new pure geometry helper `wallSegmentsExcludingOpenings(wall)` turns a wall-with-openings into the straight sub-segments that actually have material — reused by both rendering (draw the gap + door symbol) and the RF engine (feed sub-segments into `WallGrid` instead of the whole wall, so a ray through the opening sees no attenuation). A new `DoorTool` places openings by clicking a wall; dragging one along its wall happens in the Select tool; editing material/width/swing happens in the wall's inspector section.

**Tech Stack:** TypeScript, Lit (`svg`), Vitest.

## Global Constraints

- New fields optional; absent = no openings, current behavior.
- `normalizeProject` must validate every `Opening` field, including rejecting openings that would overlap each other on the same wall.
- Reuses the existing `MaterialId`/`MATERIALS` catalog for door material — no new material type.
- `v1` scope: doors are only placeable on straight walls (`wall.curve` undefined). This is a deliberate simplification (see `2026-11-29-06-curved-wall-edges.md`, which adds `Wall.curve` *after* this plan and explicitly excludes curved walls from `DoorTool`'s candidates) — do not attempt to support openings on curved walls here.

---

### Task 1: `Opening` type, `Wall.openings`, normalization, and ops

**Files:**
- Modify: `frontend/src/types.ts` (new `Opening`, `Wall.openings`)
- Modify: `frontend/src/project/ops.ts` (`normWall`, new `addOpening`/`updateOpening`/`removeOpening`)
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Produces:
  - `addOpening(p: Project, floorId: string, wallId: string, offset: number, patch?: Partial<Omit<Opening, "id" | "offset">>): { project: Project; id: string | null }` (returns `id: null`, project unchanged, when the wall is too short or the new opening would overlap an existing one)
  - `updateOpening(p: Project, floorId: string, wallId: string, openingId: string, patch: Partial<Omit<Opening, "id">>): Project`
  - `removeOpening(p: Project, floorId: string, wallId: string, openingId: string): Project`

- [ ] **Step 1: Write the failing tests**

Add to `frontend/test/ops.test.ts` (add `addOpening`, `updateOpening`, `removeOpening`, `addWalls` to the existing import — `addWalls` is already imported):

```ts
describe("door openings", () => {
  function withWall() {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(5, 0), thickness: 0.15, material: "drywall" },
    ]);
    return { project: p1, floorId, wallId: ids[0] };
  }

  it("adds an opening at the given offset with sane defaults", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    expect(id).not.toBeNull();
    const wall = p1.floors[0].walls[0];
    expect(wall.openings).toHaveLength(1);
    expect(wall.openings![0]).toEqual({ id, offset: 0.5, width: 0.9, material: "wood", swing: "right" });
  });

  it("rejects an opening that would overlap an existing one", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1 } = addOpening(project, floorId, wallId, 0.5, { width: 1 });
    const { project: p2, id } = addOpening(p1, floorId, wallId, 0.55, { width: 1 });
    expect(id).toBeNull();
    expect(p2).toBe(p1);
  });

  it("rejects an opening on a wall shorter than the opening width", () => {
    const { project, floorId } = withFloor();
    const { project: withShort, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(0.5, 0), thickness: 0.1, material: "drywall" },
    ]);
    const { project: p1, id } = addOpening(withShort, floorId, ids[0], 0.5);
    expect(id).toBeNull();
    expect(p1).toBe(withShort);
  });

  it("updates an opening's material/width/swing", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const p2 = updateOpening(p1, floorId, wallId, id!, { material: "glass", swing: "left" });
    expect(p2.floors[0].walls[0].openings![0]).toMatchObject({ material: "glass", swing: "left" });
  });

  it("removes an opening", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const p2 = removeOpening(p1, floorId, wallId, id!);
    expect(p2.floors[0].walls[0].openings).toEqual([]);
  });

  it("round-trips openings through normalizeProject", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const normalized = normalizeProject(JSON.parse(JSON.stringify(p1)));
    expect(normalized.floors[0].walls[0].openings).toEqual([{ id, offset: 0.5, width: 0.9, material: "wood", swing: "right" }]);
  });

  it("normalizeProject drops overlapping openings, keeping the first", () => {
    const { project, floorId, wallId } = withWall();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].walls[0].openings = [
      { id: "a", offset: 0.5, width: 1, material: "wood", swing: "right" },
      { id: "b", offset: 0.55, width: 1, material: "wood", swing: "right" },
    ];
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].walls[0].openings?.map((o) => o.id)).toEqual(["a"]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "door openings"`
Expected: FAIL — `addOpening is not a function`

- [ ] **Step 3: Add the type**

In `frontend/src/types.ts`, add right after the `Wall` interface:

```ts
export interface Opening {
  id: string;
  /** 0..1 fraction of the wall's length, from a to b */
  offset: number;
  /** meters */
  width: number;
  material: MaterialId;
  swing: "left" | "right" | "none";
}

export interface Wall {
  id: string;
  a: Pt;
  b: Pt;
  thickness: number;
  material: MaterialId;
  openings?: Opening[];
}
```

- [ ] **Step 4: Add the overlap-check helper and the three ops**

In `frontend/src/project/ops.ts`, add near the top (after the `SAME_POINT` constant) a small pure helper used by both `addOpening` and normalization:

```ts
const DEFAULT_DOOR_WIDTH = 0.9;

/** True when an opening of `width` at `offset` (both in the wall's 0..1 parametrization,
 * `width` converted via `wallLength`) would overlap any opening already in `existing`. */
function overlapsOpening(offset: number, width: number, wallLength: number, existing: Opening[]): boolean {
  if (wallLength <= 0) return true;
  const halfT = width / 2 / wallLength;
  const lo = offset - halfT;
  const hi = offset + halfT;
  return existing.some((o) => {
    const oHalfT = o.width / 2 / wallLength;
    return lo < o.offset + oHalfT && hi > o.offset - oHalfT;
  });
}
```

Add the three ops, right after `updateWalls`:

```ts
export function addOpening(
  p: Project,
  floorId: string,
  wallId: string,
  offset: number,
  patch: Partial<Omit<Opening, "id" | "offset">> = {},
): { project: Project; id: string | null } {
  const floor = getFloor(p, floorId);
  const wall = floor?.walls.find((w) => w.id === wallId);
  if (!wall) return { project: p, id: null };
  const width = patch.width ?? DEFAULT_DOOR_WIDTH;
  const length = dist(wall.a, wall.b);
  if (width + 0.1 > length) return { project: p, id: null };
  const existing = wall.openings ?? [];
  if (overlapsOpening(offset, width, length, existing)) return { project: p, id: null };
  const opening: Opening = {
    id: newId(),
    offset,
    width,
    material: patch.material ?? "wood",
    swing: patch.swing ?? "right",
  };
  const project = mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => (w.id === wallId ? { ...w, openings: [...existing, opening] } : w)),
  }));
  return { project, id: opening.id };
}

export function updateOpening(
  p: Project,
  floorId: string,
  wallId: string,
  openingId: string,
  patch: Partial<Omit<Opening, "id">>,
): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) =>
      w.id === wallId
        ? { ...w, openings: (w.openings ?? []).map((o) => (o.id === openingId ? { ...o, ...patch } : o)) }
        : w,
    ),
  }));
}

export function removeOpening(p: Project, floorId: string, wallId: string, openingId: string): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => (w.id === wallId ? { ...w, openings: (w.openings ?? []).filter((o) => o.id !== openingId) } : w)),
  }));
}
```

`getFloor` and `dist` are already imported in `ops.ts`.

- [ ] **Step 5: Normalize `Wall.openings`**

In `frontend/src/project/ops.ts`, update `normWall`:

```ts
function normOpening(raw: unknown): Opening | null {
  const o = obj(raw);
  const offset = num(o.offset, NaN);
  const width = num(o.width, NaN);
  if (!Number.isFinite(offset) || offset < 0 || offset > 1) return null;
  if (!Number.isFinite(width) || width <= 0) return null;
  const swing = o.swing === "left" || o.swing === "right" || o.swing === "none" ? o.swing : "right";
  return { id: str(o.id, newId()), offset, width, material: isMaterialId(o.material) ? o.material : "wood", swing };
}

function normWall(raw: unknown): Wall | null {
  const w = obj(raw);
  if (!isPt(w.a) || !isPt(w.b) || dist(w.a, w.b) <= SAME_POINT) return null;
  const wall: Wall = {
    id: str(w.id, newId()),
    a: { x: w.a.x, y: w.a.y },
    b: { x: w.b.x, y: w.b.y },
    thickness: Math.max(0.02, num(w.thickness, DEFAULT_WALL_THICKNESS)),
    material: isMaterialId(w.material) ? w.material : "drywall",
  };
  const length = dist(wall.a, wall.b);
  const openings: Opening[] = [];
  if (Array.isArray(w.openings)) {
    for (const raw of w.openings) {
      const parsed = normOpening(raw);
      if (!parsed) continue;
      if (overlapsOpening(parsed.offset, parsed.width, length, openings)) continue;
      openings.push(parsed);
    }
  }
  if (openings.length) wall.openings = openings;
  return wall;
}
```

Add `Opening` to the existing `import type { ... } from "../types"` block in `ops.ts`.

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "door openings"`
Expected: PASS (7 tests)

- [ ] **Step 7: Run the full ops suite**

Run: `cd frontend && npx vitest run test/ops.test.ts`
Expected: all PASS (no regressions in existing wall tests).

- [ ] **Step 8: Commit**

```bash
git add frontend/src/types.ts frontend/src/project/ops.ts frontend/test/ops.test.ts
git commit -m "feat: add door Opening type and addOpening/updateOpening/removeOpening ops"
```

---

### Task 2: `wallSegmentsExcludingOpenings` geometry helper

**Files:**
- Modify: `frontend/src/geometry.ts`
- Test: `frontend/test/geometry.test.ts`

**Interfaces:**
- Consumes: `lerp`, `dist` (existing in `geometry.ts`)
- Produces: `wallSegmentsExcludingOpenings(wall: Wall): { a: Pt; b: Pt }[]`

- [ ] **Step 1: Write the failing test**

Add to `frontend/test/geometry.test.ts` (add `wallSegmentsExcludingOpenings` to the import; add a `Wall`-shaped literal inline, no new import needed since it's a plain object matching the `Wall` shape):

```ts
describe("wallSegmentsExcludingOpenings", () => {
  const wall = { id: "w1", a: p(0, 0), b: p(10, 0), thickness: 0.1, material: "drywall" as const };

  it("returns the whole wall when there are no openings", () => {
    expect(wallSegmentsExcludingOpenings(wall)).toEqual([{ a: p(0, 0), b: p(10, 0) }]);
  });

  it("splits the wall into two segments around a single opening", () => {
    const withOpening = { ...wall, openings: [{ id: "o1", offset: 0.5, width: 2, material: "wood" as const, swing: "right" as const }] };
    const segs = wallSegmentsExcludingOpenings(withOpening);
    expect(segs).toEqual([
      { a: p(0, 0), b: p(4, 0) },
      { a: p(6, 0), b: p(10, 0) },
    ]);
  });

  it("handles an opening flush against one end (no segment on that side)", () => {
    const withOpening = { ...wall, openings: [{ id: "o1", offset: 0.1, width: 2, material: "wood" as const, swing: "right" as const }] };
    const segs = wallSegmentsExcludingOpenings(withOpening);
    expect(segs).toEqual([{ a: p(2, 0), b: p(10, 0) }]);
  });

  it("handles multiple openings in any input order", () => {
    const withOpenings = {
      ...wall,
      openings: [
        { id: "o2", offset: 0.8, width: 1, material: "wood" as const, swing: "right" as const },
        { id: "o1", offset: 0.2, width: 1, material: "wood" as const, swing: "right" as const },
      ],
    };
    const segs = wallSegmentsExcludingOpenings(withOpenings);
    expect(segs).toEqual([
      { a: p(0, 0), b: p(1.5, 0) },
      { a: p(2.5, 0), b: p(7.5, 0) },
      { a: p(8.5, 0), b: p(10, 0) },
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run test/geometry.test.ts -t "wallSegmentsExcludingOpenings"`
Expected: FAIL — not a function

- [ ] **Step 3: Implement it**

In `frontend/src/geometry.ts`, add `Wall` to the `import type { Pt, Room } from "./types";` line (making it `import type { Pt, Room, Wall } from "./types";`), and add the function near `polygonCentroid`:

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd frontend && npx vitest run test/geometry.test.ts -t "wallSegmentsExcludingOpenings"`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/geometry.ts frontend/test/geometry.test.ts
git commit -m "feat: add wallSegmentsExcludingOpenings geometry helper"
```

---

### Task 3: Wire the RF engine to treat openings as transparent

**Files:**
- Modify: `frontend/src/rf/model.ts:94`
- Test: `frontend/test/rf.test.ts`

**Interfaces:**
- Consumes: `wallSegmentsExcludingOpenings` (Task 2)

- [ ] **Step 1: Write the failing test**

`frontend/test/rf.test.ts` already defines `wall(id, ax, ay, bx, by, material)`, `floor(id, level, walls)`, `project(floors, placements)`, `types(...)`, `at(floorId, x, y)` helpers and computes free-space loss as `5 - 40 - 10 * 2.2 * Math.log10(d)` (see its "each crossed wall adds its material loss" test). Add, inside the existing `describe("model", ...)` block:

```ts
  it("a ray through a door opening sees no wall attenuation", () => {
    const p = modelParams(DEFAULT_RF, null);
    const free = 5 - 40 - 10 * 2.2 * Math.log10(4);
    const doorWall: Wall = {
      ...wall("w", 2, -5, 2, 5),
      openings: [{ id: "d", offset: 0.5, width: 1, material: "wood", swing: "right" }],
    };
    const scene = new RfScene(project([floor("g", 0, [doorWall])], { c: at("g", 0, 0) }), types({ c: "Coordinator" }));
    // straight through the door (wall midpoint is y=0): no concrete loss
    expect(scene.rssi(scene.emitters[0], "g", { x: 4, y: 0 }, 1, p)).toBeCloseTo(free);
  });

  it("a ray beside a door opening still crosses the wall", () => {
    const p = modelParams(DEFAULT_RF, null);
    const doorWall: Wall = {
      ...wall("w", 2, -5, 2, 5),
      openings: [{ id: "d", offset: 0.5, width: 1, material: "wood", swing: "right" }],
    };
    const scene = new RfScene(project([floor("g", 0, [doorWall])], { c: at("g", 0, 3) }), types({ c: "Coordinator" }));
    const free = 5 - 40 - 10 * 2.2 * Math.log10(4);
    expect(scene.rssi(scene.emitters[0], "g", { x: 4, y: 3 }, 1, p)).toBeCloseTo(free - 15);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run test/rf.test.ts -t "door openings"`
Expected: FAIL (no attenuation difference yet — `WallGrid` is still built from whole walls)

- [ ] **Step 3: Wire the helper into `RfScene`**

In `frontend/src/rf/model.ts`, update the `WallGrid` construction inside the constructor (currently `new WallGrid(floor.walls, 1)` at line 94):

```ts
        this.floors.set(raw.id, {
          floor,
          order,
          grid: new WallGrid(floor.walls.flatMap((w) => wallSegmentsExcludingOpenings(w).map((seg) => ({ ...w, ...seg }))), 1),
          buildingId,
          offset,
        });
```

Add `wallSegmentsExcludingOpenings` to the import from `"../geometry"` at the top of `rf/model.ts` (check what's already imported there — if `rf/model.ts` doesn't currently import from `../geometry` at all, add a new line `import { wallSegmentsExcludingOpenings } from "../geometry";`).

(`{ ...w, ...seg }` keeps `material`/`thickness`/`id` from the parent wall — the only fields `WallGrid` and the downstream `materialDb(this.settings, w.material)` call actually read — while overriding `a`/`b` to the sub-segment's endpoints. A wall with no openings maps to exactly one segment equal to itself, so this is a no-op for every wall that doesn't have a door — confirm this with Step 4.)

- [ ] **Step 4: Run test to verify it passes, and confirm no RF regressions**

Run: `cd frontend && npx vitest run test/rf.test.ts`
Expected: all PASS, including the new test and every pre-existing one (solid-wall-only scenes are unaffected since `wallSegmentsExcludingOpenings` returns the wall unchanged when it has no `openings`).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/rf/model.ts frontend/test/rf.test.ts
git commit -m "feat: let the RF engine treat door openings as transparent"
```

---

### Task 4: `DoorTool` — place a door by clicking a wall

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`ToolId`, `Hit`, new `DoorTool`, `createTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest` reuse for wall-click, tool button wiring)
- Modify: `frontend/src/panel/zfp-panel.ts` (tool palette button)
- Modify: `frontend/src/i18n.ts`

**Interfaces:**
- Consumes: `addOpening` (Task 1), existing wall hit-test math (`distToSegment`/`projectOnSegment` from `../geometry`)
- Produces: `ToolId` gains `"door"`

- [ ] **Step 1: Add the `ToolId` and `DoorTool`**

In `frontend/src/canvas/tools.ts`, extend `ToolId`:

```ts
export type ToolId = "select" | "wall" | "room" | "calibrate" | "measure" | "pan" | "image" | "crop" | "door";
```

Add `DoorTool` after `RoomTool` (reuses `host.floor.walls`/`host.world`/`host.snap` the same way other tools do; finds the nearest wall under the pointer via `distToSegment`, same tolerance style as `hitTest`'s existing wall-hit logic, then projects onto it with `projectOnSegment` to get the `offset`):

```ts
export class DoorTool implements Tool {
  readonly id = "door" as const;
  private hoverWallId: string | null = null;
  private hoverOffset = 0.5;

  cursor(): string {
    return this.hoverWallId ? "copy" : "not-allowed";
  }

  private nearestWall(host: ToolHost, world: Pt): { wall: Wall; offset: number } | null {
    let best: { wall: Wall; offset: number; d: number } | null = null;
    for (const wall of host.floor.walls) {
      const proj = projectOnSegment(world, wall.a, wall.b);
      const d = dist(proj, world);
      const tol = wall.thickness / 2 + 10 / host.vp.scale;
      if (d <= tol && (!best || d < best.d)) best = { wall, offset: proj.t, d };
    }
    return best ? { wall: best.wall, offset: best.offset } : null;
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const hit = this.nearestWall(host, host.world(ev));
    if (!hit) return;
    let id: string | null = null;
    host.commit((p) => {
      const res = addOpening(p, host.floor.id, hit.wall.id, hit.offset);
      id = res.id;
      return res.project;
    });
    if (id) host.select([hit.wall.id]);
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const hit = this.nearestWall(host, host.world(ev));
    this.hoverWallId = hit?.wall.id ?? null;
    this.hoverOffset = hit?.offset ?? 0.5;
    host.redraw();
  }

  up(): void {}

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.hoverWallId = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.hoverWallId) return nothing;
    const wall = host.floor.walls.find((w) => w.id === this.hoverWallId);
    if (!wall) return nothing;
    const pt = lerp(wall.a, wall.b, this.hoverOffset);
    const s = host.toScreen(pt);
    return svg`<circle class="door-hover" cx=${s.x} cy=${s.y} r="6"></circle>`;
  }
}
```

Add `addOpening` to the existing `import { ... } from "../project/ops"` block, `projectOnSegment` and `lerp` to the existing `import { dist, polygonArea, sub } from "../geometry"` line (making it `import { dist, lerp, polygonArea, projectOnSegment, sub } from "../geometry"`), and `Wall` to the existing `import type { Floor, MaterialId, Project, Pt } from "../types"` line.

**Note on `wall.curve` exclusion:** this task's `nearestWall` has no `curve` field to check yet (it's introduced later by the curved-wall-edges plan) — do not add a guard for it here. The curved-wall-edges plan's own Task list includes an explicit step that comes back and adds `if (wall.curve) continue;` to this exact loop once that field exists; until that plan runs, every wall is a valid door target, which is correct for the current state of the codebase.

In `createTool`'s `switch`, add:

```ts
    case "door":
      return new DoorTool();
```

- [ ] **Step 2: Add the hover-dot CSS**

In `frontend/src/canvas/zfp-canvas.ts`'s `static styles`:

```css
      .door-hover {
        fill: var(--zfp-accent, #fff);
        opacity: 0.6;
        pointer-events: none;
      }
```

- [ ] **Step 3: Add a tool button and hint text**

In `frontend/src/panel/zfp-panel.ts`, find the existing tool-button row (the `${tool("room", mdiVectorPolygon, "tool.room", ...)}`-style calls seen near `${tool("calibrate", ...)}`) and add:

```ts
      ${tool("door", mdiDoor, "tool.door", "D", !floor)}
```

(Match the exact signature the existing `tool(...)` helper takes — `grep -n "function tool(\|const tool = " frontend/src/panel/zfp-panel.ts` to confirm its parameter order before placing this call; the fourth argument in the existing `calibrate` line was a `disabled` boolean expression, here it's simply "disabled when there's no floor to draw on".)

Add `mdiDoor` to `frontend/src/ui/icons.ts`'s re-exported icon list.

In `frontend/src/panel/panes.ts`, add a hint for the new tool to whichever lookup produces the "hint.*" text shown per active tool (the `hint` constant/function built from `this._placing`/`this._tool` seen earlier near line 966 in `zfp-panel.ts` — find it with `grep -n "hint\." frontend/src/panel/zfp-panel.ts` and add a `"door"` case consistent with the others).

- [ ] **Step 4: Add i18n keys**

In `frontend/src/i18n.ts`, add:

```ts
  "tool.door": "Doors",
  "hint.door": "Click a wall to add a door · drag it along the wall in Select",
```

Add the matching Spanish strings to the Spanish locale block:

```ts
  "tool.door": "Puertas",
  "hint.door": "Clic en una pared para agregar una puerta · arrastrala sobre la pared en modo Selección",
```

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts frontend/src/panel/panes.ts frontend/src/ui/icons.ts frontend/src/i18n.ts
git commit -m "feat: add DoorTool to place openings by clicking a wall"
```

---

### Task 5: Drag an opening along its wall in the Select tool

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`Hit`, `Drag`, `SelectTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest`)

**Interfaces:**
- Consumes: `updateOpening` (Task 1), `projectOnSegment` (existing)
- Produces: `Hit` gains `{ kind: "opening"; wallId: string; openingId: string }`

- [ ] **Step 1: Extend `Hit` and return it from `hitTest`**

In `frontend/src/canvas/tools.ts`:

```ts
export type Hit =
  | { kind: "device"; ieee: string }
  | { kind: "vertex"; ref: VertexRef; pt: Pt }
  | { kind: "wall"; id: string }
  | { kind: "opening"; wallId: string; openingId: string }
  | { kind: "room"; id: string }
  | { kind: "label"; roomId: string }
  | { kind: "building"; id: string; label: boolean };
```

In `frontend/src/canvas/zfp-canvas.ts`'s `hitTest`, add a check before the existing `wallHit` loop (openings sit on top of their wall, so they must win the hit test first):

```ts
    for (const wall of f.walls) {
      for (const o of wall.openings ?? []) {
        const pt = lerp(wall.a, wall.b, o.offset);
        if (dist(toScreen(this._vp, pt), s) <= handleTol) return { kind: "opening", wallId: wall.id, openingId: o.id };
      }
    }
    let wallHit: { id: string; d: number } | null = null;
```

Add `lerp` to the geometry import in `zfp-canvas.ts` if not already present (Task 4 of this plan doesn't touch `zfp-canvas.ts`'s imports, so check and add it here).

- [ ] **Step 2: Handle the drag in `SelectTool`**

In `frontend/src/canvas/tools.ts`, extend `Drag`:

```ts
type Drag =
  | { kind: "move"; ids: string[]; start: Pt; startScreen: Pt; moved: boolean; anchor: Pt }
  | { kind: "vertex"; ref: VertexRef; start: Pt; startScreen: Pt; moved: boolean }
  | { kind: "device"; ieee: string; startScreen: Pt; moved: boolean; offset: Pt }
  | { kind: "label"; roomId: string; startScreen: Pt; moved: boolean }
  | { kind: "opening"; wallId: string; openingId: string; startScreen: Pt; moved: boolean }
  | { kind: "marquee"; start: Pt; startScreen: Pt; current: Pt; additive: boolean };
```

In `SelectTool.down`, add a branch before the `wall`/`room` branch (openings aren't added to `host.selection` — they're edited via the wall's inspector, per Task 6 — so this branch only starts the drag, it doesn't call `host.select`):

```ts
    if (hit?.kind === "opening") {
      this.drag = { kind: "opening", wallId: hit.wallId, openingId: hit.openingId, startScreen: screen, moved: false };
      return;
    }
```

In `SelectTool.move`, add a branch computing the new offset by projecting onto the wall and clamping away from the ends by the opening's own half-width:

```ts
    } else if (d.kind === "opening") {
      const wall = host.floor.walls.find((w) => w.id === d.wallId);
      const opening = wall?.openings?.find((o) => o.id === d.openingId);
      if (wall && opening) {
        const length = dist(wall.a, wall.b);
        const halfT = length > 0 ? opening.width / 2 / length : 0;
        const t = Math.min(1 - halfT, Math.max(halfT, projectOnSegment(world, wall.a, wall.b).t));
        host.setPreview(updateOpening(host.project, host.floor.id, d.wallId, d.openingId, { offset: t }));
      }
    }
```

In `SelectTool.up`, add a matching branch (treat "not moved" as a no-op tap, same as the `label`/`device` cases already do):

```ts
    if (d.kind === "opening") {
      const wall = host.floor.walls.find((w) => w.id === d.wallId);
      const opening = wall?.openings?.find((o) => o.id === d.openingId);
      if (wall && opening) {
        const length = dist(wall.a, wall.b);
        const halfT = length > 0 ? opening.width / 2 / length : 0;
        const t = Math.min(1 - halfT, Math.max(halfT, projectOnSegment(world, wall.a, wall.b).t));
        host.commit((p) => updateOpening(p, host.floor.id, d.wallId, d.openingId, { offset: t }));
      }
      return;
    }
```

Add `updateOpening` to the existing `import { ... } from "../project/ops"` block, and `projectOnSegment` to the geometry import (Task 4 already added it).

- [ ] **Step 3: Typecheck and run the full test suite**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean, no regressions.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts
git commit -m "feat: drag a door opening along its wall in the Select tool"
```

---

### Task 6: Render the door gap + swing symbol, and edit openings in the wall inspector

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`renderWalls`)
- Modify: `frontend/src/panel/panes.ts` (`renderInspector`'s wall section)
- Modify: `frontend/src/i18n.ts`

**Interfaces:**
- Consumes: `wallSegmentsExcludingOpenings` (Task 2), `updateOpening`/`removeOpening` (Task 1)

- [ ] **Step 1: Render the gap and door symbol**

In `frontend/src/canvas/zfp-canvas.ts`, update `renderWalls` (currently draws one `<line>` per wall via `repeat(f.walls, ...)`). Replace the wall-body rendering branch (the second `repeat(f.walls, ...)` call, which currently draws the material line + glass/dense overlay) so it draws one line per sub-segment from `wallSegmentsExcludingOpenings`, plus a door symbol for each opening:

```ts
      ${repeat(f.walls, (w) => w.id, (w) => {
        const m = MATERIALS[w.material];
        const glass = m.pattern === "glass";
        const segs = wallSegmentsExcludingOpenings(w);
        const body = segs.map((seg) => svg`<line class="wall" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
            stroke=${m.color} stroke-width=${Math.max(w.thickness, 2 * px)}></line>
          ${glass
            ? svg`<line class="wall-glass" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                stroke-width=${Math.max(w.thickness * 0.3, px)}></line>`
            : m.pattern === "dense"
              ? svg`<line class="wall-core" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                  stroke-width=${Math.max(w.thickness * 0.25, px)} stroke-dasharray=${`${4 * px} ${3 * px}`}></line>`
              : nothing}`);
        const doors = (w.openings ?? []).map((o) => this.renderOpening(w, o, px));
        return svg`${body}${doors}`;
      })}`;
```

Add a new private method `renderOpening`, right after `renderWalls`:

```ts
  private renderOpening(wall: Wall, o: Opening, px: number) {
    const dm = MATERIALS[o.material];
    const length = dist(wall.a, wall.b);
    if (length <= 0) return nothing;
    const dir = { x: (wall.b.x - wall.a.x) / length, y: (wall.b.y - wall.a.y) / length };
    const normal = { x: -dir.y, y: dir.x };
    const halfT = o.width / 2 / length;
    const p0 = lerp(wall.a, wall.b, Math.max(0, o.offset - halfT));
    const p1 = lerp(wall.a, wall.b, Math.min(1, o.offset + halfT));
    const frame = svg`<line class="door-frame" x1=${p0.x} y1=${p0.y} x2=${p1.x} y2=${p1.y}
      stroke=${dm.color} stroke-width=${Math.max(wall.thickness * 0.5, 2 * px)}></line>`;
    if (o.swing === "none") return frame;
    const hinge = o.swing === "right" ? p0 : p1;
    const away = o.swing === "right" ? p1 : p0;
    const r = dist(p0, p1);
    const sweepDir = o.swing === "right" ? 1 : 0;
    const panelEnd = { x: hinge.x + normal.x * r, y: hinge.y + normal.y * r };
    return svg`${frame}
      <line class="door-panel" x1=${hinge.x} y1=${hinge.y} x2=${panelEnd.x} y2=${panelEnd.y}></line>
      <path class="door-swing" d=${`M${away.x} ${away.y} A${r} ${r} 0 0 ${sweepDir} ${panelEnd.x} ${panelEnd.y}`}></path>`;
  }
```

Add `wallSegmentsExcludingOpenings` to the geometry import, `Opening`/`Wall` to the types import, in `zfp-canvas.ts`.

- [ ] **Step 2: Add door CSS**

In `frontend/src/canvas/zfp-canvas.ts`'s `static styles`:

```css
      .door-panel {
        stroke: currentColor;
        stroke-opacity: 0.7;
        stroke-width: 1.5;
      }
      .door-swing {
        fill: none;
        stroke: currentColor;
        stroke-opacity: 0.4;
        stroke-width: 1;
        stroke-dasharray: 3 3;
      }
```

- [ ] **Step 3: Add an Openings subsection to the wall inspector**

In `frontend/src/panel/panes.ts`, inside `renderInspector`, right after the existing `if (walls.length) { ... }` block that renders the wall material/thickness section, add (only when exactly one wall is selected, since editing a shared list across multiple walls at once isn't meaningful):

```ts
  if (walls.length === 1 && (walls[0].openings?.length ?? 0) > 0) {
    const wall = walls[0];
    parts.push(html`<section>
      <div class="section-title">${t("inspector.openings")}</div>
      ${wall.openings!.map((o) => html`<div class="row">
        <label class="field"><span>${t("inspector.material")}</span>
          ${materialSelect(t, project.settings, o.material, WALL_MATERIALS, (m) => ctx.editOpening(wall.id, o.id, { material: m }), !ctx.canEdit)}
        </label>
        ${numberField(t("inspector.width"), o.width, (v) => ctx.editOpening(wall.id, o.id, { width: v }), { min: 0.4, step: 0.1, disabled: !ctx.canEdit })}
        <label class="field"><span>${t("inspector.swing")}</span>
          <select ?disabled=${!ctx.canEdit} @change=${(e: Event) => ctx.editOpening(wall.id, o.id, { swing: (e.target as HTMLSelectElement).value as Opening["swing"] })}>
            <option value="right" ?selected=${o.swing === "right"}>${t("inspector.swing_right")}</option>
            <option value="left" ?selected=${o.swing === "left"}>${t("inspector.swing_left")}</option>
            <option value="none" ?selected=${o.swing === "none"}>${t("inspector.swing_none")}</option>
          </select>
        </label>
        ${ctx.canEdit ? html`<button class="btn small danger" @click=${() => ctx.removeOpening(wall.id, o.id)}>${icon(mdiDeleteOutline, 16)}</button>` : nothing}
      </div>`)}
    </section>`);
  }
```

Add `editOpening(wallId: string, openingId: string, patch: Partial<Omit<Opening, "id">>): void;` and `removeOpening(wallId: string, openingId: string): void;` to `PaneContext`, and `Opening` to its type imports.

In `frontend/src/panel/zfp-panel.ts`, wire both into the `PaneContext` object literal alongside `editWalls`/`editRoom`:

```ts
      editOpening: (wallId, openingId, patch) => this.edit((p) => updateOpening(p, fid, wallId, openingId, patch)),
      removeOpening: (wallId, openingId) => this.edit((p) => removeOpening(p, fid, wallId, openingId)),
```

Add `updateOpening`, `removeOpening` to the `import { ... } from "../project/ops"` block in `zfp-panel.ts`.

- [ ] **Step 4: Add i18n keys**

In `frontend/src/i18n.ts`:

```ts
  "inspector.openings": "Doors",
  "inspector.width": "Width",
  "inspector.swing": "Opens",
  "inspector.swing_right": "Right",
  "inspector.swing_left": "Left",
  "inspector.swing_none": "No swing",
```

Add the matching Spanish strings:

```ts
  "inspector.openings": "Puertas",
  "inspector.width": "Ancho",
  "inspector.swing": "Abre",
  "inspector.swing_right": "Derecha",
  "inspector.swing_left": "Izquierda",
  "inspector.swing_none": "Sin giro",
```

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts frontend/src/panel/panes.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts
git commit -m "feat: render door gaps/swing symbols and edit openings in the wall inspector"
```

---

### Task 7: Manual verification

**Files:** none

- [ ] **Step 1: Verify in the dev server**

Run: `cd frontend && npm run dev`

Draw a wall, switch to the Doors tool, click along it — confirm a door gap with a swing arc appears and the wall is auto-selected with an "Doors" section in the inspector. Change its material/width/swing there — confirm the drawing updates. Switch to Select, drag the door along the wall — confirm it stays clamped between the wall's ends. Try adding a second door overlapping the first — confirm it's rejected (no visible change, check the console for no errors). Run an RF scan with a device on each side of a wall with a door versus a solid wall at the same positions — confirm the signal is visibly better through the door.

- [ ] **Step 2: Commit (if any fixups were needed)**

```bash
git add -A
git commit -m "fix: address manual QA findings for door openings"
```

(Skip if nothing needed fixing.)
