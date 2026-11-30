# Half Walls + Door Opening Side Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let walls have an optional height below the ceiling ("half walls") that the RF model respects per-ray, and let doors open to either side of their wall, both editable from the inspector and the canvas.

**Architecture:** Two optional model fields, `Wall.height` and `Opening.flip`, validated in `normalizeProject` and changed only through new immutable ops (`setWallHeight`, `flipOpening`). Pure helpers in `geometry.ts` (`clampWallHeight`, `halfWallHeight`, `wallHeightLabel`, `doorOpenSide`, `sideArrow`, `halfWallAxis`) feed the RF model, the canvas and the inspector. The RF model's `WallGrid` becomes generic so its segments can carry an absolute `top`; `obstruction` takes both endpoint heights and skips a half-wall segment when the ray passes above it at the crossing, while full walls keep the exact same summation order (bit-identical results).

**Tech Stack:** TypeScript, Lit, Vitest (one inspector test file runs under `happy-dom`, already a devDependency).

## Global Constraints

- Old saved projects load and render identically, except for the intended visual change to wall joins (feature F). Every new field is optional and validated in `normalizeProject`; hostile JSON is clamped or dropped, never thrown.
- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Every model change is an immutable op in `frontend/src/project/ops.ts` with Vitest coverage; one user gesture = one undo step.
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The RF worker request (`rfProject`) only carries fields the RF model reads. Wall `height` is one of them; text labels are not.
- (A) `Wall.height?: number` — meters above the floor. Absent = full height (the floor's `height`). Normalize: finite, clamp to [0.1, 20]; values ≥ floor height are dropped (full).
- (A) RF: full walls behave exactly as today.
- (A) The "h 1.0 m" measurement label is drawn by plan 06; this plan only exports `wallHeightLabel(wall, floor): string | null` from `frontend/src/geometry.ts`.
- (B) `Opening.flip?: boolean` — absent/false = today's side. `doorSymbol` uses `normal × (flip ? -1 : 1)`.

Commands run from `frontend/`.

## Dependencies on earlier plans

- **Plan 01 (snapping)** may add fields to `ToolHost` and tool options; this plan only adds the optional `ToolHost.wallHeight` and one input to the wall tool options, so merge alongside whatever plan 01 put there.
- **Plan 02 (wall joins)** replaces the `<line class="wall">` rendering with filled polygons from `wallOutlines(walls): Map<string, Pt[][]>` and leaves a per-wall styling hook in `renderWalls`. Task 8 gives code for both cases: "if plan 02 landed" (wrap that wall's filled pieces in the half-wall group) and the fallback against today's `<line class="wall">` elements.

---

### Task 1: Half-wall model — `Wall.height`, helpers, normalization, `setWallHeight`

**Files:**
- Modify: `frontend/src/types.ts` (interface `Wall`, lines 19-28)
- Modify: `frontend/src/geometry.ts` (import line 1; new helpers after `wallPolyline`, ~line 202)
- Modify: `frontend/src/project/ops.ts` (import line 1; `normWall` 721-746; `normFloor` 840-861; new op after `updateWalls` ~line 355)
- Test: `frontend/test/geometry.test.ts`, `frontend/test/ops.test.ts`

**Interfaces:**
- Produces:
  - `Wall.height?: number`
  - `MIN_WALL_HEIGHT = 0.1`, `MAX_WALL_HEIGHT = 20` (geometry.ts)
  - `clampWallHeight(h: unknown, floorHeight: number): number | undefined` (geometry.ts)
  - `halfWallHeight(wall: Wall, floor: Pick<Floor, "height">): number | null` (geometry.ts; null = full)
  - `wallHeightLabel(wall: Wall, floor: Pick<Floor, "height">): string | null` (geometry.ts; **plan 06 calls this**)
  - `setWallHeight(p: Project, floorId: string, ids: string[], height: number | undefined): Project` (ops.ts)

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/geometry.test.ts` (add `clampWallHeight, halfWallHeight, wallHeightLabel` to the existing import from `../src/geometry`):

```ts
describe("wall height helpers", () => {
  const w = (height?: number) => ({
    id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" as const, ...(height === undefined ? {} : { height }),
  });
  const floor = { height: 2.7 };

  it("clampWallHeight clamps to [0.1, 20] and drops full-height or non-numeric values", () => {
    expect(clampWallHeight(1.2, 2.7)).toBe(1.2);
    expect(clampWallHeight(0.01, 2.7)).toBe(0.1);
    expect(clampWallHeight(-5, 2.7)).toBe(0.1);
    expect(clampWallHeight(2.7, 2.7)).toBeUndefined();
    expect(clampWallHeight(3, 2.7)).toBeUndefined();
    expect(clampWallHeight(50, 30)).toBe(20);
    expect(clampWallHeight(50, Infinity)).toBe(20);
    for (const bad of ["1", null, undefined, true, {}, NaN, Infinity, -Infinity]) {
      expect(clampWallHeight(bad, 2.7)).toBeUndefined();
    }
  });

  it("halfWallHeight is null for a full wall and for one as tall as the floor", () => {
    expect(halfWallHeight(w(), floor)).toBeNull();
    expect(halfWallHeight(w(2.7), floor)).toBeNull();
    expect(halfWallHeight(w(3), floor)).toBeNull();
    expect(halfWallHeight(w(1), floor)).toBe(1);
  });

  it("wallHeightLabel formats half walls and skips full ones", () => {
    expect(wallHeightLabel(w(1), floor)).toBe("h 1.0 m");
    expect(wallHeightLabel(w(1.1), floor)).toBe("h 1.1 m");
    expect(wallHeightLabel(w(0.85), floor)).toBe("h 0.85 m");
    expect(wallHeightLabel(w(1.234), floor)).toBe("h 1.23 m");
    expect(wallHeightLabel(w(), floor)).toBeNull();
    expect(wallHeightLabel(w(2.7), floor)).toBeNull();
  });
});
```

Append to `frontend/test/ops.test.ts` (add `setWallHeight` to the existing import from `../src/project/ops`):

```ts
describe("half walls", () => {
  const raw = (height: unknown, floorHeight = 2.7) => ({
    version: 1,
    buildings: [{ id: "b", name: "B" }],
    floors: [{
      id: "f", buildingId: "b", name: "G", level: 0, elevation: 0, height: floorHeight, slab: "slab_concrete", rooms: [],
      walls: [{ id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick", height }],
    }],
    placements: {},
  });
  const loaded = (height: unknown, floorHeight?: number) => normalizeProject(raw(height, floorHeight)).floors[0].walls[0];

  it("normalize keeps a valid height", () => {
    expect(loaded(1.2).height).toBe(1.2);
  });

  it("normalize clamps tiny and negative heights to 0.1 m", () => {
    expect(loaded(0.01).height).toBe(0.1);
    expect(loaded(-3).height).toBe(0.1);
  });

  it("normalize drops heights at or above the floor height", () => {
    expect("height" in loaded(2.7)).toBe(false);
    expect("height" in loaded(50)).toBe(false);
  });

  it("normalize caps heights at 20 m on very tall floors", () => {
    expect(loaded(50, 30).height).toBe(20);
  });

  it("normalize drops hostile heights without throwing", () => {
    for (const v of ["1", null, true, {}, [], NaN, Infinity]) expect("height" in loaded(v)).toBe(false);
  });

  it("old projects without wall heights load unchanged", () => {
    const old = raw(undefined);
    delete (old.floors[0].walls[0] as Record<string, unknown>).height;
    const wall = normalizeProject(JSON.parse(JSON.stringify(old))).floors[0].walls[0];
    expect(wall).toEqual({ id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" });
  });

  it("setWallHeight sets, clamps and clears heights on every listed wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" },
      { a: p(4, 0), b: p(4, 4), thickness: 0.1, material: "brick" },
      { a: p(4, 4), b: p(0, 4), thickness: 0.1, material: "brick" },
    ]);
    const p2 = setWallHeight(p1, floorId, ids.slice(0, 2), 1);
    expect(p2.floors[0].walls.map((w) => w.height)).toEqual([1, 1, undefined]);
    expect("height" in p2.floors[0].walls[2]).toBe(false);
    expect(setWallHeight(p2, floorId, [ids[0]], 0.01).floors[0].walls[0].height).toBe(0.1);
    const cleared = setWallHeight(p2, floorId, ids, undefined);
    expect(cleared.floors[0].walls.every((w) => !("height" in w))).toBe(true);
    // at or above the floor's height (2.7) is a full wall
    const full = setWallHeight(p2, floorId, [ids[0]], 3);
    expect("height" in full.floors[0].walls[0]).toBe(false);
    expect(full.floors[0].walls[1].height).toBe(1);
  });

  it("setWallHeight returns the same project when nothing changes (no empty undo step)", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    expect(setWallHeight(p1, floorId, ids, undefined)).toBe(p1);
    const p2 = setWallHeight(p1, floorId, ids, 1.2);
    expect(setWallHeight(p2, floorId, ids, 1.2)).toBe(p2);
    expect(setWallHeight(p2, "nope", ids, 1)).toBe(p2);
  });

  it("moving and duplicating keep a wall's height", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    const p2 = setWallHeight(p1, floorId, ids, 1);
    expect(moveItems(p2, floorId, ids, p(1, 1)).floors[0].walls[0].height).toBe(1);
    const dup = duplicateFloor(p2, floorId);
    expect(dup.project.floors.find((f) => f.id === dup.floorId)!.walls[0].height).toBe(1);
  });
});
```

- [ ] **Step 2: Run them, expect FAIL**

Run: `npx vitest run test/geometry.test.ts test/ops.test.ts`
Expected: FAIL — `clampWallHeight is not a function` / `setWallHeight is not a function` (and TS import errors in the editor).

- [ ] **Step 3: Implement**

`frontend/src/types.ts` — inside `interface Wall`, after `curve?: Pt;`:

```ts
  /** meters above the floor; absent = full height (the floor's `height`) */
  height?: number;
```

`frontend/src/geometry.ts` — change line 1 to:

```ts
import type { Floor, Opening, Pt, Room, Wall } from "./types";
```

and add after `wallPolyline` (before `roomPolyline`):

```ts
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
```

`frontend/src/project/ops.ts` — line 1 import becomes:

```ts
import { add, bboxOf, clampWallHeight, dist, remapControl, roomPolyline, unionBBox, wallPolyline } from "../geometry";
```

Add after `updateWalls`:

```ts
/** Sets (number) or clears (undefined) the height of walls; a height at or above the floor's
 * height clears it (full wall). Returns `p` itself when no wall changes. */
export function setWallHeight(p: Project, floorId: string, ids: string[], height: number | undefined): Project {
  const floor = getFloor(p, floorId);
  if (!floor) return p;
  const h = clampWallHeight(height, floor.height);
  const set = new Set(ids);
  let changed = false;
  const walls = floor.walls.map((w) => {
    if (!set.has(w.id) || w.height === h) return w;
    changed = true;
    if (h === undefined) {
      const { height: _drop, ...rest } = w;
      return rest;
    }
    return { ...w, height: h };
  });
  return changed ? mapFloor(p, floorId, (f) => ({ ...f, walls })) : p;
}
```

`normWall` — change the signature and add the height right after the `curve` line:

```ts
function normWall(raw: unknown, floorHeight: number): Wall | null {
```

```ts
  if (isPt(w.curve)) wall.curve = { x: w.curve.x, y: w.curve.y };
  const height = clampWallHeight(w.height, floorHeight);
  if (height !== undefined) wall.height = height;
```

`normFloor` — compute the height once and pass it to every wall:

```ts
function normFloor(raw: unknown, index: number): Floor | null {
  const f = obj(raw);
  if (typeof f.id !== "string" || !f.id) return null;
  const level = num(f.level, index);
  const height = Math.max(1, num(f.height, DEFAULT_FLOOR_HEIGHT));
  const floor: Floor = {
    id: f.id,
    buildingId: str(f.buildingId, ""),
    name: str(f.name, `Floor ${index + 1}`),
    level,
    elevation: num(f.elevation, level * DEFAULT_FLOOR_HEIGHT),
    height,
    slab: isMaterialId(f.slab) ? (f.slab as MaterialId) : "slab_concrete",
    walls: Array.isArray(f.walls) ? f.walls.map((w) => normWall(w, height)).filter((w): w is Wall => !!w) : [],
    rooms: Array.isArray(f.rooms) ? f.rooms.map(normRoom).filter((r): r is Room => !!r) : [],
  };
```

(rest of `normFloor` unchanged.)

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/geometry.test.ts test/ops.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/types.ts frontend/src/geometry.ts frontend/src/project/ops.ts frontend/test/geometry.test.ts frontend/test/ops.test.ts
git commit -m "feat(model): optional wall height for half walls

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Door side model — `Opening.flip`, symbol, normalization, `flipOpening`

**Files:**
- Modify: `frontend/src/types.ts` (interface `Opening`, lines 30-38)
- Modify: `frontend/src/geometry.ts` (`doorSymbol`, lines 230-246; new `doorOpenSide`, `sideArrow`)
- Modify: `frontend/src/project/ops.ts` (`normOpening` 711-719; `rfProject` 538-558; new op after `updateOpening` ~line 414)
- Test: `frontend/test/geometry.test.ts`, `frontend/test/ops.test.ts`

**Interfaces:**
- Produces:
  - `Opening.flip?: boolean`
  - `doorOpenSide(wall: Wall, o: Opening): Pt | null` — unit vector toward the side the leaf opens (null for swing `"none"` or a zero-length wall)
  - `sideArrow(v: Pt): string` — one of `→ ↘ ↓ ↙ ← ↖ ↑ ↗` (screen axes, +y down)
  - `flipOpening(p: Project, floorId: string, wallId: string, openingId: string): Project` — toggles `flip` (absent ⇄ `true`); returns `p` for swing `"none"` or unknown ids
  - `rfProject` additionally strips `Opening.flip` (the RF model never reads it)

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/geometry.test.ts` (add `doorOpenSide, sideArrow` to the import):

```ts
describe("door opening side", () => {
  const wall = { id: "h", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" as const };
  const door = (swing: "left" | "right" | "none", flip?: boolean) => ({
    id: "o", offset: 0.5, width: 1, material: "wood" as const, swing, ...(flip === undefined ? {} : { flip }),
  });

  it("flip mirrors the leaf across the wall line, keeping hinge and closed jamb", () => {
    for (const swing of ["left", "right"] as const) {
      const a = doorSymbol(wall, door(swing))!.swing!;
      const b = doorSymbol(wall, door(swing, true))!.swing!;
      expect(b.hinge).toEqual(a.hinge);
      expect(b.arcStart).toEqual(a.arcStart);
      expect(b.leafEnd.x).toBeCloseTo(a.leafEnd.x);
      expect(b.leafEnd.y).toBeCloseTo(-a.leafEnd.y);
      expect(b.sweep).not.toBe(a.sweep);
      // the flipped arc is still a quarter circle around the hinge
      const c = arcCenter(b.arcStart, b.leafEnd, b.radius, 0, b.sweep);
      expect(c.x).toBeCloseTo(b.hinge.x);
      expect(c.y).toBeCloseTo(b.hinge.y);
    }
  });

  it("flip: false draws exactly like no flip", () => {
    expect(doorSymbol(wall, door("right", false))).toEqual(doorSymbol(wall, door("right")));
  });

  it("doorOpenSide points to the leaf's side, and is null without a leaf", () => {
    expect(doorOpenSide(wall, door("right"))).toEqual({ x: -0, y: 1 });
    expect(doorOpenSide(wall, door("right", true))).toEqual({ x: 0, y: -1 });
    expect(doorOpenSide(wall, door("none"))).toBeNull();
    const s = doorSymbol(wall, door("left", true))!.swing!;
    const side = doorOpenSide(wall, door("left", true))!;
    expect(Math.sign(s.leafEnd.y - s.hinge.y)).toBe(Math.sign(side.y));
  });

  it("sideArrow picks the nearest of eight screen directions", () => {
    expect(sideArrow(p(1, 0))).toBe("→");
    expect(sideArrow(p(0, 1))).toBe("↓");
    expect(sideArrow(p(-0, 1))).toBe("↓");
    expect(sideArrow(p(0, -1))).toBe("↑");
    expect(sideArrow(p(-1, 0))).toBe("←");
    expect(sideArrow(p(-1, -0))).toBe("←");
    expect(sideArrow(p(1, 1))).toBe("↘");
    expect(sideArrow(p(-1, -1))).toBe("↖");
    expect(sideArrow(p(0.6, -0.8))).toBe("↗");
  });
});
```

Append to `frontend/test/ops.test.ts` (add `flipOpening` to the import):

```ts
describe("door opening side", () => {
  function withDoor(swing: "left" | "right" | "none" = "right") {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(5, 0), thickness: 0.1, material: "brick" }]);
    const { project: p2, id } = addOpening(p1, floorId, ids[0], 0.5, { swing });
    return { project: p2, floorId, wallId: ids[0], openingId: id! };
  }

  it("flipOpening toggles the side and drops the key when back to default", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const once = flipOpening(project, floorId, wallId, openingId);
    expect(once.floors[0].walls[0].openings![0].flip).toBe(true);
    const twice = flipOpening(once, floorId, wallId, openingId);
    expect("flip" in twice.floors[0].walls[0].openings![0]).toBe(false);
    expect(project.floors[0].walls[0].openings![0]).not.toHaveProperty("flip");
  });

  it("flipOpening is one undo step and a no-op for plain openings and unknown ids", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const h = new History(project);
    h.push(flipOpening(h.present, floorId, wallId, openingId));
    expect(h.undo()).toBe(project);
    const plain = withDoor("none");
    expect(flipOpening(plain.project, plain.floorId, plain.wallId, plain.openingId)).toBe(plain.project);
    expect(flipOpening(project, floorId, wallId, "nope")).toBe(project);
  });

  it("normalize keeps flip: true and drops anything else", () => {
    const raw = (flip: unknown) => ({
      version: 1,
      buildings: [{ id: "b", name: "B" }],
      floors: [{
        id: "f", buildingId: "b", name: "G", level: 0, rooms: [],
        walls: [{ id: "w", a: p(0, 0), b: p(5, 0), thickness: 0.1, material: "brick",
          openings: [{ id: "o", offset: 0.5, width: 0.9, material: "wood", swing: "left", flip }] }],
      }],
      placements: {},
    });
    const opening = (flip: unknown) => normalizeProject(raw(flip)).floors[0].walls[0].openings![0];
    expect(opening(true).flip).toBe(true);
    for (const v of [false, "true", 1, null, {}, undefined]) expect("flip" in opening(v)).toBe(false);
    expect(opening(undefined)).toEqual({ id: "o", offset: 0.5, width: 0.9, material: "wood", swing: "left" });
  });

  it("refitting a door keeps its side", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const flipped = flipOpening(project, floorId, wallId, openingId);
    const moved = updateWalls(flipped, floorId, [wallId], { b: p(7, 0) });
    expect(moved.floors[0].walls[0].openings![0].flip).toBe(true);
  });

  it("rfProject strips flip (the RF model never reads it)", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    expect(rfProject(project)).toBe(project);
    const flipped = flipOpening(project, floorId, wallId, openingId);
    const rf = rfProject(flipped);
    expect("flip" in rf.floors[0].walls[0].openings![0]).toBe(false);
    expect(rf.floors[0].walls[0].openings![0]).toEqual(project.floors[0].walls[0].openings![0]);
    expect(flipped.floors[0].walls[0].openings![0].flip).toBe(true);
  });
});
```

- [ ] **Step 2: Run them, expect FAIL**

Run: `npx vitest run test/geometry.test.ts test/ops.test.ts`
Expected: FAIL — `doorOpenSide is not a function`, `flipOpening is not a function`, and the flip-mirror assertion fails (`b.leafEnd.y` equals `a.leafEnd.y`).

- [ ] **Step 3: Implement**

`frontend/src/types.ts` — inside `interface Opening`, after `swing`:

```ts
  /** leaf opens to the other side of the wall; absent = false */
  flip?: boolean;
```

`frontend/src/geometry.ts` — replace `doorSymbol` (and its doc comment) with:

```ts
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
```

`frontend/src/project/ops.ts` — replace `normOpening`'s last two lines:

```ts
  const swing = o.swing === "left" || o.swing === "right" || o.swing === "none" ? o.swing : "right";
  const opening: Opening = { id: str(o.id, newId()), offset, width, material: isMaterialId(o.material) ? o.material : "wood", swing };
  if (o.flip === true) opening.flip = true;
  return opening;
```

Add after `updateOpening`:

```ts
/** Mirrors a door's leaf to the other side of its wall (`flip` absent ⇄ true). A plain
 * opening (swing "none") or an unknown id returns `p` itself, so no empty undo step. */
export function flipOpening(p: Project, floorId: string, wallId: string, openingId: string): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  const opening = wall?.openings?.find((o) => o.id === openingId);
  if (!opening || opening.swing === "none") return p;
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) =>
      w.id !== wallId || !w.openings
        ? w
        : {
            ...w,
            openings: w.openings.map((o) => {
              if (o.id !== openingId) return o;
              if (o.flip) {
                const { flip: _drop, ...rest } = o;
                return rest;
              }
              return { ...o, flip: true };
            }),
          },
    ),
  }));
}
```

Replace `rfProject` with (doc comment updated; adds door-side stripping):

```ts
/**
 * `p` reduced to what the RF worker reads: furniture, backgrounds, ghost references,
 * room labels, roofs and door sides are dropped so editing them doesn't trigger a recompute.
 * Wall heights are kept (half walls change attenuation). Returns `p` itself when there is
 * nothing to strip.
 */
export function rfProject(p: Project): Project {
  const roomExtra = (r: Room) => r.roof !== undefined || r.labelPos !== undefined;
  const wallExtra = (w: Wall) => !!w.openings?.some((o) => o.flip !== undefined);
  const floorExtra = (f: Floor) =>
    f.items !== undefined ||
    f.background !== undefined ||
    f.ghostFloorId !== undefined ||
    f.rooms.some(roomExtra) ||
    f.walls.some(wallExtra);
  if (!p.floors.some(floorExtra)) return p;
  return {
    ...p,
    floors: p.floors.map((f) => {
      if (!floorExtra(f)) return f;
      const { items: _i, background: _b, ghostFloorId: _g, ...rest } = f;
      return {
        ...rest,
        walls: f.walls.map((w) =>
          wallExtra(w) ? { ...w, openings: w.openings!.map(({ flip: _f, ...o }) => o) } : w,
        ),
        rooms: f.rooms.map((r) => {
          if (!roomExtra(r)) return r;
          const { roof: _r, labelPos: _l, ...room } = r;
          return room;
        }),
      };
    }),
  };
}
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/geometry.test.ts test/ops.test.ts` → PASS (the existing `doorSymbol` tests still pass: unflipped doors are unchanged).
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/types.ts frontend/src/geometry.ts frontend/src/project/ops.ts frontend/test/geometry.test.ts frontend/test/ops.test.ts
git commit -m "feat(model): door opening side (Opening.flip) and flipOpening op

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: RF — half walls only block rays that pass below their top

**Files:**
- Modify: `frontend/src/spatial-grid.ts` (class header lines 9-21, `crossed` lines 53-60)
- Modify: `frontend/src/rf/model.ts` (imports 1-4; `FloorInfo` 45-52; `rfSegments` 75-83; constructor line 113; `obstruction` 145-161; `rssi` 169-173)
- Modify: `frontend/src/rf/calibrate.ts` (line 27)
- Test: `frontend/test/rf.test.ts`, `frontend/test/ops.test.ts`

**Interfaces:**
- Consumes: `halfWallHeight` (Task 1).
- Produces:
  - `WallGrid<W extends Segment = Wall>` with `export interface Segment { a: Pt; b: Pt }`; `crossed(a, b): W[]`
  - `export interface RfSegment extends Wall { top: number }` — absolute z of the segment's top (floor elevation + wall height), `Infinity` for a full wall
  - `export function rayZAt(from: Pt, to: Pt, seg: Segment, z0: number, z1: number): number`
  - `RfScene.obstruction(fromFloor: string, from: Pt, toFloor: string, to: Pt, fromH = RX_HEIGHT, toH = RX_HEIGHT): number`
  - `rfProject` keeps `Wall.height` (no change needed; asserted by test)

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/rf.test.ts` (extend the model import to `import { DEFAULT_RF, lqiToRssi, modelParams, rayZAt, RfScene, rssiToLqi } from "../src/rf/model";`):

```ts
describe("half walls", () => {
  const p = modelParams(DEFAULT_RF, null);
  const free4 = 5 - 40 - 10 * 2.2 * Math.log10(4);
  const half = (h: number, x = 2, material: Wall["material"] = "concrete"): Wall => ({ ...wall("w", x, -5, x, 5, material), height: h });
  const one = (walls: Wall[], height: number) =>
    new RfScene(project([floor("g", 0, walls)], { c: at("g", 0, 0, height) }), types({ c: "Coordinator" }));

  it("rayZAt interpolates the ray's height at the crossing", () => {
    const seg = { a: { x: 3, y: -1 }, b: { x: 3, y: 1 } };
    expect(rayZAt({ x: 0, y: 0 }, { x: 4, y: 0 }, seg, 2, 0)).toBeCloseTo(0.5);
    expect(rayZAt({ x: 0, y: 0 }, { x: 4, y: 0 }, seg, 1, 1)).toBe(1);
    // collinear with the segment: the ray's lowest point
    expect(rayZAt({ x: 3, y: -2 }, { x: 3, y: 2 }, seg, 2, 0.5)).toBe(0.5);
  });

  it("a ray passing over a half wall sees no loss", () => {
    const scene = one([half(0.9)], 1.5);
    expect(scene.rssi(scene.emitters[0], "g", { x: 4, y: 0 }, 1.5, p)).toBeCloseTo(free4);
  });

  it("a ray passing below a half wall's top is attenuated", () => {
    const scene = one([half(0.9)], 0.5);
    expect(scene.rssi(scene.emitters[0], "g", { x: 4, y: 0 }, 0.5, p)).toBeCloseTo(free4 - 15);
  });

  it("uses the ray's height where it crosses the wall, not at its ends", () => {
    // from z=2.5 at x=0 down to z=0.3 at x=4
    const nearTx = one([half(1.2, 2)], 2.5); // crossing at t=0.5 → z=1.4, above 1.2
    expect(nearTx.obstruction("g", { x: 0, y: 0 }, "g", { x: 4, y: 0 }, 2.5, 0.3)).toBe(0);
    const nearRx = one([half(1.2, 3)], 2.5); // crossing at t=0.75 → z=0.85, below 1.2
    expect(nearRx.obstruction("g", { x: 0, y: 0 }, "g", { x: 4, y: 0 }, 2.5, 0.3)).toBe(15);
  });

  it("obstruction defaults both heights to the receiver height (1 m)", () => {
    expect(one([half(0.9)], 1).obstruction("g", { x: 0, y: 0 }, "g", { x: 4, y: 0 })).toBe(0);
    expect(one([half(1.5)], 1).obstruction("g", { x: 0, y: 0 }, "g", { x: 4, y: 0 })).toBe(15);
  });

  it("compares absolute heights across floors", () => {
    const floors = (walls: Wall[]) => [floor("g", 0, walls), floor("f1", 1)];
    const scene = (walls: Wall[]) =>
      new RfScene(project(floors(walls), { c: at("f1", 0, 0) }), types({ c: "Coordinator" }));
    // emitter at z=3+1=4, receiver on the ground at z=1: the ray is at z=2.5 over the 1 m wall
    expect(scene([half(1)]).obstruction("f1", { x: 0, y: 0 }, "g", { x: 4, y: 0 }, 1, 1)).toBe(20);
    expect(scene([wall("w", 2, -5, 2, 5)]).obstruction("f1", { x: 0, y: 0 }, "g", { x: 4, y: 0 }, 1, 1)).toBe(35);
  });

  it("full walls (no height, or as tall as the floor) give bit-identical results", () => {
    const walls = [
      wall("a", 2, -5, 2, 5),
      wall("b", 3, -5, 3, 5, "drywall"),
      { ...wall("c", 5, -5, 5, 5, "brick"), openings: [{ id: "d", offset: 0.5, width: 1, material: "wood" as const, swing: "right" as const }] },
      { ...wall("e", 7, -5, 7, 5, "glass"), curve: { x: 9, y: 0 } },
    ];
    const tall = walls.map((w) => ({ ...w, height: 2.7 }));
    const sa = one(walls, 2.6);
    const sb = one(tall, 2.6);
    for (const rx of [{ x: 4, y: 0.3 }, { x: 6, y: 2 }, { x: 10, y: -1 }, { x: 8, y: 4 }]) {
      for (const h of [0.2, 1, 2.6]) {
        expect(sb.rssi(sb.emitters[0], "g", rx, h, p)).toBe(sa.rssi(sa.emitters[0], "g", rx, h, p));
      }
    }
    // concrete 15 + drywall 3, summed in crossing order exactly as before
    expect(sa.obstruction("g", { x: 0, y: 0 }, "g", { x: 4, y: 0 })).toBe(18);
  });

  it("calibration ignores half walls the links pass over", () => {
    const distances = [1.5, 3, 5, 8, 12, 18];
    const placements: Record<string, Placement> = { c: at("g", 0, 0) };
    const t: Record<string, DeviceType> = { c: "Coordinator" };
    const links: ZLink[] = distances.map((d, i) => {
      placements[`r${i}`] = at("g", d, 0);
      t[`r${i}`] = "Router";
      const lqi = rssiToLqi(5 - 46 - 10 * 2.8 * Math.log10(d));
      return { a: "c", b: `r${i}`, lqi, lqi_ab: lqi, lqi_ba: lqi, relationship: "tree", parent: "c", depth: 1 };
    });
    const low: Wall = { ...wall("w", 2, -1, 2, 1, "brick"), height: 0.5 };
    const cal = (walls: Wall[]) => calibrate(new RfScene(project([floor("g", 0, walls)], placements), types(t)), links);
    expect(cal([low])).toEqual(cal([]));
    expect(cal([{ ...low, height: 2 }])).not.toEqual(cal([]));
  });
});
```

Append inside the `describe("half walls", ...)` block of `frontend/test/ops.test.ts` (added in Task 1):

```ts
  it("rfProject carries wall heights to the RF worker", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    const p2 = setWallHeight(p1, floorId, ids, 1);
    expect(rfProject(p2)).toBe(p2);
    const withItem = addItem(p2, floorId, "sofa", p(1, 1), "Sofa").project;
    expect(rfProject(withItem).floors[0].walls[0].height).toBe(1);
  });
```

- [ ] **Step 2: Run them, expect FAIL**

Run: `npx vitest run test/rf.test.ts test/ops.test.ts`
Expected: FAIL — `rayZAt is not a function`; "a ray passing over a half wall" gets `free4 - 15`; the cross-floor case returns 35 instead of 20. (The `rfProject` test already passes; it guards the behavior.)

- [ ] **Step 3: Implement**

`frontend/src/spatial-grid.ts` — make the grid generic over anything with `a`/`b`:

```ts
import { bboxOf, segIntersect } from "./geometry";
import type { Pt, Wall } from "./types";

/** Anything with a straight extent the grid can index. */
export interface Segment {
  a: Pt;
  b: Pt;
}

/**
 * Uniform grid over wall segments for fast "which walls does this ray cross"
 * queries. Walls are inserted into every cell their bounding box covers; rays
 * are traversed with a conservative DDA, then confirmed exactly.
 */
export class WallGrid<W extends Segment = Wall> {
  private readonly cells = new Map<number, number[]>();
  private readonly stamp: Uint32Array;
  private query = 0;
  private readonly minX: number;
  private readonly minY: number;
  private readonly cols: number;
  private readonly rows: number;

  constructor(
    readonly walls: W[],
    readonly cell = 1,
  ) {
```

and in `crossed`:

```ts
  /** Walls whose segment touches or crosses the segment a→b. */
  crossed(a: Pt, b: Pt): W[] {
    if (!this.walls.length) return [];
    if (++this.query === 0xffffffff) {
      this.stamp.fill(0);
      this.query = 1;
    }
    const out: W[] = [];
```

(Everything else in the file is unchanged.)

`frontend/src/rf/model.ts` — imports:

```ts
import { halfWallHeight, wallPolyline, wallSegmentsExcludingOpenings } from "../geometry";
import { materialDb } from "../materials";
import { WallGrid, type Segment } from "../spatial-grid";
import type { Calibration, DeviceType, Floor, Project, Pt, RfSettings, Wall } from "../types";
```

`FloorInfo.grid` becomes `grid: WallGrid<RfSegment>;`.

Replace `rfSegments` with:

```ts
/** A straight piece of wall material as the RF model sees it. `top` is the absolute height
 * of its top edge (floor elevation + wall height), +∞ for a full-height wall. */
export interface RfSegment extends Wall {
  top: number;
}

/** Straight pieces of a wall that carry material: curved walls are sampled, door spans are cut out. */
function rfSegments(w: Wall, floor: Floor): RfSegment[] {
  const h = halfWallHeight(w, floor);
  const top = h === null ? Infinity : floor.elevation + h;
  if (w.curve) {
    const pts = wallPolyline(w);
    const out: RfSegment[] = [];
    for (let i = 0; i < pts.length - 1; i++) out.push({ ...w, a: pts[i], b: pts[i + 1], top });
    return out;
  }
  return wallSegmentsExcludingOpenings(w).map((seg) => ({ ...w, ...seg, top }));
}

/** Absolute height of the ray from→to (rising linearly from z0 to z1) where it crosses `seg`.
 * A ray running along the segment reports its lowest point. */
export function rayZAt(from: Pt, to: Pt, seg: Segment, z0: number, z1: number): number {
  if (z0 === z1) return z0;
  const rx = to.x - from.x;
  const ry = to.y - from.y;
  const sx = seg.b.x - seg.a.x;
  const sy = seg.b.y - seg.a.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return Math.min(z0, z1);
  const t = ((seg.a.x - from.x) * sy - (seg.a.y - from.y) * sx) / den;
  return z0 + (z1 - z0) * Math.min(1, Math.max(0, t));
}
```

In the constructor, the grid line becomes:

```ts
          grid: new WallGrid(floor.walls.flatMap((w) => rfSegments(w, floor)), 1),
```

(`floor` here is the site-shifted copy from `toSite`, which keeps `elevation`, `height` and each wall's `height`.)

Replace `obstruction` with `obstruction` + a private accumulator:

```ts
  /** Wall + slab attenuation between two points (dB). `fromH`/`toH` are heights above each
   * point's floor; a half wall only counts where the ray passes at or below its top. */
  obstruction(fromFloor: string, from: Pt, toFloor: string, to: Pt, fromH = RX_HEIGHT, toH = RX_HEIGHT): number {
    const a = this.floors.get(fromFloor);
    const b = this.floors.get(toFloor);
    if (!a || !b) return 0;
    const z0 = a.floor.elevation + fromH;
    const z1 = b.floor.elevation + toH;
    let loss = this.addWallLoss(0, b.grid, from, to, z0, z1);
    if (a !== b) {
      loss = this.addWallLoss(loss, a.grid, from, to, z0, z1);
      if (a.buildingId === b.buildingId) {
        const stack = this.stacks.get(a.buildingId)!;
        const lo = Math.min(a.order, b.order);
        const hi = Math.max(a.order, b.order);
        for (let i = lo + 1; i <= hi; i++) loss += materialDb(this.settings, stack[i].slab);
      }
    }
    return loss;
  }

  /** `loss` plus the material of every segment the ray crosses at or below its top. Adds in
   * crossing order onto the running total, so full walls sum exactly as they always did. */
  private addWallLoss(loss: number, grid: WallGrid<RfSegment>, from: Pt, to: Pt, z0: number, z1: number): number {
    for (const w of grid.crossed(from, to)) {
      if (w.top !== Infinity && rayZAt(from, to, w, z0, z1) > w.top) continue;
      loss += materialDb(this.settings, w.material);
    }
    return loss;
  }
```

In `rssi`, pass both heights:

```ts
    return e.tx - p.refLoss - 10 * p.exponent * Math.log10(d) - this.obstruction(e.floorId, e.pos, floorId, pt, e.height, height);
```

`frontend/src/rf/calibrate.ts` line 27:

```ts
    const obstruction = scene.obstruction(tx.floorId, tx.pos, rx.floorId, rx.pos, tx.height, rx.height);
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/rf.test.ts test/spatial-grid.test.ts test/ops.test.ts` → PASS (existing RF, heatmap, suggestion, calibration and multi-building tests unchanged).
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/spatial-grid.ts frontend/src/rf/model.ts frontend/src/rf/calibrate.ts frontend/test/rf.test.ts frontend/test/ops.test.ts
git commit -m "feat(rf): half walls attenuate only rays that pass below their top

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Wall tool option "Altura" (persisted in prefs)

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (import from `../geometry` lines 2-17; `ToolHost` 77-96; `WallTool.down` 548-567)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (properties ~127-128, declarations ~154-155, constructor ~199-200, `host()` getters ~550-555)
- Modify: `frontend/src/panel/zfp-panel.ts` (`Prefs` 102-110; state 147-148 / 176-177; constructor 212-213; `persistPrefs` 393-403; canvas binding 943-944; `renderToolOptions` 1044-1076; styles near `.tool-options select` ~1633)
- Modify: `frontend/src/i18n.ts` (en + es)
- Create: `frontend/test/wall-tool-height.test.ts`

**Interfaces:**
- Consumes: `clampWallHeight` (Task 1).
- Produces:
  - `ToolHost.wallHeight?: number` — meters for new walls; `undefined` = full height (optional so existing fake hosts in tests stay valid)
  - `ZfpCanvas.wallHeight: number | undefined` property
  - Prefs key `wallHeight: number | null`
  - i18n keys `inspector.wall_height`, `inspector.wall_full` (also used by Task 5)

- [ ] **Step 1: Write the failing test**

Create `frontend/test/wall-tool-height.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { WallTool, type ToolHost } from "../src/canvas/tools";
import { translator } from "../src/i18n";
import { addBuilding, addFloor, createProject } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;

function fakeHost(project: Project, floorId: string, wallHeight?: number) {
  const state = { project, selection: [] as string[] };
  const host: ToolHost = {
    get project() {
      return state.project;
    },
    get floor() {
      return state.project.floors.find((f) => f.id === floorId)!;
    },
    vp: { scale: SCALE, tx: 0, ty: 0 },
    get selection() {
      return state.selection;
    },
    wallMaterial: "brick",
    wallThickness: 0.15,
    wallHeight,
    itemType: "sofa",
    gridSize: 0.1,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    hitTest: () => null,
    commit: (fn) => {
      state.project = fn(state.project);
    },
    select: (ids) => {
      state.selection = ids;
    },
    setPreview: () => {},
    redraw: () => {},
    emit: () => {},
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: false }) as PointerEvent;

function drawOne(wallHeight?: number) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const { host, state } = fakeHost(project, floorId, wallHeight);
  const tool = new WallTool();
  tool.down(ev(p(0, 0)), host);
  tool.down(ev(p(3, 0)), host);
  return state.project.floors[0].walls;
}

describe("WallTool height option", () => {
  it("draws full-height walls by default", () => {
    const walls = drawOne();
    expect(walls).toHaveLength(1);
    expect("height" in walls[0]).toBe(false);
  });

  it("gives new walls the chosen height", () => {
    expect(drawOne(1.1)[0].height).toBe(1.1);
  });

  it("clamps the height and treats floor-tall walls as full", () => {
    expect(drawOne(0.02)[0].height).toBe(0.1);
    // the default floor is 2.7 m tall
    expect("height" in drawOne(2.7)[0]).toBe(false);
    expect("height" in drawOne(4)[0]).toBe(false);
  });

  it("has the option's strings in English and Spanish", () => {
    expect(translator("en")("inspector.wall_height")).toBe("Height (m)");
    expect(translator("es")("inspector.wall_height")).toBe("Altura (m)");
    expect(translator("en")("inspector.wall_full")).toBe("full");
    expect(translator("es")("inspector.wall_full")).toBe("completa");
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run test/wall-tool-height.test.ts`
Expected: FAIL — `expected undefined to be 1.1` and the translator returns the raw key `inspector.wall_height`; `tsc` also reports `wallHeight` is not a `ToolHost` property.

- [ ] **Step 3: Implement**

`frontend/src/canvas/tools.ts` — add `clampWallHeight` to the `../geometry` import list (alphabetical, after `add,`):

```ts
import {
  add,
  clampWallHeight,
  controlFromMidpoint,
```

In `ToolHost`, after `readonly wallThickness: number;`:

```ts
  /** meters for new walls; undefined = full height */
  readonly wallHeight?: number;
```

In `WallTool.down`, replace the `host.commit(...)` call:

```ts
    if (dist(pt, last) < 1e-6) return;
    const height = clampWallHeight(host.wallHeight, host.floor.height);
    host.commit((p) =>
      addWalls(p, host.floor.id, [
        { a: last, b: pt, thickness: host.wallThickness, material: host.wallMaterial, ...(height !== undefined ? { height } : {}) },
      ]).project,
    );
```

`frontend/src/canvas/zfp-canvas.ts`:
- in `static properties`, after `wallThickness: { attribute: false },` add `wallHeight: { attribute: false },`
- after `declare wallThickness: number;` add:

```ts
  /** meters for new walls; undefined = full height */
  declare wallHeight: number | undefined;
```

- in the constructor, after `this.wallThickness = 0.15;` add `this.wallHeight = undefined;`
- in `host()`, after the `wallThickness` getter add:

```ts
      get wallHeight() {
        return self.wallHeight;
      },
```

`frontend/src/panel/zfp-panel.ts`:
- import `clampWallHeight` from `../geometry` (add a new import line `import { clampWallHeight } from "../geometry";` next to the other `../` imports if the file has no geometry import yet; otherwise add it to the existing one).
- `interface Prefs`, after `wallThickness: number;`:

```ts
  /** null = full height */
  wallHeight: number | null;
```

- `static properties`, after `_wallThickness: { state: true },` add `_wallHeight: { state: true },`
- after `declare _wallThickness: number;` add `declare _wallHeight: number | undefined;`
- constructor, after `this._wallThickness = prefs.wallThickness ?? 0.15;`:

```ts
    this._wallHeight = clampWallHeight(prefs.wallHeight, Infinity);
```

- `persistPrefs`, after `wallThickness: this._wallThickness,` add `wallHeight: this._wallHeight ?? null,`
- canvas binding, after `.wallThickness=${this._wallThickness}` add `.wallHeight=${this._wallHeight}`
- `renderToolOptions`, inside the `this._tool === "wall"` branch, after the thickness `</select>`:

```ts
            <input class="tool-num" type="number" min="0.1" max="20" step="0.1"
              title=${t("inspector.wall_height")} aria-label=${t("inspector.wall_height")}
              placeholder=${t("inspector.wall_full")}
              .value=${this._wallHeight === undefined ? "" : String(this._wallHeight)}
              @change=${(e: Event) => {
                const input = e.target as HTMLInputElement;
                const raw = input.value.trim();
                this._wallHeight = raw === "" ? undefined : clampWallHeight(parseFloat(raw), Infinity);
                input.value = this._wallHeight === undefined ? "" : String(this._wallHeight);
                this.persistPrefs();
              }} />
```

- styles, after the `.tool-options select { ... }` rule:

```css
      .tool-options input.tool-num {
        height: 28px;
        width: 84px;
        box-sizing: border-box;
        border-radius: 14px;
        border: none;
        background: var(--zfp-surface-2);
        color: inherit;
        font-size: 13px;
        padding: 0 10px;
      }
```

(Old prefs have no `wallHeight`: `clampWallHeight(undefined, Infinity)` is `undefined` → full walls, as before. Hostile values such as `"1"` or `null` also fall back to full.)

`frontend/src/i18n.ts` — in `en`, after `"inspector.thickness": "Thickness (m)",`:

```ts
  "inspector.wall_height": "Height (m)",
  "inspector.wall_full": "full",
```

in `es`, after `"inspector.thickness": "Grosor (m)",`:

```ts
  "inspector.wall_height": "Altura (m)",
  "inspector.wall_full": "completa",
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/wall-tool-height.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts frontend/test/wall-tool-height.test.ts
git commit -m "feat(editor): wall tool height option for drawing half walls

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Inspector — wall "Altura" field

**Files:**
- Modify: `frontend/src/panel/panes.ts` (imports lines 4 and 10; `numberField` 92-118; walls section in `renderInspector` 154-176)
- Create: `frontend/test/inspector-walls-doors.test.ts` (runs under `happy-dom`)

**Interfaces:**
- Consumes: `halfWallHeight`, `MIN_WALL_HEIGHT` (Task 1), `setWallHeight` (Task 1), `inspector.wall_height` / `inspector.wall_full` (Task 4), `PaneContext.edit` (existing).
- Produces: `numberField(..., opts.onClear?: () => void)` — called when the user empties the field.

- [ ] **Step 1: Write the failing test**

Create `frontend/test/inspector-walls-doors.test.ts`:

```ts
// @vitest-environment happy-dom
import { render } from "lit";
import { describe, expect, it } from "vitest";
import { translator } from "../src/i18n";
import { renderInspector, type PaneContext } from "../src/panel/panes";
import { addBuilding, addFloor, addWalls, createProject, setWallHeight, updateOpening } from "../src/project/ops";
import type { Opening, Project } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

function withWalls(n = 1) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const walls = Array.from({ length: n }, (_, i) => ({ a: p(0, i), b: p(5, i), thickness: 0.1, material: "brick" as const }));
  const { project: p1, ids } = addWalls(project, floorId, walls);
  return { project: p1, floorId, ids };
}

/** Renders the inspector in Spanish; `edit` applies the op and re-renders, like the panel. */
function mount(project: Project, floorId: string, selection: string[]) {
  const state = { project, edits: 0 };
  const el = document.createElement("div");
  const edit = (fn: (p: Project) => Project): void => {
    state.project = fn(state.project);
    state.edits++;
    draw();
  };
  const draw = (): void => {
    const ctx = {
      t: translator("es"),
      project: state.project,
      floor: state.project.floors.find((f) => f.id === floorId),
      network: null,
      rf: null,
      selection,
      canEdit: true,
      edit,
      editWalls: () => {},
      editOpening: (wallId: string, openingId: string, patch: Partial<Omit<Opening, "id">>) =>
        edit((pr) => updateOpening(pr, floorId, wallId, openingId, patch)),
      removeOpening: () => {},
    } as unknown as PaneContext;
    render(renderInspector(ctx), el);
  };
  draw();
  return { el, state };
}

function field<T extends HTMLInputElement | HTMLSelectElement>(el: HTMLElement, label: string): T {
  const lbl = [...el.querySelectorAll("label.field")].find((l) => l.querySelector("span")?.textContent?.trim() === label);
  if (!lbl) throw new Error(`no field "${label}"`);
  return lbl.querySelector("input, select") as T;
}

function change(input: HTMLInputElement | HTMLSelectElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("change"));
}

describe("inspector: wall height", () => {
  it("shows full walls as empty with the floor height as placeholder", () => {
    const { project, floorId, ids } = withWalls();
    const { el } = mount(project, floorId, ids);
    const input = field<HTMLInputElement>(el, "Altura (m)");
    expect(input.value).toBe("");
    expect(input.placeholder).toBe("completa · 2.7 m");
  });

  it("sets the height of every selected wall in one edit", () => {
    const { project, floorId, ids } = withWalls(2);
    const { el, state } = mount(project, floorId, ids);
    change(field(el, "Altura (m)"), "1.1");
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls.map((w) => w.height)).toEqual([1.1, 1.1]);
    expect(field<HTMLInputElement>(el, "Altura (m)").value).toBe("1.1");
  });

  it("shows mixed heights as —", () => {
    const { project, floorId, ids } = withWalls(2);
    const mixed = setWallHeight(setWallHeight(project, floorId, [ids[0]], 1), floorId, [ids[1]], 1.5);
    const { el } = mount(mixed, floorId, ids);
    const input = field<HTMLInputElement>(el, "Altura (m)");
    expect(input.value).toBe("");
    expect(input.placeholder).toBe("—");
  });

  it("clearing the field restores full height", () => {
    const { project, floorId, ids } = withWalls(2);
    const half = setWallHeight(project, floorId, ids, 1);
    const { el, state } = mount(half, floorId, ids);
    change(field(el, "Altura (m)"), "");
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls.every((w) => !("height" in w))).toBe(true);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run test/inspector-walls-doors.test.ts`
Expected: FAIL — `no field "Altura (m)"`.

- [ ] **Step 3: Implement**

`frontend/src/panel/panes.ts` — imports:

```ts
import { halfWallHeight, MIN_WALL_HEIGHT, polygonArea, polylineLength, roomPolyline, wallPolyline } from "../geometry";
```

```ts
import { BUILDING_COLORS, floorsOf, MIN_OPENING_WIDTH, setWallHeight } from "../project/ops";
```

Replace `numberField` with (adds `onClear`):

```ts
function numberField(
  label: string,
  value: number,
  onChange: (v: number) => void,
  opts: { min?: number; max?: number; step?: number; disabled?: boolean; placeholder?: string; onClear?: () => void } = {},
): TemplateResult {
  const shown = Number.isFinite(value) ? String(value) : "";
  return html`<label class="field"
    ><span>${label}</span>
    <input
      type="number"
      .value=${shown}
      placeholder=${opts.placeholder ?? nothing}
      min=${opts.min ?? nothing}
      max=${opts.max ?? nothing}
      step=${opts.step ?? "any"}
      ?disabled=${opts.disabled}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement;
        const raw = input.value.trim();
        const v = parseFloat(raw);
        // show the model value again; the re-render replaces it if the edit was accepted
        input.value = shown;
        if (raw === "" && opts.onClear) opts.onClear();
        else if (Number.isFinite(v)) onChange(opts.min !== undefined ? Math.max(opts.min, v) : v);
      }}
  /></label>`;
}
```

In `renderInspector`'s `if (walls.length) { ... }` block, compute the shared height after `const total = ...`:

```ts
    const ids = walls.map((w) => w.id);
    const heights = new Set(walls.map((w) => halfWallHeight(w, floor)));
    const height = heights.size === 1 ? [...heights][0] : null;
```

and add the field right after the closing `</div>` of the thickness/length `.row`, before `</section>`:

```ts
      ${numberField(
        t("inspector.wall_height"),
        height ?? NaN,
        (v) => ctx.edit((p) => setWallHeight(p, floor.id, ids, v)),
        {
          min: MIN_WALL_HEIGHT,
          step: 0.1,
          disabled: !ctx.canEdit,
          placeholder: heights.size > 1 ? "—" : `${t("inspector.wall_full")} · ${fmt(floor.height)} m`,
          onClear: () => ctx.edit((p) => setWallHeight(p, floor.id, ids, undefined)),
        },
      )}
```

(The existing material and thickness handlers keep using `walls.map((w) => w.id)`; they may switch to `ids`.)

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/inspector-walls-doors.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/panes.ts frontend/test/inspector-walls-doors.test.ts
git commit -m "feat(inspector): wall height field (half walls)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Inspector — "Bisagra" select and "Invertir lado" toggle

**Files:**
- Modify: `frontend/src/panel/panes.ts` (imports; openings section in `renderInspector` 177-205)
- Modify: `frontend/src/panel/pane-styles.ts` (after `.opening > .btn`, ~line 19)
- Modify: `frontend/src/i18n.ts` (replace the `inspector.swing*` keys in `en` 123-126 and `es` 394-397; update `hint.door` in both)
- Test: `frontend/test/inspector-walls-doors.test.ts`

**Interfaces:**
- Consumes: `flipOpening`, `doorOpenSide`, `sideArrow` (Task 2); `PaneContext.edit`, `PaneContext.editOpening` (existing).
- Produces: i18n keys `inspector.hinge`, `inspector.hinge_left`, `inspector.hinge_right`, `inspector.hinge_none`, `inspector.flip_side`, `inspector.flip_side_hint` (the unused `inspector.swing*` keys are removed).

- [ ] **Step 1: Write the failing test**

Append to `frontend/test/inspector-walls-doors.test.ts` (add `addOpening` to the ops import):

```ts
describe("inspector: door hinge and side", () => {
  function withDoor() {
    const { project, floorId, ids } = withWalls();
    const { project: p1, id } = addOpening(project, floorId, ids[0], 0.5);
    return { project: p1, floorId, ids, openingId: id! };
  }
  const flipButton = (el: HTMLElement) => el.querySelector<HTMLButtonElement>("button.flip-side");

  it("offers Izquierda / Derecha / Sin hoja under Bisagra", () => {
    const { project, floorId, ids } = withDoor();
    const { el } = mount(project, floorId, ids);
    const select = field<HTMLSelectElement>(el, "Bisagra");
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual(["Izquierda", "Derecha", "Sin hoja"]);
    expect(select.value).toBe("right");
  });

  it("changing the hinge edits the swing", () => {
    const { project, floorId, ids } = withDoor();
    const { el, state } = mount(project, floorId, ids);
    change(field(el, "Bisagra"), "left");
    expect(state.project.floors[0].walls[0].openings![0].swing).toBe("left");
  });

  it("Invertir lado flips the door in one edit and shows the side it opens to", () => {
    const { project, floorId, ids } = withDoor();
    const { el, state } = mount(project, floorId, ids);
    const before = flipButton(el)!;
    expect(before.textContent).toContain("Invertir lado");
    expect(before.getAttribute("aria-pressed")).toBe("false");
    // wall runs a→b along +x: the leaf opens toward +y (down on screen)
    expect(before.querySelector(".side-arrow")!.textContent).toBe("↓");
    before.click();
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls[0].openings![0].flip).toBe(true);
    const after = flipButton(el)!;
    expect(after.getAttribute("aria-pressed")).toBe("true");
    expect(after.querySelector(".side-arrow")!.textContent).toBe("↑");
  });

  it("a plain opening (Sin hoja) has no side toggle", () => {
    const { project, floorId, ids } = withDoor();
    const { el } = mount(project, floorId, ids);
    change(field(el, "Bisagra"), "none");
    expect(flipButton(el)).toBeNull();
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run test/inspector-walls-doors.test.ts`
Expected: FAIL — `no field "Bisagra"` (the label still reads "Abre").

- [ ] **Step 3: Implement**

`frontend/src/panel/panes.ts` — imports become:

```ts
import { doorOpenSide, halfWallHeight, MIN_WALL_HEIGHT, polygonArea, polylineLength, roomPolyline, sideArrow, wallPolyline } from "../geometry";
```

```ts
import { BUILDING_COLORS, flipOpening, floorsOf, MIN_OPENING_WIDTH, setWallHeight } from "../project/ops";
```

Replace the openings section's per-opening template (the `wall.openings!.map((o) => html\`<div class="opening">...</div>\`)` body) with:

```ts
      ${wall.openings!.map((o) => {
        const side = doorOpenSide(wall, o);
        return html`<div class="opening">
          <label class="field"><span>${t("inspector.material")}</span>
            ${materialSelect(t, project.settings, o.material, WALL_MATERIALS, (m) => ctx.editOpening(wall.id, o.id, { material: m }), !ctx.canEdit)}
          </label>
          <div class="row">
            ${numberField(t("inspector.width"), o.width, (v) => ctx.editOpening(wall.id, o.id, { width: v }), { min: MIN_OPENING_WIDTH, step: 0.1, disabled: !ctx.canEdit })}
            <label class="field"><span>${t("inspector.hinge")}</span>
              <select ?disabled=${!ctx.canEdit} @change=${(e: Event) =>
                ctx.editOpening(wall.id, o.id, { swing: (e.target as HTMLSelectElement).value as Opening["swing"] })}>
                <option value="left" ?selected=${o.swing === "left"}>${t("inspector.hinge_left")}</option>
                <option value="right" ?selected=${o.swing === "right"}>${t("inspector.hinge_right")}</option>
                <option value="none" ?selected=${o.swing === "none"}>${t("inspector.hinge_none")}</option>
              </select>
            </label>
          </div>
          ${side
            ? html`<button class="btn small flip-side" aria-pressed=${o.flip ? "true" : "false"}
                title=${t("inspector.flip_side_hint")} ?disabled=${!ctx.canEdit}
                @click=${() => ctx.edit((p) => flipOpening(p, floor.id, wall.id, o.id))}>
                <span class="side-arrow" aria-hidden="true">${sideArrow(side)}</span>${t("inspector.flip_side")}</button>`
            : nothing}
          ${ctx.canEdit
            ? html`<button class="btn small danger" @click=${() => ctx.removeOpening(wall.id, o.id)}>
                ${icon(mdiDeleteOutline, 16)} ${t("action.remove")}</button>`
            : nothing}
        </div>`;
      })}
```

(The select keeps the stored values `"right" | "left" | "none"` with the same labels as before — "right" was already "Derecha" — so existing doors keep their meaning.)

`frontend/src/panel/pane-styles.ts` — after the `.opening > .btn { justify-self: start; }` rule:

```css
  .opening > .btn.flip-side[aria-pressed="true"] {
    background: color-mix(in srgb, var(--zfp-accent) 16%, var(--zfp-surface-2));
    color: var(--zfp-accent);
  }
  .side-arrow {
    font-size: 15px;
    line-height: 1;
  }
```

`frontend/src/i18n.ts` — in `en`, replace the four `inspector.swing*` lines with:

```ts
  "inspector.hinge": "Hinge",
  "inspector.hinge_left": "Left",
  "inspector.hinge_right": "Right",
  "inspector.hinge_none": "No leaf",
  "inspector.flip_side": "Flip side",
  "inspector.flip_side_hint": "Open to the other side of the wall (or double-click the door's handle in Select)",
```

and change `hint.door`:

```ts
  "hint.door": "Click a wall to add a door · in Select, drag it along the wall or double-click it to flip its side",
```

in `es`, replace the four `inspector.swing*` lines with:

```ts
  "inspector.hinge": "Bisagra",
  "inspector.hinge_left": "Izquierda",
  "inspector.hinge_right": "Derecha",
  "inspector.hinge_none": "Sin hoja",
  "inspector.flip_side": "Invertir lado",
  "inspector.flip_side_hint": "Abrir hacia el otro lado de la pared (o doble clic en el punto de la puerta en modo Selección)",
```

and change `hint.door`:

```ts
  "hint.door": "Clic en una pared para agregar una puerta · en modo Selección, arrástrala sobre la pared o haz doble clic para invertir su lado",
```

Verify nothing else uses the removed keys: `grep -rn "inspector.swing" frontend/src` must print nothing.

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/inspector-walls-doors.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/panes.ts frontend/src/panel/pane-styles.ts frontend/src/i18n.ts frontend/test/inspector-walls-doors.test.ts
git commit -m "feat(inspector): door hinge select and flip-side toggle

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Select tool — double-click a door handle flips its side

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (ops import lines 19-41; `SelectTool`, add `dblclick` after `up`, ~line 445)
- Test: `frontend/test/door-tool.test.ts`

**Interfaces:**
- Consumes: `flipOpening` (Task 2); `Hit` `{ kind: "opening"; wallId; openingId }` from `ZfpCanvas.hitTest` (only returned while door handles are shown: Select tool, editable, not site/placing).
- Produces: `SelectTool.dblclick(ev: MouseEvent, host: ToolHost): void`. `ZfpCanvas.onDblClick` already handles room-label hits first and then calls `tool.dblclick`, so no canvas change is needed.

- [ ] **Step 1: Write the failing test**

Append to `frontend/test/door-tool.test.ts` (`addOpening`, `Pt`, `SCALE`, `ev`, `withWall` and `fakeHost` already exist there; no new imports):

```ts
describe("SelectTool door flip", () => {
  function withDoor(swing: "left" | "right" | "none" = "right") {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5, { swing });
    return { project: p1, floorId, wallId, openingId: id! };
  }
  const dbl = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: false }) as MouseEvent;

  it("double-clicking a door handle flips its side in one undo step", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const { host, state } = fakeHost(project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    // the browser sends down/up twice, then dblclick
    for (let i = 0; i < 2; i++) {
      tool.down(ev(p(2.5, 0)), host);
      tool.up(ev(p(2.5, 0)), host);
    }
    tool.dblclick(dbl(p(2.5, 0)), host);
    expect(state.commits).toBe(1);
    expect(state.project.floors[0].walls[0].openings![0].flip).toBe(true);
    tool.dblclick(dbl(p(2.5, 0)), host);
    expect(state.commits).toBe(2);
    expect("flip" in state.project.floors[0].walls[0].openings![0]).toBe(false);
  });

  it("does nothing for a plain opening or when no door handle is hit", () => {
    const plain = withDoor("none");
    const a = fakeHost(plain.project, plain.floorId, { kind: "opening", wallId: plain.wallId, openingId: plain.openingId });
    new SelectTool().dblclick(dbl(p(2.5, 0)), a.host);
    expect(a.state.commits).toBe(0);
    const { project, floorId, wallId } = withDoor();
    const b = fakeHost(project, floorId, { kind: "wall", id: wallId });
    new SelectTool().dblclick(dbl(p(1, 0)), b.host);
    expect(b.state.commits).toBe(0);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run test/door-tool.test.ts`
Expected: FAIL — `tool.dblclick is not a function`.

- [ ] **Step 3: Implement**

`frontend/src/canvas/tools.ts` — add `flipOpening,` to the `../project/ops` import list (alphabetical, after `DEFAULT_DOOR_WIDTH,`). In `SelectTool`, after the `up` method:

```ts
  dblclick(ev: MouseEvent, host: ToolHost): void {
    const hit = host.hitTest(ev);
    if (hit?.kind === "opening") host.commit((p) => flipOpening(p, host.floor.id, hit.wallId, hit.openingId));
  }
```

(`flipOpening` returns the same project for plain openings, so the panel's `History.push` records nothing.)

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/door-tool.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/test/door-tool.test.ts
git commit -m "feat(canvas): double-click a door handle to flip its side

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Render half walls (55% opacity + dashed centerline)

**Files:**
- Modify: `frontend/src/geometry.ts` (new `halfWallAxis`, after `wallHeightLabel`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (geometry import lines 3-16; `renderWalls` 1150-1197; new `renderHalfAxis`; styles near `.wall` ~1655)
- Test: `frontend/test/geometry.test.ts`

**Interfaces:**
- Consumes: `halfWallHeight` (Task 1). If plan 02 landed: `wallOutlines(walls): Map<string, Pt[][]>` and its per-wall styling hook in `renderWalls`.
- Produces: `halfWallAxis(wall: Wall): Pt[][]` — the centerline polylines of a wall's solid pieces (door spans cut out; curves flattened).

- [ ] **Step 1: Write the failing test**

Append to `frontend/test/geometry.test.ts` (add `halfWallAxis` to the import):

```ts
describe("halfWallAxis", () => {
  const base = { id: "w", a: p(0, 0), b: p(10, 0), thickness: 0.1, material: "brick" as const, height: 1 };

  it("is the whole centerline for a plain wall", () => {
    expect(halfWallAxis(base)).toEqual([[p(0, 0), p(10, 0)]]);
  });

  it("skips door spans", () => {
    const withDoor = { ...base, openings: [{ id: "o", offset: 0.5, width: 2, material: "wood" as const, swing: "right" as const }] };
    expect(halfWallAxis(withDoor)).toEqual([[p(0, 0), p(4, 0)], [p(6, 0), p(10, 0)]]);
  });

  it("follows a curved wall's flattened polyline", () => {
    const curved = { ...base, curve: p(5, 4) };
    const [axis] = halfWallAxis(curved);
    expect(axis).toEqual(wallPolyline(curved));
    expect(axis.length).toBeGreaterThan(2);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run test/geometry.test.ts`
Expected: FAIL — `halfWallAxis is not a function`.

- [ ] **Step 3: Implement**

`frontend/src/geometry.ts` — after `wallHeightLabel`:

```ts
/** Centerline polylines of a wall's solid pieces (door spans cut out, curves flattened);
 * drawn dashed over half walls. */
export function halfWallAxis(wall: Wall): Pt[][] {
  if (wall.curve) return [wallPolyline(wall)];
  return wallSegmentsExcludingOpenings(wall).map((s) => [s.a, s.b]);
}
```

`frontend/src/canvas/zfp-canvas.ts` — add `halfWallAxis` and `halfWallHeight` to the `../geometry` import list.

Add a private method next to `renderOpening`:

```ts
  /** Dashed centerline drawn over a half wall so it reads as a low wall at a glance. */
  private renderHalfAxis(w: Wall) {
    return halfWallAxis(w).map(
      (pts) => svg`<polyline class="wall-half-axis" points=${pts.map((pt) => `${pt.x},${pt.y}`).join(" ")}></polyline>`,
    );
  }
```

Add to the component styles, after the `.wall { stroke-linecap: square; }` rule:

```css
      .wall-body.half {
        opacity: 0.55;
      }
      .wall-half-axis {
        fill: none;
        stroke: var(--zfp-text);
        stroke-opacity: 0.6;
        stroke-width: 1px;
        stroke-dasharray: 5 4;
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }
```

Then change `renderWalls`, in whichever form it has when you get here:

**If plan 02 landed** (walls drawn as filled `<path class="wall">` pieces from `wallOutlines(f.walls).get(w.id)`, with glass/dense overlays clipped to the pieces, through a per-wall hook): in the per-wall callback, compute `const half = halfWallHeight(w, f) !== null;`, wrap that wall's filled pieces **and** their pattern overlays in `svg\`<g class=${half ? "wall-body half" : "wall-body"}>…</g>\`` (if plan 02's hook already emits a per-wall `<g>` or accepts a class, add `half` to that element instead of nesting a new one), then append `${half ? this.renderHalfAxis(w) : nothing}` after the group and before the door symbols. The selection halo (`.wall-sel` stroke) stays outside the group at full opacity.

**If plan 02 has not landed** (today's `<line class="wall">` code), replace the second `repeat(f.walls, …)` callback in `renderWalls` with:

```ts
      ${repeat(f.walls, (w) => w.id, (w) => {
        const m = MATERIALS[w.material];
        const glass = m.pattern === "glass";
        const half = halfWallHeight(w, f) !== null;
        const bodyClass = half ? "wall-body half" : "wall-body";
        const axis = half ? this.renderHalfAxis(w) : nothing;
        if (w.curve) {
          const d = wallPath(w);
          return svg`<g class=${bodyClass}>
              <path class="wall" d=${d} fill="none" stroke=${m.color} stroke-width=${Math.max(w.thickness, 2 * px)}></path>
              ${glass
                ? svg`<path class="wall-glass" d=${d} fill="none" stroke-width=${Math.max(w.thickness * 0.3, px)}></path>`
                : m.pattern === "dense"
                  ? svg`<path class="wall-core" d=${d} fill="none" stroke-width=${Math.max(w.thickness * 0.25, px)}
                      stroke-dasharray=${`${4 * px} ${3 * px}`}></path>`
                  : nothing}
            </g>${axis}`;
        }
        const width = Math.max(w.thickness, 2 * px);
        const body = wallSegmentsExcludingOpenings(w).map((seg) => {
          // square caps overhang by half the width: pull door-jamb ends back so the gap stays clear
          const len = dist(seg.a, seg.b);
          const ta = dist(seg.a, w.a) > 1e-9 ? width / 2 : 0;
          const tb = dist(seg.b, w.b) > 1e-9 ? width / 2 : 0;
          if (len <= ta + tb) return nothing;
          const a = lerp(seg.a, seg.b, ta / len);
          const b = lerp(seg.a, seg.b, 1 - tb / len);
          return svg`<line class="wall" x1=${a.x} y1=${a.y} x2=${b.x} y2=${b.y}
            stroke=${m.color} stroke-width=${width}></line>
          ${glass
            ? svg`<line class="wall-glass" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                stroke-width=${Math.max(w.thickness * 0.3, px)}></line>`
            : m.pattern === "dense"
              ? svg`<line class="wall-core" x1=${seg.a.x} y1=${seg.a.y} x2=${seg.b.x} y2=${seg.b.y}
                  stroke-width=${Math.max(w.thickness * 0.25, px)} stroke-dasharray=${`${4 * px} ${3 * px}`}></line>`
              : nothing}`;
        });
        const doors = (w.openings ?? []).map((o) => this.renderOpening(w, o, px));
        return svg`<g class=${bodyClass}>${body}</g>${axis}${doors}`;
      })}`;
```

(Only the `<g class=…>` wrappers and `axis` are new; full walls render the same elements as before inside a plain `<g class="wall-body">`, which has no style.) Group opacity keeps overlapping segments of one wall from double-darkening.

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `npx vitest run test/geometry.test.ts` → PASS.
Then: `npm run typecheck && npm test && npm run build` → all green, bundle builds.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/geometry.ts frontend/src/canvas/zfp-canvas.ts frontend/test/geometry.test.ts
git commit -m "feat(canvas): draw half walls translucent with a dashed centerline

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Manual verification

No code. In the dev panel (or HA with the built bundle), Spanish UI, Edit mode:

- [ ] Load an existing project saved before this change: walls, doors and coverage look exactly as before (no half walls, doors on the same side); the coverage heatmap is unchanged.
- [ ] Wall tool: the options bar shows the thickness select followed by a number field with placeholder "completa" (tooltip "Altura (m)"). Type `1`, draw two walls: they render at ~55% opacity with a dashed centerline that stops at door gaps. Clear the field, draw another wall: full opacity, no centerline. Reload the page: the field remembers the last value.
- [ ] Type `5` in the tool's Altura on a 2.7 m floor and draw: the wall is full height (no dashes).
- [ ] Select one half wall: the inspector shows "Altura (m)" = 1. Select a full wall: field empty, placeholder "completa · 2.7 m". Select a 1 m and a 1.5 m wall together: placeholder "—"; type `0.9` → both become 0.9 in one Ctrl+Z step. Clear the field → both return to full height; Ctrl+Z restores 0.9.
- [ ] Coverage: put the coordinator at 1.5 m height on one side of a long 1.0 m half wall and look at the heatmap (receivers at 1 m): no shadow behind the half wall. Raise the wall to 2 m: the shadow appears. Lower the coordinator to 0.5 m with the wall at 1 m: shadow appears again.
- [ ] Multi-floor: a 1 m half wall on the ground floor does not shadow coverage from a router placed on the floor above (only the slab loss shows).
- [ ] Door inspector: "Bisagra" offers Izquierda / Derecha / Sin hoja; existing doors keep their previous hand. The "↓ Invertir lado" button (arrow = side the leaf opens to) flips the leaf across the wall; the arrow points the other way and the button looks pressed. Ctrl+Z undoes it in one step. With "Sin hoja" the button disappears.
- [ ] Select tool: double-click a door's round handle → the leaf mirrors to the other side; one Ctrl+Z restores it. Double-clicking a plain opening ("Sin hoja") does nothing and adds no undo step. Double-clicking a room label still resets the label position.
- [ ] English UI: "Height (m)", placeholder "full", "Hinge", "Left / Right / No leaf", "Flip side"; the door tool hint mentions double-click to flip.
- [ ] Lovelace card with the same project: half walls render translucent with dashes; door sides match the panel.
- [ ] Export the project JSON: half walls carry `"height"`, flipped doors carry `"flip": true`, untouched walls/doors have neither key.
