# Group Move + Rotate Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pressing any member of a multi-selection moves the whole selection (geometry, text labels and devices) in one undo step, and any selection with geometry can be rotated with one handle above its bounding box or with ↺/↻ 90° buttons in the inspector.

**Architecture:** New pure selection ops in `project/ops.ts` (`splitSelection`, `selectionBounds`, `rotatableSelection`, `moveSelection`, `rotateSelection`, `rotateSelectionInPlace`); `DEVICE_PREFIX` moves there (re-exported from `canvas/tools.ts`). `SelectTool` gets a group "move" drag driven by `moveSelection` and a selection "rotate" drag driven by `rotateSelection`; the canvas only offers vertex/◆ handles for a lone wall or room (`shapeEditTarget`) and draws/hit-tests one selection rotate knob (`selectionRotateHandle`, Hit `{ kind: "selrotate" }`). The item-only rotate grip (`itemRotateHandle`, Hit `"rotate"`, `rotationToward`) is deleted.

**Tech Stack:** TypeScript, Lit, Vitest

**Depends on earlier round-2 plans (they run before this one):**
- Plan 01 (snapping) adds `ToolHost.snapGrid(pt: Pt, free: boolean): Pt`. This plan's group-move code calls it. If plan 01 did **not** land, replace `host.snapGrid(x, free)` with `host.snap(x, { gridOnly: true, free }).pt` and delete the `snapGrid` line from the fake hosts in the new test files.
- Plan 04 (text labels) adds `TextLabel { id, text, x, y, size, rotation }` in `Floor.labels?: TextLabel[]`, `textLabelCorners(l: TextLabel): Pt[]` in `frontend/src/text-labels.ts`, a `Hit` kind for text labels in `canvas/tools.ts`, and makes `moveItems` move labels. This plan's code includes the label lines. If plan 04 did **not** land, drop every line marked `// plan 04` and the test marked `(plan 04)`. If `textLabelCorners` has a different signature, adapt the call.

## Global Constraints

- Old saved projects load and render identically, except for the intended visual change to wall joins (feature F). Every new field is optional and validated in `normalizeProject`; hostile JSON is clamped or dropped, never thrown.
- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Every model change is an immutable op in `frontend/src/project/ops.ts` with Vitest coverage; one user gesture = one undo step.
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The RF worker request (`rfProject`) only carries fields the RF model reads. Wall `height` is one of them; text labels are not.

Spec sections owned: **D. Rotate selection (rooms included)** and **G. Group move**. Neither adds a persisted field, so `normalizeProject` is unchanged.

---

### Task 1: Selection ops (bounds, group move, rotate)

**Files:**
- Modify: `frontend/src/geometry.ts` (add `bboxCenter` after `unionBBox`, ~line 268)
- Modify: `frontend/src/project/ops.ts` (imports at lines 1-22; new exports after `buildingExtent` ~line 156 and after `moveItems` ~line 635)
- Modify: `frontend/src/canvas/tools.ts` (line 75: `DEVICE_PREFIX` becomes a re-export)
- Test: `frontend/test/selection-ops.test.ts` (new)

**Interfaces:**
- Consumes: `moveItems`, `reshapeWall`, `mapFloor`, `updatePlacement`, `getFloor`, `wrapDeg`, `SAME_POINT` (ops.ts); `bboxOf`, `wallPolyline`, `roomPolyline`, `type BBox` (geometry.ts); `itemCorners` (items.ts); `textLabelCorners` (plan 04, text-labels.ts).
- Produces:
  - `bboxCenter(b: BBox): Pt` (geometry.ts)
  - `DEVICE_PREFIX = "dev:"` now defined in ops.ts; `canvas/tools.ts` re-exports it (existing importers unchanged)
  - `splitSelection(ids: string[]): { geom: string[]; devices: string[] }`
  - `selectionBounds(p: Project, floor: Floor, ids: string[]): BBox | null`
  - `rotatableSelection(p: Project, floor: Floor, ids: string[]): boolean`
  - `moveSelection(p: Project, floorId: string, ids: string[], delta: Pt): Project`
  - `rotateSelection(p: Project, floorId: string, ids: string[], center: Pt, deg: number): Project`
  - `rotateSelectionInPlace(p: Project, floorId: string, ids: string[], deg: number): Project`

- [ ] **Step 1: Write the failing tests**

Create `frontend/test/selection-ops.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { bboxCenter } from "../src/geometry";
import {
  addBuilding,
  addFloor,
  addItem,
  addOpening,
  addRoom,
  addWalls,
  createProject,
  DEVICE_PREFIX,
  moveSelection,
  placeDevice,
  rotatableSelection,
  rotateSelection,
  rotateSelectionInPlace,
  selectionBounds,
  setRoomRoof,
  setWallCurve,
  splitSelection,
  updateFloor,
  updateItem,
  updateRoom,
} from "../src/project/ops";
import type { Project } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const dev = (ieee: string) => DEVICE_PREFIX + ieee;
const floorOf = (project: Project, id: string) => project.floors.find((f) => f.id === id)!;

/** Ground floor: wall (0,0)→(2,0), side wall (2,0)→(2,3) sharing its end, device 0x1 at (3,3).
 * Device 0x2 sits on the upstairs floor. */
function fixture() {
  const b = addBuilding(createProject(), "House");
  const g = addFloor(b.project, "Ground", b.buildingId);
  const u = addFloor(g.project, "Upstairs", b.buildingId);
  const floorId = g.floorId;
  const w = addWalls(u.project, floorId, [
    { a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" },
    { a: p(2, 0), b: p(2, 3), thickness: 0.1, material: "drywall" },
  ]);
  const [wallId, sideId] = w.ids;
  let project = placeDevice(w.project, "0x1", { floorId, x: 3, y: 3, height: 1 });
  project = placeDevice(project, "0x2", { floorId: u.floorId, x: 5, y: 5, height: 1 });
  return { project, floorId, upId: u.floorId, wallId, sideId };
}

describe("bboxCenter", () => {
  it("is the middle of the box", () => {
    expect(bboxCenter({ minX: 0, minY: 0, maxX: 2, maxY: 1 })).toEqual(p(1, 0.5));
  });
});

describe("splitSelection", () => {
  it("separates geometry ids from device ieees", () => {
    expect(splitSelection(["w1", dev("0x1"), "r1"])).toEqual({ geom: ["w1", "r1"], devices: ["0x1"] });
  });
});

describe("selectionBounds", () => {
  it("covers selected walls and devices placed on the floor", () => {
    const { project, floorId, wallId } = fixture();
    expect(selectionBounds(project, floorOf(project, floorId), [wallId, dev("0x1")])).toEqual({ minX: 0, minY: 0, maxX: 3, maxY: 3 });
  });

  it("includes the bulge of a curved wall", () => {
    const { project, floorId, wallId } = fixture();
    const q = setWallCurve(project, floorId, wallId, p(1, -2));
    expect(selectionBounds(q, floorOf(q, floorId), [wallId])!.minY).toBeCloseTo(-1);
  });

  it("is null for an empty selection, unknown ids or devices on another floor", () => {
    const { project, floorId } = fixture();
    const floor = floorOf(project, floorId);
    expect(selectionBounds(project, floor, [])).toBeNull();
    expect(selectionBounds(project, floor, ["nope"])).toBeNull();
    expect(selectionBounds(project, floor, [dev("0x2")])).toBeNull();
  });
});

describe("rotatableSelection", () => {
  it("needs geometry or at least two devices placed on the floor", () => {
    const { project, floorId, wallId } = fixture();
    const q = placeDevice(project, "0x3", { floorId, x: 0, y: 5, height: 1 });
    const floor = floorOf(q, floorId);
    expect(rotatableSelection(q, floor, [])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1")])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1"), dev("0x2")])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1"), dev("0x3")])).toBe(true);
    expect(rotatableSelection(q, floor, [wallId])).toBe(true);
  });
});

describe("moveSelection", () => {
  it("moves geometry and this floor's devices together; attached walls stretch", () => {
    const { project, floorId, wallId, sideId } = fixture();
    const out = moveSelection(project, floorId, [wallId, dev("0x1"), dev("0x2")], p(1, 2));
    const walls = floorOf(out, floorId).walls;
    expect(walls.find((w) => w.id === wallId)).toMatchObject({ a: p(1, 2), b: p(3, 2) });
    expect(walls.find((w) => w.id === sideId)).toMatchObject({ a: p(3, 2), b: p(2, 3) });
    expect(out.placements["0x1"]).toMatchObject({ x: 4, y: 5 });
    expect(out.placements["0x2"]).toMatchObject({ x: 5, y: 5 });
  });
});

describe("rotateSelection", () => {
  it("turns selected walls clockwise around the center; attached ends follow", () => {
    const { project, floorId, wallId, sideId } = fixture();
    const out = rotateSelection(project, floorId, [wallId], p(1, 0), 90);
    const walls = floorOf(out, floorId).walls;
    expect(walls.find((w) => w.id === wallId)).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    expect(walls.find((w) => w.id === sideId)).toMatchObject({ a: p(1, 1), b: p(2, 3) });
  });

  it("rotates a wall's curve control point", () => {
    const { project, floorId, wallId } = fixture();
    const q = setWallCurve(project, floorId, wallId, p(1, 1));
    const out = rotateSelection(q, floorId, [wallId], p(1, 0), 90);
    expect(floorOf(out, floorId).walls.find((w) => w.id === wallId)!.curve).toEqual(p(0, 0));
  });

  it("keeps openings at their offsets", () => {
    const { project, floorId, wallId } = fixture();
    const q = addOpening(project, floorId, wallId, 0.5).project;
    const before = floorOf(q, floorId).walls.find((w) => w.id === wallId)!.openings;
    const out = rotateSelection(q, floorId, [wallId], p(1, 0), 90);
    expect(floorOf(out, floorId).walls.find((w) => w.id === wallId)!.openings).toEqual(before);
  });

  it("rotates rooms with their label, curves, ridge and skylights", () => {
    const { project, floorId } = fixture();
    const r = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
    let q = updateRoom(r.project, floorId, r.id, { labelPos: p(0.5, 0.5), curves: [p(1, -1), null, null, null] });
    q = setRoomRoof(q, floorId, r.id, {
      shape: "gable",
      lowHeight: 2.5,
      highHeight: 4,
      ridgeAngleDeg: 350,
      openings: [{ id: "s1", points: [p(0.5, 0.25), p(1, 0.25), p(1, 0.75), p(0.5, 0.75)] }],
    });
    const room = floorOf(rotateSelection(q, floorId, [r.id], p(1, 0.5), 90), floorId).rooms[0];
    expect(room.points).toEqual([p(1.5, -0.5), p(1.5, 1.5), p(0.5, 1.5), p(0.5, -0.5)]);
    expect(room.labelPos).toEqual(p(1, 0));
    expect(room.curves).toEqual([p(2.5, 0.5), null, null, null]);
    expect(room.roof!.ridgeAngleDeg).toBe(80);
    expect(room.roof!.openings![0].points).toEqual([p(1.25, 0), p(1.25, 0.5), p(0.75, 0.5), p(0.75, 0)]);
  });

  it("moves items around the center and adds to their rotation", () => {
    const { project, floorId } = fixture();
    const a = addItem(project, floorId, "table", p(3, 1), "T");
    const q = updateItem(a.project, floorId, a.id, { rotation: 300 });
    const it0 = floorOf(rotateSelection(q, floorId, [a.id], p(1, 0), 90), floorId).items![0];
    expect(it0).toMatchObject({ x: 0, y: 2, rotation: 30 });
  });

  it("moves devices placed on that floor only", () => {
    const { project, floorId } = fixture();
    const out = rotateSelection(project, floorId, [dev("0x1"), dev("0x2")], p(1, 0), 90);
    expect(out.placements["0x1"]).toMatchObject({ x: -2, y: 2, height: 1 });
    expect(out.placements["0x2"]).toMatchObject({ x: 5, y: 5 });
  });

  it("handles arbitrary angles and treats -90 like 270", () => {
    const { project, floorId, wallId } = fixture();
    const b = floorOf(rotateSelection(project, floorId, [wallId], p(0, 0), 45), floorId).walls.find((w) => w.id === wallId)!.b;
    expect(b.x).toBeCloseTo(Math.SQRT2);
    expect(b.y).toBeCloseTo(Math.SQRT2);
    expect(rotateSelection(project, floorId, [wallId], p(1, 0), -90)).toEqual(rotateSelection(project, floorId, [wallId], p(1, 0), 270));
  });

  it("returns the project itself for a zero turn or an empty selection", () => {
    const { project, floorId, wallId } = fixture();
    expect(rotateSelection(project, floorId, [wallId], p(0, 0), 0)).toBe(project);
    expect(rotateSelection(project, floorId, [wallId], p(0, 0), 360)).toBe(project);
    expect(rotateSelection(project, floorId, [], p(0, 0), 90)).toBe(project);
  });

  it("rotates text labels' position and rotation (plan 04)", () => {
    const { project, floorId } = fixture();
    const q = updateFloor(project, floorId, { labels: [{ id: "t1", text: "Hi", x: 2, y: 0, size: 0.3, rotation: 350 }] });
    const out = rotateSelection(q, floorId, ["t1"], p(1, 0), 90);
    expect(floorOf(out, floorId).labels![0]).toMatchObject({ x: 1, y: 1, rotation: 80 });
  });
});

describe("rotateSelectionInPlace", () => {
  it("turns around the selection's box center, and back", () => {
    const { project, floorId } = fixture();
    const r = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
    const turned = rotateSelectionInPlace(r.project, floorId, [r.id], 90);
    expect(floorOf(turned, floorId).rooms[0].points).toEqual([p(1.5, -0.5), p(1.5, 1.5), p(0.5, 1.5), p(0.5, -0.5)]);
    const back = rotateSelectionInPlace(turned, floorId, [r.id], -90);
    expect(floorOf(back, floorId).rooms[0].points).toEqual([p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
  });

  it("returns the project itself when nothing can rotate", () => {
    const { project, floorId } = fixture();
    expect(rotateSelectionInPlace(project, floorId, [dev("0x1")], 90)).toBe(project);
    expect(rotateSelectionInPlace(project, "missing", ["x"], 90)).toBe(project);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/selection-ops.test.ts`
Expected: FAIL — `bboxCenter` / `DEVICE_PREFIX` / `moveSelection` … are not exported (`is not a function` / `undefined`).

- [ ] **Step 3: Implement**

`frontend/src/geometry.ts`, after `unionBBox`:

```ts
export const bboxCenter = (b: BBox): Pt => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
```

`frontend/src/project/ops.ts` — imports (line 1) become:

```ts
import { add, bboxOf, dist, remapControl, roomPolyline, unionBBox, wallPolyline, bboxCenter, type BBox } from "../geometry";
import { textLabelCorners } from "../text-labels"; // plan 04 (skip if ops.ts already imports it)
```

Below the constants block (after `MAX_ITEM_SIZE`, ~line 32):

```ts
/** Selection ids of placed devices carry this prefix before the ieee address. */
export const DEVICE_PREFIX = "dev:";
```

After `buildingExtent` (~line 156):

```ts
/** Ids split into floor geometry (walls, rooms, items, text labels) and device ieees (prefix stripped). */
export function splitSelection(ids: string[]): { geom: string[]; devices: string[] } {
  const geom: string[] = [];
  const devices: string[] = [];
  for (const id of ids) {
    if (id.startsWith(DEVICE_PREFIX)) devices.push(id.slice(DEVICE_PREFIX.length));
    else geom.push(id);
  }
  return { geom, devices };
}

/** The ieees whose device is placed on `floorId`. */
function placedOn(p: Project, floorId: string, devices: string[]): string[] {
  return devices.filter((ieee) => p.placements[ieee]?.floorId === floorId);
}

/** Bounding box of the selected walls (curves included), rooms, items, text labels and the
 * selected devices placed on `floor`; null when none of `ids` is on the floor. */
export function selectionBounds(p: Project, floor: Floor, ids: string[]): BBox | null {
  const { geom, devices } = splitSelection(ids);
  const set = new Set(geom);
  return bboxOf([
    ...floor.walls.filter((w) => set.has(w.id)).flatMap(wallPolyline),
    ...floor.rooms.filter((r) => set.has(r.id)).flatMap(roomPolyline),
    ...(floor.items ?? []).filter((it) => set.has(it.id)).flatMap(itemCorners),
    ...(floor.labels ?? []).filter((l) => set.has(l.id)).flatMap((l) => textLabelCorners(l)), // plan 04
    ...placedOn(p, floor.id, devices).map((ieee) => p.placements[ieee]),
  ]);
}

/** True when rotating the selection changes something: any floor geometry, or two or more placed devices. */
export function rotatableSelection(p: Project, floor: Floor, ids: string[]): boolean {
  const { geom, devices } = splitSelection(ids);
  return selectionBounds(p, floor, geom) !== null || placedOn(p, floor.id, devices).length >= 2;
}
```

After `moveItems` (~line 635):

```ts
/** Translate a whole selection: geometry through `moveItems`, devices placed on the floor by the same delta. */
export function moveSelection(p: Project, floorId: string, ids: string[], delta: Pt): Project {
  const { geom, devices } = splitSelection(ids);
  let next = geom.length ? moveItems(p, floorId, geom, delta) : p;
  for (const ieee of placedOn(next, floorId, devices)) {
    const pl = next.placements[ieee];
    next = updatePlacement(next, ieee, { x: pl.x + delta.x, y: pl.y + delta.y });
  }
  return next;
}

/** cos/sin of `deg`, exact for quarter turns so grid points stay on the grid. */
function turn(deg: number): { cos: number; sin: number } {
  switch (wrapDeg(deg)) {
    case 0:
      return { cos: 1, sin: 0 };
    case 90:
      return { cos: 0, sin: 1 };
    case 180:
      return { cos: -1, sin: 0 };
    case 270:
      return { cos: 0, sin: -1 };
    default: {
      const r = (deg * Math.PI) / 180;
      return { cos: Math.cos(r), sin: Math.sin(r) };
    }
  }
}

function rotateRoom(r: Room, rot: (pt: Pt) => Pt, deg: number): Room {
  return {
    ...r,
    points: r.points.map((pt) => rot(pt)),
    ...(r.labelPos ? { labelPos: rot(r.labelPos) } : {}),
    ...(r.curves ? { curves: r.curves.map((c) => (c ? rot(c) : null)) } : {}),
    ...(r.roof
      ? {
          roof: {
            ...r.roof,
            ridgeAngleDeg: wrapDeg(r.roof.ridgeAngleDeg + deg),
            ...(r.roof.openings ? { openings: r.roof.openings.map((o) => ({ ...o, points: o.points.map((pt) => rot(pt)) })) } : {}),
          },
        }
      : {}),
  };
}

/**
 * Rotate the selection by `deg` (clockwise on screen, like item rotation) around `center`:
 * walls (ends, curve control), rooms (points, label, curves, ridge, skylights), items and text
 * labels (position, rotation) and devices placed on the floor. Unselected walls sharing an
 * endpoint with a rotated wall keep that end attached; openings keep their offsets.
 * Returns `p` itself for an empty selection or a whole turn.
 */
export function rotateSelection(p: Project, floorId: string, ids: string[], center: Pt, deg: number): Project {
  if (!ids.length || wrapDeg(deg) === 0) return p;
  const { cos, sin } = turn(deg);
  const rot = (pt: Pt): Pt => {
    const dx = pt.x - center.x;
    const dy = pt.y - center.y;
    return { x: center.x + dx * cos - dy * sin, y: center.y + dx * sin + dy * cos };
  };
  const { geom, devices } = splitSelection(ids);
  const set = new Set(geom);
  let next = mapFloor(p, floorId, (f) => {
    const anchors = f.walls.filter((w) => set.has(w.id)).flatMap((w) => [w.a, w.b]);
    const anchored = (pt: Pt) => anchors.some((a) => dist(a, pt) < SAME_POINT);
    return {
      ...f,
      walls: f.walls
        .map((w) => {
          if (set.has(w.id)) return { ...w, a: rot(w.a), b: rot(w.b), ...(w.curve ? { curve: rot(w.curve) } : {}) };
          const fa = anchored(w.a);
          const fb = anchored(w.b);
          return fa || fb ? reshapeWall(w, fa ? rot(w.a) : w.a, fb ? rot(w.b) : w.b) : w;
        })
        .filter((w) => dist(w.a, w.b) > SAME_POINT),
      rooms: f.rooms.map((r) => (set.has(r.id) ? rotateRoom(r, rot, deg) : r)),
      ...(f.items
        ? { items: f.items.map((it) => (set.has(it.id) ? { ...it, ...rot(it), rotation: wrapDeg(it.rotation + deg) } : it)) }
        : {}),
      ...(f.labels // plan 04
        ? { labels: f.labels.map((l) => (set.has(l.id) ? { ...l, ...rot(l), rotation: wrapDeg(l.rotation + deg) } : l)) }
        : {}),
    };
  });
  for (const ieee of placedOn(next, floorId, devices)) next = updatePlacement(next, ieee, rot(next.placements[ieee]));
  return next;
}

/** `rotateSelection` around the center of the selection's bounding box; `p` itself when nothing rotates. */
export function rotateSelectionInPlace(p: Project, floorId: string, ids: string[], deg: number): Project {
  const floor = getFloor(p, floorId);
  if (!floor || !rotatableSelection(p, floor, ids)) return p;
  return rotateSelection(p, floorId, ids, bboxCenter(selectionBounds(p, floor, ids)!), deg);
}
```

(`wrapDeg` is a module-level `const` declared further down in ops.ts; it is only read when these functions run, so the order is fine. If plan 04 placed labels elsewhere in `Floor` or named the corners helper differently, adapt both `// plan 04` lines.)

`frontend/src/canvas/tools.ts` — delete `export const DEVICE_PREFIX = "dev:";` (line 75) and add `DEVICE_PREFIX` to the import list from `"../project/ops"`, plus a re-export right after the imports so `zfp-canvas.ts`, `panes.ts`, `zfp-panel.ts` and `zfp-card.ts` keep importing it from `./tools`:

```ts
export { DEVICE_PREFIX } from "../project/ops";
```

- [ ] **Step 4: Run, expect PASS**

Run: `cd frontend && npx vitest run test/selection-ops.test.ts` → all pass. Then `npm run typecheck && npm test`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/geometry.ts frontend/src/project/ops.ts frontend/src/canvas/tools.ts frontend/test/selection-ops.test.ts
git commit -m "feat(editor): selection bounds, group move and rotate ops

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Group move in Select; vertex/◆ handles only for a lone wall or room

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (imports; `Drag` "move" variant ~line 259; `SelectTool.down` ~281-339, `move` ~356-359, `up` ~399-403 and ~433-436, `key` ~447-477; new exports `shapeEditTarget`, `ShapeTarget`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest` vertex loops ~638-651; `selectedCurveRefs` ~1230-1235; `renderSelectionHandles` vertex points ~1245-1247)
- Test: `frontend/test/group-move.test.ts` (new)

**Interfaces:**
- Consumes: `moveSelection`, `splitSelection`, `DEVICE_PREFIX` (Task 1); `ToolHost.snapGrid(pt, free): Pt` (plan 01).
- Produces:
  - `type ShapeTarget = { kind: "wall"; wall: Wall } | { kind: "room"; room: Room }`
  - `shapeEditTarget(floor: Floor, selection: string[]): ShapeTarget | null` — the only wall/room whose vertex and ◆ handles are live
  - `Drag` "move" becomes `{ kind: "move"; ids: string[]; start: Pt; startScreen: Pt; moved: boolean; anchor: Pt; ieee: string | null }` where `ids` is the whole selection (devices included) and `ieee` is the device to open on a plain tap.

- [ ] **Step 1: Write the failing tests**

Create `frontend/test/group-move.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { SelectTool, shapeEditTarget, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addRoom, addWalls, createProject, DEVICE_PREFIX, placeDevice } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;
const half = (pt: Pt) => p(Math.round(pt.x * 2) / 2, Math.round(pt.y * 2) / 2);
const dev = (ieee: string) => DEVICE_PREFIX + ieee;

/** screen = world * SCALE; the grid is 0.5 m. */
function fakeHost(project: Project, floorId: string, selection: string[], hit: Hit | null) {
  const state = {
    project,
    selection,
    hit,
    preview: null as Project | null,
    commits: 0,
    emitted: [] as { name: string; detail: unknown }[],
  };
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
    wallMaterial: "drywall",
    wallThickness: 0.15,
    itemType: "sofa",
    gridSize: 0.1,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw, opts) => ({ pt: opts?.gridOnly && !opts.free ? half(raw) : raw, kind: "grid" }),
    snapGrid: (pt, free) => (free ? pt : half(pt)), // plan 01
    hitTest: () => state.hit,
    commit: (fn) => {
      const next = fn(state.project);
      if (next !== state.project) state.commits++;
      state.project = next;
    },
    select: (ids) => {
      state.selection = ids;
    },
    setPreview: (pr) => {
      state.preview = pr;
    },
    redraw: () => {},
    emit: (name, detail) => {
      state.emitted.push({ name, detail });
    },
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt, shiftKey = false) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey }) as PointerEvent;
const arrow = (key: string) => ({ key, shiftKey: false, ctrlKey: false, metaKey: false }) as KeyboardEvent;

/** wall (0,0)→(2,0), chair at (1,2), room (0,0)-(1,1), device 0x1 at (3,3). */
function fixture() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const w = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
  const it = addItem(w.project, floorId, "chair", p(1, 2), "Chair");
  const r = addRoom(it.project, floorId, "R", [p(0, 0), p(1, 0), p(1, 1), p(0, 1)]);
  const q = placeDevice(r.project, "0x1", { floorId, x: 3, y: 3, height: 1 });
  return { project: q, floorId, wallId: w.ids[0], itemId: it.id, roomId: r.id };
}

const fl = (s: { project: Project }) => s.project.floors[0];

describe("group move", () => {
  it("pressing a wall of a multi-selection moves walls, items and devices together in one commit", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, itemId, dev("0x1")], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0)), host);
    tool.move(ev(p(2, 1)), host);
    expect(state.preview!.placements["0x1"]).toMatchObject({ x: 4, y: 4 });
    tool.up(ev(p(2, 1)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 1), b: p(3, 1) });
    expect(fl(state).items![0]).toMatchObject({ x: 2, y: 3 });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 4, y: 4 });
    expect(state.commits).toBe(1);
    expect(state.preview).toBeNull();
    expect(state.selection).toEqual([wallId, itemId, dev("0x1")]);
  });

  it("pressing a selected device of a multi-selection moves the whole selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3)), host);
    tool.move(ev(p(3.5, 3)), host);
    tool.up(ev(p(3.5, 3)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(0.5, 0), b: p(2.5, 0) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 3.5, y: 3 });
    expect(state.commits).toBe(1);
    expect(state.emitted).toEqual([]);
  });

  it("a tap on a selected device of a multi-selection opens it and moves nothing", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3)), host);
    tool.up(ev(p(3, 3)), host);
    expect(state.emitted).toEqual([{ name: "zfp-device-click", detail: { ieee: "0x1" } }]);
    expect(state.commits).toBe(0);
  });

  it("snaps the group delta to the grid, free with Shift", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const a = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(0.1, 0)), a.host);
    tool.move(ev(p(1.3, 0.2)), a.host);
    tool.up(ev(p(1.3, 0.2)), a.host);
    expect(fl(a.state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });

    const b = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    tool.down(ev(p(0.1, 0), true), b.host);
    tool.move(ev(p(1.3, 0.2), true), b.host);
    tool.up(ev(p(1.3, 0.2), true), b.host);
    const wall = fl(b.state).walls[0];
    expect(wall.a.x).toBeCloseTo(1.2);
    expect(wall.a.y).toBeCloseTo(0.2);
  });

  it("Shift-press on an unselected device adds it and moves the whole selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3), true), host);
    expect(state.selection).toEqual([wallId, dev("0x1")]);
    tool.move(ev(p(4, 3), true), host);
    tool.up(ev(p(4, 3), true), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 4, y: 3 });
    expect(state.emitted).toEqual([]);
  });

  it("a Shift-tap that adds a device keeps the multi-selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3), true), host);
    tool.up(ev(p(3, 3), true), host);
    expect(state.selection).toEqual([wallId, dev("0x1")]);
    expect(state.emitted).toEqual([]);
  });

  it("Shift-press on a selected member removes it without moving anything", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0), true), host);
    expect(state.selection).toEqual([itemId]);
    tool.move(ev(p(2, 1), true), host);
    tool.up(ev(p(2, 1), true), host);
    expect(state.commits).toBe(0);
  });

  it("pressing an unselected wall selects only it and moves it", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [itemId, dev("0x1")], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0)), host);
    expect(state.selection).toEqual([wallId]);
    tool.move(ev(p(1, 1)), host);
    tool.up(ev(p(1, 1)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(0, 1), b: p(2, 1) });
    expect(fl(state).items![0]).toMatchObject({ x: 1, y: 2 });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 3, y: 3 });
  });

  it("pressing a selected room's name label in a multi-selection moves the group", () => {
    const { project, floorId, wallId, roomId } = fixture();
    const { host, state } = fakeHost(project, floorId, [roomId, wallId], { kind: "label", roomId });
    const tool = new SelectTool();
    tool.down(ev(p(0.5, 0.5)), host);
    tool.move(ev(p(1.5, 0.5)), host);
    tool.up(ev(p(1.5, 0.5)), host);
    expect(fl(state).rooms[0].points).toEqual([p(1, 0), p(2, 0), p(2, 1), p(1, 1)]);
    expect(fl(state).rooms[0].labelPos).toBeUndefined();
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });
  });

  it("arrow keys nudge geometry and devices in one commit", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], null);
    expect(new SelectTool().key(arrow("ArrowDown"), host)).toBe(true);
    expect(fl(state).walls[0].a.y).toBeCloseTo(0.1);
    expect(state.project.placements["0x1"].y).toBeCloseTo(3.1);
    expect(state.commits).toBe(1);
  });
});

describe("shapeEditTarget", () => {
  it("is the selected wall or room only when it is the whole selection", () => {
    const { project, wallId, itemId, roomId } = fixture();
    const floor = project.floors[0];
    expect(shapeEditTarget(floor, [wallId])).toMatchObject({ kind: "wall", wall: { id: wallId } });
    expect(shapeEditTarget(floor, [roomId])).toMatchObject({ kind: "room", room: { id: roomId } });
    expect(shapeEditTarget(floor, [wallId, roomId])).toBeNull();
    expect(shapeEditTarget(floor, [wallId, dev("0x1")])).toBeNull();
    expect(shapeEditTarget(floor, [itemId])).toBeNull();
    expect(shapeEditTarget(floor, [])).toBeNull();
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/group-move.test.ts`
Expected: FAIL — `shapeEditTarget is not a function`; the device/multi-selection move tests fail (only the device moves, the wall stays at `(0,0)→(2,0)`), the Shift-tap test fails (`zfp-device-click` emitted), the label test fails (only `labelPos` changes).

- [ ] **Step 3: Implement**

`frontend/src/canvas/tools.ts`:

Imports: add `moveSelection` and `splitSelection` to the `"../project/ops"` import list (keep `moveItems` only if still used elsewhere in the file — after this task it is not; remove it then).

After `curveHandlePos`/`applyCurveHandle` helpers (before `RIDGE_HANDLE_PX`), add:

```ts
export type ShapeTarget = { kind: "wall"; wall: Wall } | { kind: "room"; room: Room };

/** The wall or room whose vertex and ◆ handles are live: only when it is the whole selection. */
export function shapeEditTarget(floor: Floor, selection: string[]): ShapeTarget | null {
  if (selection.length !== 1) return null;
  const wall = floor.walls.find((w) => w.id === selection[0]);
  if (wall) return { kind: "wall", wall };
  const room = floor.rooms.find((r) => r.id === selection[0]);
  return room ? { kind: "room", room } : null;
}

/** Selection id of the entity a press landed on; null for handles and empty space. */
function memberId(hit: Hit | null): string | null {
  if (!hit) return null;
  if (hit.kind === "device") return DEVICE_PREFIX + hit.ieee;
  if (hit.kind === "wall" || hit.kind === "room" || hit.kind === "item") return hit.id;
  return null;
}
```

If plan 04 added a text-label `Hit` kind (e.g. `{ kind: "text"; id: string }`, check the `Hit` union and the old `if (hit?.kind === "wall" || …)` condition in `down`), add that kind to the `hit.id` branch of `memberId` so labels join group moves.

`Drag` union, replace the "move" variant:

```ts
  | { kind: "move"; ids: string[]; start: Pt; startScreen: Pt; moved: boolean; anchor: Pt; ieee: string | null }
```

Below the `Drag` union:

```ts
type MoveDrag = Extract<Drag, { kind: "move" }>;
```

In `SelectTool`, add private helpers:

```ts
  private groupDrag(ids: string[], world: Pt, screen: Pt, host: ToolHost, ieee: string | null = null): MoveDrag {
    return { kind: "move", ids, start: world, startScreen: screen, moved: false, anchor: host.snapGrid(world, false), ieee };
  }

  /** Grid-snapped translation of a group drag (free with Shift). */
  private groupDelta(d: MoveDrag, world: Pt, free: boolean, host: ToolHost): Pt {
    return sub(host.snapGrid(sub(world, sub(d.start, d.anchor)), free), d.anchor);
  }
```

Replace `SelectTool.down` with (vertex/curve/ridge/opening branches are unchanged; the item `rotate` branch stays until Task 3):

```ts
  down(ev: PointerEvent, host: ToolHost): void {
    const hit = host.hitTest(ev);
    const world = host.world(ev);
    const screen = { x: ev.clientX, y: ev.clientY };
    const sel = host.selection;

    if (hit?.kind === "vertex") {
      this.drag = { kind: "vertex", ref: hit.ref, start: hit.pt, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "curve") {
      const e = curveEdge(host.floor, hit.ref);
      const offset = e ? sub(curveHandlePos(e), world) : { x: 0, y: 0 };
      this.drag = { kind: "curve", ref: hit.ref, startScreen: screen, moved: false, offset };
      return;
    }
    if (hit?.kind === "ridge") {
      this.drag = { kind: "ridge", roomId: hit.roomId, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "rotate") {
      this.drag = { kind: "rotate", id: hit.id, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "opening") {
      this.drag = { kind: "opening", wallId: hit.wallId, openingId: hit.openingId, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "label") {
      if (sel.length > 1 && sel.includes(hit.roomId)) {
        this.drag = this.groupDrag(sel, world, screen, host);
        return;
      }
      if (!sel.includes(hit.roomId)) host.select([hit.roomId]);
      const room = host.floor.rooms.find((r) => r.id === hit.roomId);
      const anchor = room ? roomLabelAnchor(room, host.vp.scale) : world;
      this.drag = { kind: "label", roomId: hit.roomId, startScreen: screen, moved: false, offset: sub(anchor, world) };
      return;
    }
    const id = memberId(hit);
    if (hit && id) {
      let ids = sel;
      if (ev.shiftKey) {
        if (sel.includes(id)) {
          host.select(sel.filter((s) => s !== id));
          return;
        }
        ids = [...sel, id];
        host.select(ids);
      } else if (!sel.includes(id)) {
        ids = [id];
        host.select(ids);
      }
      if (hit.kind === "device" && ids.length === 1) {
        const pl = host.project.placements[hit.ieee];
        this.drag = { kind: "device", ieee: hit.ieee, startScreen: screen, moved: false, offset: sub(world, pl) };
        return;
      }
      this.drag = this.groupDrag(ids, world, screen, host, hit.kind === "device" && !ev.shiftKey ? hit.ieee : null);
      return;
    }
    this.drag = { kind: "marquee", start: world, startScreen: screen, current: world, additive: ev.shiftKey };
  }
```

(If plan 01 changed how the single-device drag snaps — e.g. its `move`/`up` branches — leave those branches as plan 01 left them; only the entry condition above changes.)

In `move`, replace the `d.kind === "move"` branch:

```ts
    if (d.kind === "move") {
      host.setPreview(moveSelection(host.project, host.floor.id, d.ids, this.groupDelta(d, world, ev.shiftKey, host)));
    } else if (d.kind === "vertex") {
```

In `up`, replace the not-moved block:

```ts
    if (!d.moved) {
      if (d.kind === "device") host.emit("zfp-device-click", { ieee: d.ieee });
      else if (d.kind === "move" && d.ieee) host.emit("zfp-device-click", { ieee: d.ieee });
      else if (d.kind === "opening" && !host.selection.includes(d.wallId)) host.select([d.wallId]);
      return;
    }
```

and the moved `d.kind === "move"` branch:

```ts
    if (d.kind === "move") {
      const delta = this.groupDelta(d, world, ev.shiftKey, host);
      if (delta.x || delta.y) host.commit((p) => moveSelection(p, host.floor.id, d.ids, delta));
    } else if (d.kind === "vertex") {
```

In `key`, the Delete branch uses `splitSelection`:

```ts
    if ((ev.key === "Delete" || ev.key === "Backspace") && sel.length) {
      const { geom, devices } = splitSelection(sel);
      host.commit((p) => {
        let next = removeItems(p, host.floor.id, geom);
        for (const ieee of devices) next = unplaceDevice(next, ieee);
        return next;
      });
      host.select([]);
      return true;
    }
```

and the Arrow branch becomes:

```ts
    if (ev.key.startsWith("Arrow") && sel.length) {
      const step = host.gridSize * (ev.shiftKey ? 10 : 1);
      const delta = {
        x: ev.key === "ArrowLeft" ? -step : ev.key === "ArrowRight" ? step : 0,
        y: ev.key === "ArrowUp" ? -step : ev.key === "ArrowDown" ? step : 0,
      };
      host.commit((p) => moveSelection(p, host.floor.id, sel, delta));
      return true;
    }
```

(If plan 01 or 04 changed `step` or the Delete body, keep their logic and only swap the device/geometry split for `splitSelection` / the per-device loop for `moveSelection`.)

`frontend/src/canvas/zfp-canvas.ts`: add `shapeEditTarget` to the `./tools` import. In `hitTest`, replace the two `for` loops over selected walls/rooms (lines ~639-651) with:

```ts
    const shape = shapeEditTarget(f, this.selection);
    if (shape?.kind === "wall") {
      for (const end of ["a", "b"] as const) {
        if (dist(toScreen(this._vp, shape.wall[end]), s) <= handleTol) {
          return { kind: "vertex", ref: { kind: "wall", id: shape.wall.id, end }, pt: shape.wall[end] };
        }
      }
    } else if (shape?.kind === "room") {
      const i = shape.room.points.findIndex((p) => dist(toScreen(this._vp, p), s) <= handleTol);
      if (i >= 0) return { kind: "vertex", ref: { kind: "room", id: shape.room.id, index: i }, pt: shape.room.points[i] };
    }
```

Replace `selectedCurveRefs`:

```ts
  /** ◆ curve handles: every edge of the lone selected room, or the lone selected wall unless it has doors. */
  private selectedCurveRefs(f: Floor): CurveRef[] {
    const shape = shapeEditTarget(f, this.selection);
    if (shape?.kind === "wall") return shape.wall.openings?.length ? [] : [{ kind: "wall", id: shape.wall.id }];
    if (shape?.kind === "room") return shape.room.points.map((_, edge): CurveRef => ({ kind: "room", id: shape.room.id, edge }));
    return [];
  }
```

In `renderSelectionHandles`, replace the three lines building `pts`:

```ts
    const shape = shapeEditTarget(f, this.selection);
    const pts: Pt[] = shape?.kind === "wall" ? [shape.wall.a, shape.wall.b] : shape?.kind === "room" ? shape.room.points : [];
```

- [ ] **Step 4: Run, expect PASS**

Run: `cd frontend && npx vitest run test/group-move.test.ts` → pass. Then `npm run typecheck && npm test` (existing select/door/curve tests still pass; their fake hosts already carry `snapGrid` if plan 01 landed).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/test/group-move.test.ts
git commit -m "feat(editor): drag any member to move the whole selection

Vertex and curve handles only for a lone wall or room, so presses near
a wall end in a multi-selection move the group.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Selection rotate handle (replaces the item grip)

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`Hit` union line ~71; `Drag` "rotate" variant line ~264; delete `rotationToward` ~196-201; `SelectTool.down/move/up/overlay`; new exports)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (imports lines 18, 22, 38-50; `hitTest` top ~610-618 and item-grip loop ~667-670; `renderSelectionHandles` grips ~1258-1265 and return ~1281; new `rotateKnob()`)
- Modify: `frontend/src/items.ts` (delete `itemRotateHandle`, lines 40-45)
- Modify: `frontend/src/i18n.ts` (`hint.select` en line 14, es line 291)
- Modify: `frontend/test/items.test.ts` (drop `itemRotateHandle` import and its `describe`, lines 2 and 151-159)
- Modify: `frontend/test/door-tool.test.ts` (delete the test "SelectTool rotate grip snaps to 15 degrees", lines 184-196)
- Test: `frontend/test/rotate-tool.test.ts` (new)

**Interfaces:**
- Consumes: `rotateSelection`, `selectionBounds`, `rotatableSelection` (Task 1); `bboxCenter`, `type BBox` (geometry.ts).
- Produces:
  - `Hit` gains `{ kind: "selrotate" }`; `{ kind: "rotate"; id: string }` is removed
  - `ROTATE_HANDLE_PX = 28`
  - `selectionRotateHandle(box: BBox, toScreen: (p: Pt) => Pt): { base: Pt; knob: Pt }` (screen coords)
  - `pointerAngle(center: Pt, p: Pt): number` (degrees, clockwise on screen, 0 = +x)
  - `turnAngle(center: Pt, from: number, world: Pt, free: boolean): number`
  - `Drag` "rotate" becomes `{ kind: "rotate"; ids: string[]; center: Pt; from: number; deg: number; current: Pt; startScreen: Pt; moved: boolean }`
  - removed: `itemRotateHandle` (items.ts), `rotationToward` (tools.ts)

- [ ] **Step 1: Write the failing tests**

Create `frontend/test/rotate-tool.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  pointerAngle,
  ROTATE_HANDLE_PX,
  SelectTool,
  selectionRotateHandle,
  turnAngle,
  type Hit,
  type ToolHost,
} from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addWalls, createProject, DEVICE_PREFIX, placeDevice } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;

function fakeHost(project: Project, floorId: string, selection: string[], hit: Hit | null) {
  const state = { project, selection, preview: null as Project | null, commits: 0 };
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
    wallMaterial: "drywall",
    wallThickness: 0.15,
    itemType: "sofa",
    gridSize: 0.1,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    snapGrid: (pt) => pt, // plan 01
    hitTest: () => hit,
    commit: (fn) => {
      const next = fn(state.project);
      if (next !== state.project) state.commits++;
      state.project = next;
    },
    select: (ids) => {
      state.selection = ids;
    },
    setPreview: (pr) => {
      state.preview = pr;
    },
    redraw: () => {},
    emit: () => {},
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt, shiftKey = false) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey }) as PointerEvent;
const ROT: Hit = { kind: "selrotate" };

function withWall() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const w = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
  return { project: w.project, floorId, wallId: w.ids[0] };
}

describe("selection rotate handle geometry", () => {
  it("puts the knob ROTATE_HANDLE_PX above the top-center of the box", () => {
    const h = selectionRotateHandle({ minX: 0, minY: 0, maxX: 2, maxY: 1 }, (pt) => p(pt.x * SCALE, pt.y * SCALE));
    expect(h.base).toEqual(p(50, 0));
    expect(h.knob).toEqual(p(50, -ROTATE_HANDLE_PX));
    expect(ROTATE_HANDLE_PX).toBe(28);
  });

  it("measures turns clockwise on screen, wrapped and snapped to 15°", () => {
    const c = p(0, 0);
    expect(pointerAngle(c, p(0, 1))).toBeCloseTo(90);
    expect(turnAngle(c, 0, p(0, 1), false)).toBe(90);
    expect(turnAngle(c, 0, p(0, -1), false)).toBe(-90);
    expect(turnAngle(c, 90, p(1, 0), false)).toBe(-90);
    expect(turnAngle(c, -90, p(-1, 0.01), false)).toBe(-90);
    expect(turnAngle(c, 0, p(1, 0.12), false)).toBe(0);
    expect(turnAngle(c, 0, p(1, 0.12), true)).toBeCloseTo((Math.atan2(0.12, 1) * 180) / Math.PI);
  });
});

describe("SelectTool rotate handle", () => {
  it("turns the selection about its box center in 15° steps, previewing, one commit", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1)), host);
    tool.move(ev(p(2, 0.1)), host);
    expect(state.preview!.floors[0].walls[0]).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    tool.up(ev(p(2, 0.1)), host);
    expect(state.project.floors[0].walls[0]).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    expect(state.preview).toBeNull();
    expect(state.commits).toBe(1);
    expect(state.selection).toEqual([wallId]);
  });

  it("turns freely with Shift", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1), true), host);
    tool.move(ev(p(2, 0.1), true), host);
    tool.up(ev(p(2, 0.1), true), host);
    const deg = 90 + (Math.atan2(0.1, 1) * 180) / Math.PI;
    const r = (deg * Math.PI) / 180;
    const a = state.project.floors[0].walls[0].a;
    expect(a.x).toBeCloseTo(1 - Math.cos(r));
    expect(a.y).toBeCloseTo(-Math.sin(r));
  });

  it("commits nothing for a tap on the handle", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1)), host);
    tool.up(ev(p(1, -1)), host);
    expect(state.commits).toBe(0);
  });

  it("turns a lone item about its own center", () => {
    const { project, floorId } = withWall();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2, 2), "Chair");
    const { host, state } = fakeHost(p1, floorId, [id], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(2, 1)), host);
    tool.move(ev(p(3, 2.1)), host);
    tool.up(ev(p(3, 2.1)), host);
    expect(state.project.floors[0].items![0]).toMatchObject({ x: 2, y: 2, rotation: 90 });
  });

  it("carries selected devices with the geometry", () => {
    const { project, floorId, wallId } = withWall();
    const q = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(q, floorId, [wallId, DEVICE_PREFIX + "0x1"], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -0.5)), host);
    tool.move(ev(p(2.5, 0.5)), host);
    tool.up(ev(p(2.5, 0.5)), host);
    expect(state.project.floors[0].walls[0]).toMatchObject({ a: p(1.5, -0.5), b: p(1.5, 1.5) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 0.5, y: 0.5 });
    expect(state.commits).toBe(1);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/rotate-tool.test.ts`
Expected: FAIL — `selectionRotateHandle` / `turnAngle` / `pointerAngle` not exported; typecheck of the file also rejects `{ kind: "selrotate" }` as a `Hit`.

- [ ] **Step 3: Implement**

`frontend/src/canvas/tools.ts`:

- Imports: add `bboxCenter` and `type BBox` to the `"../geometry"` import; add `rotateSelection` and `selectionBounds` to the `"../project/ops"` import; remove `updateItem` and the `Item` type import if no longer used (after this task they are not).
- `Hit` union: replace `| { kind: "rotate"; id: string }` with `| { kind: "selrotate" }`.
- Delete `rotationToward` (the "Rotation (degrees, clockwise, 0 = handle straight up)…" helper).
- Add after `ridgeHandle`/`aimRidge` helpers:

```ts
/** Screen px between the selection's bounding box and its rotate knob. */
export const ROTATE_HANDLE_PX = 28;

/** Screen positions of the selection rotate handle: `base` at the box's top-center, `knob` above it. */
export function selectionRotateHandle(box: BBox, toScreen: (p: Pt) => Pt): { base: Pt; knob: Pt } {
  const base = toScreen({ x: (box.minX + box.maxX) / 2, y: box.minY });
  return { base, knob: { x: base.x, y: base.y - ROTATE_HANDLE_PX } };
}

/** Direction from `center` to `p`, degrees clockwise on screen (y down), 0 = +x. */
export const pointerAngle = (center: Pt, p: Pt): number => (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;

/** Degrees the pointer has turned around `center` since it pressed at angle `from`, wrapped to
 * (-180, 180] and snapped to 15° unless `free`. */
export function turnAngle(center: Pt, from: number, world: Pt, free: boolean): number {
  const raw = pointerAngle(center, world) - from;
  const wrapped = raw - 360 * Math.ceil((raw - 180) / 360);
  return free ? wrapped : Math.round(wrapped / 15) * 15;
}
```

- `Drag` union: replace `| { kind: "rotate"; id: string; startScreen: Pt; moved: boolean }` with:

```ts
  | { kind: "rotate"; ids: string[]; center: Pt; from: number; deg: number; current: Pt; startScreen: Pt; moved: boolean }
```

- `SelectTool.down`: replace the `hit?.kind === "rotate"` branch with (place it first, before the `vertex` branch):

```ts
    if (hit?.kind === "selrotate") {
      const box = selectionBounds(host.project, host.floor, sel);
      if (!box) return;
      const center = bboxCenter(box);
      this.drag = { kind: "rotate", ids: sel, center, from: pointerAngle(center, world), deg: 0, current: world, startScreen: screen, moved: false };
      return;
    }
```

- `SelectTool.move`: replace the `d.kind === "rotate"` branch:

```ts
    } else if (d.kind === "rotate") {
      d.current = world;
      d.deg = turnAngle(d.center, d.from, world, ev.shiftKey);
      host.setPreview(rotateSelection(host.project, host.floor.id, d.ids, d.center, d.deg));
    } else if (d.kind === "curve") {
```

- `SelectTool.up`: replace the `d.kind === "rotate"` block:

```ts
    if (d.kind === "rotate") {
      const deg = turnAngle(d.center, d.from, world, ev.shiftKey);
      if (deg) host.commit((p) => rotateSelection(p, host.floor.id, d.ids, d.center, deg));
      return;
    }
```

- `SelectTool.overlay`: before `if (d?.kind === "vertex") …` add the angle readout:

```ts
    if (d?.kind === "rotate" && d.moved) {
      const c = host.toScreen(d.center);
      const m = host.toScreen(d.current);
      return svg`<line class="rubber" x1=${c.x} y1=${c.y} x2=${m.x} y2=${m.y}></line>
        <circle class="chain-pt" cx=${c.x} cy=${c.y} r="4"></circle>
        ${dimLabel(host, d.current, d.current, `${Math.round(d.deg * 10) / 10}°`)}`;
    }
```

`frontend/src/items.ts`: delete `itemRotateHandle` (lines 40-45).

`frontend/src/canvas/zfp-canvas.ts`:

- Line 18: `import { ITEM_CATALOG, itemCorners } from "../items";`
- Line 22: add `rotatableSelection, selectionBounds` to the `"../project/ops"` import.
- `./tools` import: add `selectionRotateHandle`.
- New private method next to `doorHandlesShown`:

```ts
  /** Screen geometry of the selection's rotate handle, or null when it isn't shown. */
  private rotateKnob(): { base: Pt; knob: Pt } | null {
    const f = this.floor;
    if (!f || !this.doorHandlesShown || !rotatableSelection(this.shown, f, this.selection)) return null;
    const box = selectionBounds(this.shown, f, this.selection);
    return box ? selectionRotateHandle(box, (p) => toScreen(this._vp, p)) : null;
  }
```

- `hitTest`: right after `const w = toWorld(this._vp, s);` (before the device loop, so a device under the knob doesn't steal it):

```ts
    const knob = includeGeometry ? this.rotateKnob() : null;
    if (knob && dist(knob.knob, s) <= 8) return { kind: "selrotate" };
```

  and delete the item-grip loop (`for (const it of f.items ?? []) { if (!this.selection.includes(it.id)) continue; if (dist(toScreen(this._vp, itemRotateHandle(…` → `return { kind: "rotate", id: it.id }`).

- `renderSelectionHandles`: replace the `grips` constant with:

```ts
    const knob = this.rotateKnob();
    const rotate = knob
      ? svg`<line class="rotate-stem" x1=${knob.base.x} y1=${knob.base.y} x2=${knob.knob.x} y2=${knob.knob.y}></line>
          <circle class="handle rotate" cx=${knob.knob.x} cy=${knob.knob.y} r="7"></circle>`
      : nothing;
```

  and the return with `return svg`${doors}${diamonds}${vertexHandles}${rotate}${ridges}`;` (keep any extra parts earlier plans appended). The existing `.handle.rotate` and `.rotate-stem` styles stay.

`frontend/src/i18n.ts` — append a segment to `hint.select` (keep whatever plans 01/04 put before it):
- en: `… · drag the ○ above the selection to rotate it (Shift = free)`
- es: `… · arrastra el ○ sobre la selección para girarla (Shift = libre)` (same neutral "arrastra" form the existing es hint uses).

`frontend/test/items.test.ts`: line 2 becomes `import { ITEM_CATALOG, isItemType, itemCorners } from "../src/items";`; delete the whole `describe("itemRotateHandle", …)` block.

`frontend/test/door-tool.test.ts`: delete the `it("SelectTool rotate grip snaps to 15 degrees", …)` test (now covered by "turns a lone item about its own center").

- [ ] **Step 4: Run, expect PASS**

Run: `cd frontend && npx vitest run test/rotate-tool.test.ts test/items.test.ts test/door-tool.test.ts` → pass. Then `npm run typecheck && npm test`; `grep -rn "itemRotateHandle\|rotationToward\|kind: \"rotate\"" frontend/src frontend/test` returns nothing.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/items.ts frontend/src/i18n.ts frontend/test/rotate-tool.test.ts frontend/test/items.test.ts frontend/test/door-tool.test.ts
git commit -m "feat(editor): rotate any selection with one handle

Replaces the furniture-only rotate grip; rooms, walls, labels and
devices turn together around the selection's center, 15° steps.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Inspector "Selection" row with ↺ 90° / ↻ 90°

**Files:**
- Modify: `frontend/src/panel/panes.ts` (`PaneContext` ~line 43-87; `renderInspector` ~142-239; ops import line 10)
- Modify: `frontend/src/panel/zfp-panel.ts` (ops import lines 12-39; `paneContext()` ~1095-1146)
- Modify: `frontend/src/i18n.ts` (en `inspector.*` block ~line 135, es block ~line 406)
- Test: `frontend/test/selection-ops.test.ts` (extend)

**Interfaces:**
- Consumes: `rotatableSelection`, `rotateSelectionInPlace` (Task 1).
- Produces: `PaneContext.rotateSelection(deg: number): void`; i18n keys `inspector.selection`, `inspector.rotate_ccw`, `inspector.rotate_cw`.

- [ ] **Step 1: Write the failing test**

The row itself is Lit markup (the test environment is `node`, panes aren't rendered in tests); the behavior behind both buttons is `rotateSelectionInPlace` on the current selection, already covered in Task 1. Add a test pinning the buttons' contract — mixed selections turn as one rigid body and a ↺ undoes a ↻ — and the i18n keys. Add `import { translator } from "../src/i18n";` to the imports at the top of `frontend/test/selection-ops.test.ts`, then append:

```ts
describe("inspector quarter turns", () => {
  it("↻ then ↺ restores a mixed selection of walls, items and devices", () => {
    const { project, floorId, wallId } = fixture();
    const a = addItem(project, floorId, "sofa", p(1, 2), "Sofa");
    const ids = [wallId, a.id, dev("0x1")];
    const cw = rotateSelectionInPlace(a.project, floorId, ids, 90);
    expect(cw).not.toBe(a.project);
    expect(floorOf(cw, floorId).items![0].rotation).toBe(90);
    const back = rotateSelectionInPlace(cw, floorId, ids, -90);
    expect(floorOf(back, floorId).walls).toEqual(floorOf(a.project, floorId).walls);
    expect(floorOf(back, floorId).items).toEqual(floorOf(a.project, floorId).items);
    expect(back.placements["0x1"]).toEqual(a.project.placements["0x1"]);
  });

  it("has English and Spanish labels", () => {
    for (const lang of ["en", "es"]) {
      const t = translator(lang);
      for (const key of ["inspector.selection", "inspector.rotate_ccw", "inspector.rotate_cw"] as const) {
        expect(t(key)).not.toBe(key);
      }
    }
    expect(translator("es")("inspector.selection")).toBe("Selección");
  });
});
```

(`translator(language)` falls back to English for missing Spanish keys, hence the explicit Spanish assertion. Box center for the quarter turn is `(1.5, 1.5)` (wall `(0,0)`-`(2,0)`, sofa corners to `y = 2.45`, device `(3,3)`), half-integers, so the round trip is exact.)

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/selection-ops.test.ts`
Expected: FAIL in "has English and Spanish labels" — `t("inspector.selection")` returns the key (and typecheck flags the unknown `I18nKey`). The round-trip test passes already (it pins Task 1 behavior the buttons rely on).

- [ ] **Step 3: Implement**

`frontend/src/i18n.ts`, en block after `"inspector.attenuation"`:

```ts
  "inspector.selection": "Selection",
  "inspector.rotate_ccw": "Rotate 90° counter-clockwise",
  "inspector.rotate_cw": "Rotate 90° clockwise",
```

es block after `"inspector.attenuation"`:

```ts
  "inspector.selection": "Selección",
  "inspector.rotate_ccw": "Girar 90° a la izquierda",
  "inspector.rotate_cw": "Girar 90° a la derecha",
```

`frontend/src/panel/panes.ts`:

- line 10: `import { BUILDING_COLORS, floorsOf, MIN_OPENING_WIDTH, rotatableSelection } from "../project/ops";`
- `PaneContext`, after `editItem`:

```ts
  /** turn the selection about its bounding-box center (one undo step); degrees, clockwise */
  rotateSelection(deg: number): void;
```

- `renderInspector`, just before `return html`${parts}`;`:

```ts
  if (ctx.canEdit && rotatableSelection(project, floor, selection)) {
    parts.unshift(html`<section class="tight">
      <div class="kv selection-row"><span>${t("inspector.selection")}</span>
        <span class="btn-row">
          <button class="btn small" title=${t("inspector.rotate_ccw")} aria-label=${t("inspector.rotate_ccw")}
            @click=${() => ctx.rotateSelection(-90)}>↺ 90°</button>
          <button class="btn small" title=${t("inspector.rotate_cw")} aria-label=${t("inspector.rotate_cw")}
            @click=${() => ctx.rotateSelection(90)}>↻ 90°</button>
        </span></div>
    </section>`);
  }
```

`frontend/src/panel/pane-styles.ts`, after the `.kv b` rule:

```css
  .kv.selection-row {
    align-items: center;
  }
```

`frontend/src/panel/zfp-panel.ts`: add `rotateSelectionInPlace` to the `"../project/ops"` import, and in `paneContext()` after `editItem`:

```ts
      rotateSelection: (deg) => this.edit((p) => rotateSelectionInPlace(p, fid, this._selection, deg)),
```

- [ ] **Step 4: Run, expect PASS**

Run: `cd frontend && npx vitest run test/selection-ops.test.ts` → pass. Then `npm run typecheck && npm test`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/panes.ts frontend/src/panel/pane-styles.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts frontend/test/selection-ops.test.ts
git commit -m "feat(editor): quarter-turn buttons for the selection in the inspector

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Manual verification

No code. In the dev panel (Edit mode, Select tool), both locales:

- [ ] Draw an L of two walls plus a room, a sofa, a text label (plan 04) and place two devices. Marquee everything. Press on a wall **near its end**: the whole selection moves (no vertex drag), grid-snapped; Shift moves freely. One Ctrl+Z restores all of it.
- [ ] Same multi-selection, press on a selected device: everything moves together. A plain tap on that device (no drag) opens its details.
- [ ] Press the name label of a selected room within the multi-selection: the group moves.
- [ ] Shift-click a selected wall: it leaves the selection and nothing moves. Shift-click an unselected device: it joins and you can keep dragging the whole group; a Shift-tap keeps the multi-selection.
- [ ] Select one wall: its end squares and ◆ appear and work. Select two walls: no squares or ◆; dragging near an end moves both.
- [ ] Any selection with geometry shows a small circle 28 px above the top-center of the selection box with a thin stem. A single device alone shows none; two devices show it.
- [ ] Drag the circle: the selection turns around the box center in 15° steps with a degree readout at the cursor and a line from the center; Shift turns freely. Walls attached to a rotated wall's ends (not selected) stay attached; doors stay at their positions along their walls; a sloped roof's ridge arrow turns with the room; skylights, room label and curved edges turn too. One Ctrl+Z undoes it.
- [ ] A lone furniture piece turns about its own center via the same circle; the old per-item grip is gone; the inspector's Rotation field matches.
- [ ] Inspector shows "Selection / Selección" with "↺ 90°" and "↻ 90°" for any rotatable selection; each click is one undo step; ↻ then ↺ returns everything to where it was; grid-aligned walls stay on the grid after a quarter turn.
- [ ] The Select hint mentions rotating with the ○ in English and Spanish.
- [ ] View mode: no rotate circle, presses behave as before.
