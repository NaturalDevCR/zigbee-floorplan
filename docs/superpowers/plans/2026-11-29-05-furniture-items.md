# Furniture Items Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user place furniture (chair, table, sofa, bed, firepit, generic) on a floor, move/rotate/delete it, and edit its size and name.

**Architecture:** New `Item` type stored in an optional `Floor.items` array. A catalog module (`items.ts`, parallel to `materials.ts`) holds per-type defaults and icons. Items reuse the existing selection model (their ids go in `selection` like walls/rooms), the existing `moveItems`/`removeItems` ops (extended to touch `items`), and the existing Select-tool "move" drag. New pieces: an `ItemTool` (click-to-place, type chosen in the panel via a new `ToolHost.itemType`), a rotate handle (new `Drag` kind), `renderItems`, and an inspector section.

**Tech Stack:** TypeScript, Lit, `@mdi/js` icons, Vitest.

## Global Constraints

- `Floor.items` is **optional** (`items?: Item[]`, absent = no items). This deliberately deviates from the spec's `items: Item[]` so the many existing `Floor` object literals (test helpers in `frontend/test/rf.test.ts`, `frontend/dev/fixture.ts`, `addFloor`) keep compiling untouched. Every reader uses `f.items ?? []`.
- `normalizeProject` validates every `Item` field (type in catalog, finite numbers, width/depth ≥ 0.1).
- Items have no RF effect.
- Render items below devices and labels, above rooms.

---

### Task 1: `Item` type, catalog, normalization, and ops

**Files:**
- Modify: `frontend/src/types.ts`
- Create: `frontend/src/items.ts`
- Modify: `frontend/src/project/ops.ts` (`normFloor`, new `addItem`/`updateItem`, extend `moveItems`/`removeItems`)
- Test: `frontend/test/items.test.ts` (new)

**Interfaces:**
- Produces:
  - `type ItemType = "chair" | "table" | "sofa" | "bed" | "firepit" | "generic"`
  - `interface Item { id: string; type: ItemType; name: string; x: number; y: number; width: number; depth: number; rotation: number }`
  - `ITEM_CATALOG: Record<ItemType, { width: number; depth: number; icon: string }>`, `ITEM_TYPES: ItemType[]`, `isItemType(v: unknown): v is ItemType`
  - `itemCorners(item: Item): Pt[]` (4 world-space corners, clockwise from top-left in item frame)
  - `addItem(p: Project, floorId: string, type: ItemType, at: Pt, name: string): { project: Project; id: string }`
  - `updateItem(p: Project, floorId: string, id: string, patch: Partial<Omit<Item, "id">>): Project`

- [ ] **Step 1: Write the failing tests**

Create `frontend/test/items.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { ITEM_CATALOG, isItemType, itemCorners } from "../src/items";
import {
  addBuilding,
  addFloor,
  addItem,
  createProject,
  moveItems,
  normalizeProject,
  removeItems,
  updateItem,
} from "../src/project/ops";

const p = (x: number, y: number) => ({ x, y });

function withFloor() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  return { project, floorId };
}

describe("item catalog", () => {
  it("recognizes catalog types only", () => {
    expect(isItemType("chair")).toBe(true);
    expect(isItemType("spaceship")).toBe(false);
  });

  it("computes rotated corners", () => {
    const item = { id: "i", type: "table" as const, name: "T", x: 0, y: 0, width: 2, depth: 1, rotation: 90 };
    const c = itemCorners(item).map((pt) => ({ x: Math.round(pt.x * 1e6) / 1e6, y: Math.round(pt.y * 1e6) / 1e6 }));
    expect(c).toEqual([p(0.5, -1), p(0.5, 1), p(-0.5, 1), p(-0.5, -1)]);
  });
});

describe("item ops", () => {
  it("adds an item with catalog default size", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "sofa", p(3, 4), "Sofa");
    expect(p1.floors[0].items).toEqual([
      { id, type: "sofa", name: "Sofa", x: 3, y: 4, width: ITEM_CATALOG.sofa.width, depth: ITEM_CATALOG.sofa.depth, rotation: 0 },
    ]);
  });

  it("updates, moves and removes items", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "chair", p(0, 0), "Chair");
    const p2 = updateItem(p1, floorId, id, { rotation: 45, width: 0.6 });
    expect(p2.floors[0].items![0]).toMatchObject({ rotation: 45, width: 0.6 });
    const p3 = moveItems(p2, floorId, [id], p(1, 2));
    expect(p3.floors[0].items![0]).toMatchObject({ x: 1, y: 2 });
    const p4 = removeItems(p3, floorId, [id]);
    expect(p4.floors[0].items).toEqual([]);
  });

  it("round-trips items and drops invalid ones in normalizeProject", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "bed", p(1, 1), "Bed");
    const raw = JSON.parse(JSON.stringify(p1));
    raw.floors[0].items.push({ id: "bad", type: "spaceship", name: "x", x: 0, y: 0, width: 1, depth: 1, rotation: 0 });
    raw.floors[0].items.push({ id: "bad2", type: "chair", name: "x", x: "nope", y: 0, width: 1, depth: 1, rotation: 0 });
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].items?.map((i) => i.id)).toEqual([id]);
  });

  it("leaves items absent for floors saved before items existed", () => {
    const { project } = withFloor();
    const normalized = normalizeProject(JSON.parse(JSON.stringify(project)));
    expect(normalized.floors[0].items).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd frontend && npx vitest run test/items.test.ts`
Expected: FAIL — cannot resolve `../src/items`

- [ ] **Step 3: Add the types**

In `frontend/src/types.ts`, add after `Room`:

```ts
export type ItemType = "chair" | "table" | "sofa" | "bed" | "firepit" | "generic";

/** A piece of furniture: an oriented rectangle centered on (x, y). */
export interface Item {
  id: string;
  type: ItemType;
  name: string;
  x: number;
  y: number;
  /** meters, along the item's own x axis */
  width: number;
  /** meters, along the item's own y axis */
  depth: number;
  /** degrees, clockwise (SVG convention) */
  rotation: number;
}
```

And add to `Floor` (after `ghostFloorId` if plan 03 already landed, else after `background`):

```ts
  items?: Item[];
```

- [ ] **Step 4: Create the catalog**

First confirm the icon names exist: `cd frontend && grep -o "mdiChairRolling\|mdiTableFurniture\|mdiSofaOutline\|mdiBedOutline\|mdiCampfire\|mdiCubeOutline" node_modules/@mdi/js/mdi.d.ts | sort -u` — all six must print. If one is missing, pick the closest `mdi*` name that exists (e.g. `mdiBed` instead of `mdiBedOutline`) and use it consistently below.

Create `frontend/src/items.ts`:

```ts
import { mdiBedOutline, mdiCampfire, mdiChairRolling, mdiCubeOutline, mdiSofaOutline, mdiTableFurniture } from "@mdi/js";
import type { Item, ItemType, Pt } from "./types";

export interface ItemDef {
  width: number;
  depth: number;
  icon: string;
}

export const ITEM_CATALOG: Record<ItemType, ItemDef> = {
  chair: { width: 0.5, depth: 0.5, icon: mdiChairRolling },
  table: { width: 1.2, depth: 0.8, icon: mdiTableFurniture },
  sofa: { width: 2, depth: 0.9, icon: mdiSofaOutline },
  bed: { width: 1.4, depth: 2, icon: mdiBedOutline },
  firepit: { width: 0.8, depth: 0.8, icon: mdiCampfire },
  generic: { width: 1, depth: 1, icon: mdiCubeOutline },
};

export const ITEM_TYPES = Object.keys(ITEM_CATALOG) as ItemType[];

export function isItemType(v: unknown): v is ItemType {
  return typeof v === "string" && v in ITEM_CATALOG;
}

/** World-space corners: top-left, top-right, bottom-right, bottom-left in the item's own frame. */
export function itemCorners(item: Item): Pt[] {
  const r = (item.rotation * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const hw = item.width / 2;
  const hd = item.depth / 2;
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([lx, ly]) => ({ x: item.x + lx * cos - ly * sin, y: item.y + lx * sin + ly * cos }));
}
```

Check the corner test by hand: rotation 90 → cos 0, sin 1; corner (-1,-0.5) → x = 0 - (-0.5)(1) = 0.5, y = -1·1 + (-0.5)·0 = -1. ✓ matches `p(0.5, -1)`.

- [ ] **Step 5: Add ops and normalization**

In `frontend/src/project/ops.ts`, add `Item, ItemType` to the `import type` block and `import { ITEM_CATALOG, isItemType } from "../items";` at the top.

After `updateRoom`:

```ts
export function addItem(p: Project, floorId: string, type: ItemType, at: Pt, name: string): { project: Project; id: string } {
  const def = ITEM_CATALOG[type];
  const item: Item = { id: newId(), type, name, x: at.x, y: at.y, width: def.width, depth: def.depth, rotation: 0 };
  return { project: mapFloor(p, floorId, (f) => ({ ...f, items: [...(f.items ?? []), item] })), id: item.id };
}

export function updateItem(p: Project, floorId: string, id: string, patch: Partial<Omit<Item, "id">>): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    items: (f.items ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)),
  }));
}
```

In `removeItems`, add an `items` line (keep the key absent when the floor never had items, so old floors stay byte-identical):

```ts
export function removeItems(p: Project, floorId: string, ids: string[]): Project {
  const set = new Set(ids);
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.filter((w) => !set.has(w.id)),
    rooms: f.rooms.filter((r) => !set.has(r.id)),
    ...(f.items ? { items: f.items.filter((it) => !set.has(it.id)) } : {}),
  }));
}
```

In `moveItems`, add after the `rooms:` entry inside the returned object:

```ts
      ...(f.items ? { items: f.items.map((it) => (set.has(it.id) ? { ...it, x: it.x + delta.x, y: it.y + delta.y } : it)) } : {}),
```

In `duplicateFloor` (around line 157-172, it remaps wall/room ids with `newId()`), add the same for items so duplicates don't share ids:

```ts
    ...(src.items ? { items: src.items.map((it) => ({ ...it, id: newId() })) } : {}),
```

Add a normalizer above `normFloor`:

```ts
function normItem(raw: unknown): Item | null {
  const it = obj(raw);
  if (!isItemType(it.type)) return null;
  const x = num(it.x, NaN);
  const y = num(it.y, NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const def = ITEM_CATALOG[it.type];
  return {
    id: str(it.id, newId()),
    type: it.type,
    name: typeof it.name === "string" ? it.name : "",
    x,
    y,
    width: Math.max(0.1, num(it.width, def.width)),
    depth: Math.max(0.1, num(it.depth, def.depth)),
    rotation: num(it.rotation, 0),
  };
}
```

In `normFloor`, after the background lines:

```ts
  if (Array.isArray(f.items)) floor.items = f.items.map(normItem).filter((it): it is Item => !!it);
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd frontend && npx vitest run test/items.test.ts && npx vitest run test/ops.test.ts`
Expected: PASS (items: 6 tests; ops: all existing still pass)

- [ ] **Step 7: Commit**

```bash
git add frontend/src/types.ts frontend/src/items.ts frontend/src/project/ops.ts frontend/test/items.test.ts
git commit -m "feat: add furniture Item type, catalog and ops"
```

---

### Task 2: Render items and make them selectable/movable

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`renderItems`, `hitTest`, render order, CSS)
- Modify: `frontend/src/canvas/tools.ts` (`Hit`, `SelectTool.down`, `marqueeSelect`)
- Modify: `frontend/src/panel/zfp-panel.ts` (selection `valid` set)

**Interfaces:**
- Consumes: `itemCorners`, `ITEM_CATALOG` (Task 1), `pointInPolygon` (existing)
- Produces: `Hit` gains `{ kind: "item"; id: string }`

- [ ] **Step 1: Add `renderItems`**

In `frontend/src/canvas/zfp-canvas.ts`, add after `renderRooms` (import `ITEM_CATALOG`, `itemCorners` from `"../items"`):

```ts
  private renderItems(f: Floor) {
    const items = f.items ?? [];
    if (!items.length) return nothing;
    const showText = this._vp.scale >= 14;
    return repeat(items, (it) => it.id, (it) => {
      const sel = this.selection.includes(it.id);
      const iconSize = Math.min(it.width, it.depth) * 0.6;
      return svg`<g class="item ${sel ? "selected" : ""}" transform=${`translate(${it.x} ${it.y}) rotate(${it.rotation})`}>
        <rect class="item-body" x=${-it.width / 2} y=${-it.depth / 2} width=${it.width} height=${it.depth} rx=${Math.min(it.width, it.depth) * 0.08}></rect>
        <svg class="item-icon" x=${-iconSize / 2} y=${-iconSize / 2} width=${iconSize} height=${iconSize} viewBox="0 0 24 24">
          <path d=${ITEM_CATALOG[it.type].icon} fill="currentColor"></path></svg>
        ${showText && it.name ? svg`<text class="item-name" y=${it.depth / 2 + 12 / this._vp.scale}
          font-size=${11 / this._vp.scale} text-anchor="middle">${it.name}</text>` : nothing}
      </g>`;
    });
  }
```

In the main template, right after `${this.renderRooms(l.floor)}` (and after `renderGhostFloor` if plan 03 landed), add `${this.renderItems(l.floor)}`. Items live in the world-space `<g>` (same group as rooms/walls, which uses world coordinates — confirm by checking that `renderRooms` emits raw world `points=`; it does), so no `toScreen` conversion is needed.

Add CSS next to `.room` / `.room.selected`:

```css
      .item-body {
        fill: color-mix(in srgb, var(--zfp-surface, #fff) 85%, transparent);
        stroke: currentColor;
        stroke-opacity: 0.55;
        vector-effect: non-scaling-stroke;
        stroke-width: 1.25;
      }
      .item.selected .item-body {
        stroke: var(--zfp-accent, #2563eb);
        stroke-opacity: 1;
        stroke-width: 2;
      }
      .item-icon {
        opacity: 0.6;
        pointer-events: none;
      }
      .item-name {
        fill: currentColor;
        opacity: 0.75;
        pointer-events: none;
      }
```

(Use whatever accent variable `.room.selected` already uses — `grep -n "\.room.selected" -A4 frontend/src/canvas/zfp-canvas.ts` — so items highlight identically.)

- [ ] **Step 2: Hit-test items**

In `frontend/src/canvas/tools.ts`, add to `Hit`: `| { kind: "item"; id: string }`.

In `frontend/src/canvas/zfp-canvas.ts`'s `hitTest`, right before the `let wallHit` line (after the label/opening checks if those plans landed), add — topmost item wins, so iterate in reverse draw order:

```ts
    const items = f.items ?? [];
    for (let i = items.length - 1; i >= 0; i--) {
      if (pointInPolygon(w, itemCorners(items[i]))) return { kind: "item", id: items[i].id };
    }
```

- [ ] **Step 3: Select and drag items with the existing "move" drag**

In `SelectTool.down`, change the wall/room branch condition to include items — they move through `moveItems` exactly like rooms:

```ts
    if (hit?.kind === "wall" || hit?.kind === "room" || hit?.kind === "item") {
```

(The body of that branch only uses `hit.id`, which all three kinds have.)

In `marqueeSelect` (around line 290-300, it already adds walls and rooms whose points are all inside the marquee), add:

```ts
  for (const it of host.floor.items ?? []) if (itemCorners(it).every(inside)) ids.add(it.id);
```

Import `itemCorners` from `"../items"` in `tools.ts`.

In `SelectTool.key`'s Ctrl/Cmd+D duplicate branch (line ~246, it duplicates selected walls), leave items out for now — duplication of items is not in the spec.

- [ ] **Step 4: Keep item ids in the panel's valid-selection set**

In `frontend/src/panel/zfp-panel.ts` (line ~284), add to the `valid` set:

```ts
      ...(getFloor(ctrl.project, this._floorId)?.items?.map((it) => it.id) ?? []),
```

- [ ] **Step 5: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts frontend/src/canvas/tools.ts frontend/src/panel/zfp-panel.ts
git commit -m "feat: render furniture items and select/move them"
```

---

### Task 3: Rotate handle

**Files:**
- Modify: `frontend/src/items.ts` (`itemRotateHandle`)
- Modify: `frontend/src/canvas/tools.ts` (`Hit`, `Drag`, `SelectTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest`, `renderSelectionHandles`)
- Test: `frontend/test/items.test.ts`

**Interfaces:**
- Produces: `itemRotateHandle(item: Item, scale: number): Pt` — world point 22 screen-px beyond the item's top edge, along its local −y axis. `Hit` gains `{ kind: "rotate"; id: string }`.

- [ ] **Step 1: Write the failing test**

Append to `frontend/test/items.test.ts` (import `itemRotateHandle`):

```ts
describe("itemRotateHandle", () => {
  it("sits beyond the top edge, following rotation", () => {
    const base = { id: "i", type: "chair" as const, name: "", x: 0, y: 0, width: 1, depth: 2, rotation: 0 };
    expect(itemRotateHandle(base, 40)).toEqual({ x: 0, y: -1 - 22 / 40 });
    const h = itemRotateHandle({ ...base, rotation: 90 }, 40);
    expect(h.x).toBeCloseTo(1 + 22 / 40);
    expect(h.y).toBeCloseTo(0);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `cd frontend && npx vitest run test/items.test.ts -t "itemRotateHandle"`
Expected: FAIL — not exported

- [ ] **Step 3: Implement**

In `frontend/src/items.ts`:

```ts
/** World position of the rotate grip: 22 screen px past the item's top edge. */
export function itemRotateHandle(item: Item, scale: number): Pt {
  const r = (item.rotation * Math.PI) / 180;
  const d = item.depth / 2 + 22 / scale;
  return { x: item.x + d * Math.sin(r), y: item.y - d * Math.cos(r) };
}
```

Check: rotation 0 → (0, −d) ✓; rotation 90 → (d, 0) ✓ (local −y axis rotated 90° clockwise points to +x).

- [ ] **Step 4: Run to verify it passes**

Run: `cd frontend && npx vitest run test/items.test.ts`
Expected: PASS

- [ ] **Step 5: Wire the handle into hit-test, drag and selection handles**

In `tools.ts`, add to `Hit`: `| { kind: "rotate"; id: string }`, and to `Drag`:

```ts
  | { kind: "rotate"; id: string; startScreen: Pt; moved: boolean }
```

In `zfp-canvas.ts` `hitTest`, inside the "selected handles" region (right after the room-vertex loop), add:

```ts
    for (const it of f.items ?? []) {
      if (!this.selection.includes(it.id)) continue;
      if (dist(toScreen(this._vp, itemRotateHandle(it, this._vp.scale)), s) <= handleTol) return { kind: "rotate", id: it.id };
    }
```

In `SelectTool.down`, before the wall/room/item branch:

```ts
    if (hit?.kind === "rotate") {
      this.drag = { kind: "rotate", id: hit.id, startScreen: screen, moved: false };
      return;
    }
```

Add a module-level helper in `tools.ts` (near `clampToPolygon` if plan 01 landed, else above `// ---------- select ----------`):

```ts
/** Rotation (degrees, clockwise, 0 = handle straight up) that points an item's top at `world`; Shift-free drags snap to 15°. */
function rotationToward(item: Item, world: Pt, free: boolean): number {
  const deg = (Math.atan2(world.x - item.x, -(world.y - item.y)) * 180) / Math.PI;
  const snapped = free ? deg : Math.round(deg / 15) * 15;
  return ((snapped % 360) + 360) % 360;
}
```

In `SelectTool.move`:

```ts
    } else if (d.kind === "rotate") {
      const it = host.floor.items?.find((x) => x.id === d.id);
      if (it) host.setPreview(updateItem(host.project, host.floor.id, d.id, { rotation: rotationToward(it, world, ev.shiftKey) }));
    }
```

In `SelectTool.up` (after the shared `const world = host.world(ev); host.setPreview(null);`):

```ts
    if (d.kind === "rotate") {
      const it = host.floor.items?.find((x) => x.id === d.id);
      if (it) host.commit((p) => updateItem(p, host.floor.id, d.id, { rotation: rotationToward(it, world, ev.shiftKey) }));
      return;
    }
```

Import `updateItem` from `../project/ops`, `Item` from `../types`, `itemRotateHandle` from `../items` where used.

In `zfp-canvas.ts` `renderSelectionHandles`, append (it currently returns `pts.map(...)` of vertex squares — change the final `return` to also emit rotate grips):

```ts
    const grips = (f.items ?? [])
      .filter((it) => this.selection.includes(it.id))
      .map((it) => {
        const top = toScreen(this._vp, itemRotateHandle(it, this._vp.scale));
        const edge = toScreen(this._vp, itemRotateHandle({ ...it, depth: it.depth }, Infinity));
        return svg`<line class="rotate-stem" x1=${edge.x} y1=${edge.y} x2=${top.x} y2=${top.y}></line>
          <circle class="handle rotate" cx=${top.x} cy=${top.y} r="6"></circle>`;
      });
```

and return `svg\`${vertexHandles}${grips}\`` where `vertexHandles` is the existing `pts.map(...)` result. (`itemRotateHandle(it, Infinity)` gives the top-edge midpoint because `22 / Infinity === 0`.)

CSS:

```css
      .rotate-stem {
        stroke: var(--zfp-accent, #2563eb);
        stroke-width: 1;
      }
```

- [ ] **Step 6: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/items.ts frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/test/items.test.ts
git commit -m "feat: rotate furniture items with a drag handle"
```

---

### Task 4: `ItemTool`, furniture palette, and inspector

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`ToolId`, `ToolHost.itemType`, `ItemTool`, `createTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`itemType` property, pass into `host()`)
- Modify: `frontend/src/panel/zfp-panel.ts` (state `_itemType`, palette, tool button)
- Modify: `frontend/src/panel/panes.ts` (`renderInspector` item section, `PaneContext.editItem`)
- Modify: `frontend/src/i18n.ts`

**Interfaces:**
- Consumes: `addItem`, `updateItem` (Task 1), `ITEM_CATALOG`, `ITEM_TYPES`
- Produces: `ToolId` gains `"item"`; `ToolHost` gains `readonly itemType: ItemType`

- [ ] **Step 1: `ItemTool`**

In `tools.ts`:

```ts
export type ToolId = "select" | "wall" | "room" | "calibrate" | "measure" | "pan" | "image" | "crop" | "door" | "item";
```

(Keep whichever of `"crop"`/`"door"` earlier plans already added.)

Add to `ToolHost`: `readonly itemType: ItemType;`

Add the tool:

```ts
export class ItemTool implements Tool {
  readonly id = "item" as const;
  private hover: Pt | null = null;

  cursor(): string {
    return "copy";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const pt = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    const type = host.itemType;
    let id = "";
    host.commit((p) => {
      const res = addItem(p, host.floor.id, type, pt, host.t(`item.${type}`));
      id = res.id;
      return res.project;
    });
    if (id) host.select([id]);
  }

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    host.redraw();
  }

  up(): void {}

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.hover = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.hover) return nothing;
    const def = ITEM_CATALOG[host.itemType];
    const c = host.toScreen(this.hover);
    const w = def.width * host.vp.scale;
    const h = def.depth * host.vp.scale;
    return svg`<rect class="item-ghost" x=${c.x - w / 2} y=${c.y - h / 2} width=${w} height=${h} rx="3"></rect>`;
  }
}
```

`createTool`: `case "item": return new ItemTool();`

Import `addItem` (ops), `ITEM_CATALOG` (`../items`), `ItemType` (types).

- [ ] **Step 2: Pass `itemType` through the canvas**

In `zfp-canvas.ts`: declare a property next to the existing `wallMaterial`/`wallThickness` properties (find them with `grep -n "wallMaterial" frontend/src/canvas/zfp-canvas.ts` and mirror the `static properties` entry, `declare`, and constructor default):

```ts
    itemType: { attribute: false },
  ...
  declare itemType: ItemType;
  ...
    this.itemType = "chair";
```

and in `host()` add `itemType: this.itemType,` next to `wallMaterial: this.wallMaterial,`.

CSS:

```css
      .item-ghost {
        fill: none;
        stroke: var(--zfp-accent, #2563eb);
        stroke-dasharray: 4 3;
        pointer-events: none;
      }
```

- [ ] **Step 3: Palette in the panel**

In `zfp-panel.ts`: add state `_itemType: { state: true }`, `declare _itemType: ItemType;`, init `this._itemType = "chair";`, and bind `.itemType=${this._itemType}` on `<zfp-canvas>` next to its existing `.wallMaterial=` binding.

Add a tool button in the tool row next to the door button: `${tool("item", mdiSofaOutline, "tool.item", "F", !floor)}` (re-export `mdiSofaOutline` from `ui/icons.ts`; check the `tool()` helper's parameter order as noted in the door plan).

When `this._tool === "item"`, render a palette row under the toolbar — find where the wall tool's material picker is shown while `this._tool === "wall"` (`grep -n '_tool === "wall"' frontend/src/panel/zfp-panel.ts`) and add a sibling block:

```ts
      ${this._tool === "item"
        ? html`<div class="item-palette">
            ${ITEM_TYPES.map((type) => html`<button class="icon-btn ${this._itemType === type ? "active" : ""}"
              title=${this.t(`item.${type}`)} @click=${() => (this._itemType = type)}>
              ${icon(ITEM_CATALOG[type].icon, 20)}</button>`)}
          </div>`
        : nothing}
```

Style `.item-palette` the same as the wall material picker's container (copy its CSS rule, rename the selector).

- [ ] **Step 4: Inspector section**

In `panes.ts` `renderInspector`, after the rooms loop:

```ts
  const items = (floor.items ?? []).filter((it) => selection.includes(it.id));
  for (const it of items) {
    parts.push(html`<section>
      <div class="section-title">${icon(ITEM_CATALOG[it.type].icon, 16)} ${t(`item.${it.type}` as I18nKey)}</div>
      <label class="field"><span>${t("inspector.item_name")}</span>
        <input type="text" .value=${it.name} ?disabled=${!ctx.canEdit}
          @change=${(e: Event) => ctx.editItem(it.id, { name: (e.target as HTMLInputElement).value })} /></label>
      <div class="row">
        ${numberField(t("inspector.width"), it.width, (v) => ctx.editItem(it.id, { width: Math.max(0.1, v) }), { min: 0.1, step: 0.05, disabled: !ctx.canEdit })}
        ${numberField(t("inspector.depth"), it.depth, (v) => ctx.editItem(it.id, { depth: Math.max(0.1, v) }), { min: 0.1, step: 0.05, disabled: !ctx.canEdit })}
      </div>
      ${numberField(t("inspector.rotation"), it.rotation, (v) => ctx.editItem(it.id, { rotation: ((v % 360) + 360) % 360 }), { step: 15, disabled: !ctx.canEdit })}
    </section>`);
  }
```

Note `renderInspector`'s first early-return (`if (!floor || !selection.length)`) and the device-only shortcut still work unchanged.

Add `editItem(id: string, patch: Partial<Omit<Item, "id">>): void;` to `PaneContext`; wire it in `zfp-panel.ts` next to `editRoom`:

```ts
      editItem: (id, patch) => this.edit((p) => updateItem(p, fid, id, patch)),
```

- [ ] **Step 5: i18n**

`en`:

```ts
  "tool.item": "Furniture",
  "hint.item": "Pick a piece below, then click the plan to place it · Shift disables grid snap",
  "item.chair": "Chair",
  "item.table": "Table",
  "item.sofa": "Sofa",
  "item.bed": "Bed",
  "item.firepit": "Fire pit",
  "item.generic": "Item",
  "inspector.item_name": "Name",
  "inspector.depth": "Depth",
  "inspector.rotation": "Rotation (°)",
```

Spanish block:

```ts
  "tool.item": "Mobiliario",
  "hint.item": "Elegí una pieza abajo y hacé clic en el plano para ubicarla · Shift desactiva el ajuste a la grilla",
  "item.chair": "Silla",
  "item.table": "Mesa",
  "item.sofa": "Sofá",
  "item.bed": "Cama",
  "item.firepit": "Fogata",
  "item.generic": "Objeto",
  "inspector.item_name": "Nombre",
  "inspector.depth": "Profundidad",
  "inspector.rotation": "Rotación (°)",
```

(`inspector.width` already exists if the door plan landed; add it here otherwise: `"Width"` / `"Ancho"`.) Add the `"item"` case to the active-tool hint lookup the same way the door plan does.

- [ ] **Step 6: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts frontend/src/panel/panes.ts frontend/src/ui/icons.ts frontend/src/i18n.ts
git commit -m "feat: furniture tool, palette and item inspector"
```

---

### Task 5: Manual verification

- [ ] **Step 1:** `cd frontend && npm run dev`. Pick Furniture, choose Sofa, click the plan → sofa appears selected with inspector open. Drag it (moves), drag the round grip (rotates in 15° steps, free with Shift), edit width/depth/name in the inspector, Delete removes it. Marquee-select several items + a room and arrow-key them together. Reload → items persist.
- [ ] **Step 2:** Commit any fixups (`fix: address manual QA findings for furniture items`), or skip.
