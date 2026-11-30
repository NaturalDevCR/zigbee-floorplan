# Floor Overlay Ghost Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user pick another floor to show as a dim, non-interactive outline on top of the current floor, to align walls/rooms between floors.

**Architecture:** Add `Floor.ghostFloorId` (persisted so the alignment reference survives a reload). A dropdown in the Background/Layers pane sets it. `zfp-canvas.ts` resolves the referenced floor, computes a building-offset delta exactly like `viewLayers()` already does for site view, and renders only its walls+rooms (no labels/background/devices) in a dim dashed style beneath the active floor's own geometry.

**Tech Stack:** TypeScript, Lit (`svg`), Vitest.

## Global Constraints

- New field optional; absent = no ghost, current behavior.
- `normalizeProject` must validate `ghostFloorId` against the set of floor ids that exist *after* floors are parsed (a dangling reference to a deleted/missing floor must be dropped, not kept as a broken pointer).
- The ghost floor is drawn only; it must never be selectable, draggable, or included in snapping/RF/hit-testing.

---

### Task 1: `Floor.ghostFloorId` field, normalization, and `setGhostFloor` op

**Files:**
- Modify: `frontend/src/types.ts` (`Floor`)
- Modify: `frontend/src/project/ops.ts` (`normFloor`'s caller `normalizeProject`, new `setGhostFloor`)
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Produces: `setGhostFloor(p: Project, floorId: string, ghostFloorId: string | undefined): Project`

Note: `ghostFloorId` can only be validated against the full `floors` array *after all floors are parsed* (a floor's ghost reference may point to a floor that appears later in the raw array), so this validation happens in `normalizeProject` itself, not inside `normFloor` (which only sees one floor's raw JSON in isolation). `normFloor` parses the raw `ghostFloorId` string as-is (or omits it if not a string); `normalizeProject` then strips any `ghostFloorId` that doesn't match a surviving floor id, in a single pass after `floors` is built.

- [ ] **Step 1: Write the failing test**

Add to `frontend/test/ops.test.ts` (add `setGhostFloor` to the existing import):

```ts
describe("ghost floor overlay", () => {
  it("sets and clears ghostFloorId", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    expect(withGhost.floors.find((f) => f.id === floorId)?.ghostFloorId).toBe(second.floorId);
    const cleared = setGhostFloor(withGhost, floorId, undefined);
    expect(cleared.floors.find((f) => f.id === floorId)?.ghostFloorId).toBeUndefined();
  });

  it("round-trips ghostFloorId through normalizeProject", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const normalized = normalizeProject(JSON.parse(JSON.stringify(withGhost)));
    expect(normalized.floors.find((f) => f.id === floorId)?.ghostFloorId).toBe(second.floorId);
  });

  it("normalizeProject drops a ghostFloorId pointing at a floor that no longer exists", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const raw = JSON.parse(JSON.stringify(withGhost));
    raw.floors = raw.floors.filter((f: { id: string }) => f.id !== second.floorId);
    const normalized = normalizeProject(raw);
    expect(normalized.floors.find((f) => f.id === floorId)?.ghostFloorId).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "ghost floor overlay"`
Expected: FAIL — `setGhostFloor is not a function`

- [ ] **Step 3: Add the field**

In `frontend/src/types.ts`, update `Floor`:

```ts
export interface Floor {
  id: string;
  buildingId: string;
  name: string;
  level: number;
  elevation: number;
  height: number;
  slab: MaterialId;
  walls: Wall[];
  rooms: Room[];
  background?: FloorBackground;
  /** another floor's id, shown as a dim alignment reference; never rendered interactively */
  ghostFloorId?: string;
}
```

- [ ] **Step 4: Parse the raw field in `normFloor` and validate it in `normalizeProject`**

In `frontend/src/project/ops.ts`, update `normFloor` to carry the raw value through unvalidated (validation needs the full floor list, built later):

```ts
function normFloor(raw: unknown, index: number): Floor | null {
  const f = obj(raw);
  if (typeof f.id !== "string" || !f.id) return null;
  const level = num(f.level, index);
  const floor: Floor = {
    id: f.id,
    buildingId: str(f.buildingId, ""),
    name: str(f.name, `Floor ${index + 1}`),
    level,
    elevation: num(f.elevation, level * DEFAULT_FLOOR_HEIGHT),
    height: Math.max(1, num(f.height, DEFAULT_FLOOR_HEIGHT)),
    slab: isMaterialId(f.slab) ? (f.slab as MaterialId) : "slab_concrete",
    walls: Array.isArray(f.walls) ? f.walls.map(normWall).filter((w): w is Wall => !!w) : [],
    rooms: Array.isArray(f.rooms) ? f.rooms.map(normRoom).filter((r): r is Room => !!r) : [],
  };
  const bg = normBackground(f.background);
  if (bg) floor.background = bg;
  if (typeof f.ghostFloorId === "string" && f.ghostFloorId) floor.ghostFloorId = f.ghostFloorId;
  return floor;
}
```

In `normalizeProject`, right after `floors` is built and sorted (after the existing `const floors = sortFloors(...)` line, before the orphan-building-reassignment block that follows it):

```ts
  const floors = sortFloors(
    (Array.isArray(r.floors) ? r.floors : []).map(normFloor).filter((f): f is Floor => !!f),
  );
  {
    const liveIds = new Set(floors.map((fl) => fl.id));
    for (const fl of floors) {
      if (fl.ghostFloorId && (!liveIds.has(fl.ghostFloorId) || fl.ghostFloorId === fl.id)) delete fl.ghostFloorId;
    }
  }
```

(The `fl.ghostFloorId === fl.id` check also rejects a floor pointing at itself, which would otherwise render its own geometry as its own ghost — harmless but meaningless, so it's dropped defensively.)

- [ ] **Step 5: Add `setGhostFloor`**

In `frontend/src/project/ops.ts`, right after `updateFloor`:

```ts
export function setGhostFloor(p: Project, floorId: string, ghostFloorId: string | undefined): Project {
  return mapFloor(p, floorId, (f) => {
    if (ghostFloorId === undefined) {
      const { ghostFloorId: _drop, ...rest } = f;
      return rest;
    }
    return { ...f, ghostFloorId };
  });
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "ghost floor overlay"`
Expected: PASS (3 tests)

- [ ] **Step 7: Run the full ops test suite to confirm no regressions**

Run: `cd frontend && npx vitest run test/ops.test.ts`
Expected: all PASS — in particular, confirm `removeFloor`'s existing tests still pass; this task does not update `removeFloor` to also clear other floors' `ghostFloorId` pointing at the removed floor, so add one more test to the same `describe` block confirming current behavior is acceptable for now:

```ts
  it("removeFloor leaves a dangling ghostFloorId for normalizeProject to clean up later", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const removed = removeFloor(withGhost, second.floorId);
    // in-memory state can carry a stale pointer until the next save/load round-trip;
    // Task 2's render code must treat a dangling ghostFloorId as "no ghost", not throw.
    expect(removed.floors.find((f) => f.id === floorId)?.ghostFloorId).toBe(second.floorId);
  });
```

Run: `cd frontend && npx vitest run test/ops.test.ts -t "ghost floor overlay"`
Expected: PASS (4 tests)

- [ ] **Step 8: Commit**

```bash
git add frontend/src/types.ts frontend/src/project/ops.ts frontend/test/ops.test.ts
git commit -m "feat: add Floor.ghostFloorId field and setGhostFloor op"
```

---

### Task 2: Render the ghost floor

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts`

**Interfaces:**
- Consumes: `Floor.ghostFloorId` (Task 1), `getFloor`/`getBuilding` (existing, from `../project/ops`), `viewLayers()` (existing)

- [ ] **Step 1: Resolve the ghost floor and its offset**

In `frontend/src/canvas/zfp-canvas.ts`, add a private method near `viewLayers()`:

```ts
  /** The floor shown as a dim alignment reference on the current (non-site) view, with its offset into view coordinates. */
  private ghostLayer(): { floor: Floor; dx: number; dy: number } | null {
    if (this.site) return null;
    const f = this.floor;
    const p = this.shown;
    if (!f?.ghostFloorId || !p) return null;
    const ghost = p.floors.find((x) => x.id === f.ghostFloorId);
    if (!ghost) return null;
    const hereB = p.buildings.find((b) => b.id === f.buildingId);
    const ghostB = p.buildings.find((b) => b.id === ghost.buildingId);
    const dx = (ghostB?.x ?? 0) - (hereB?.x ?? 0);
    const dy = (ghostB?.y ?? 0) - (hereB?.y ?? 0);
    return { floor: ghost, dx, dy };
  }
```

- [ ] **Step 2: Render only its walls + rooms, dim and non-interactive**

Add a render method right after `renderRooms`:

```ts
  private renderGhostFloor() {
    const g = this.ghostLayer();
    if (!g || !this.layers.ghost) return nothing;
    const at = (pt: Pt) => ({ x: pt.x + g.dx, y: pt.y + g.dy });
    return svg`<g class="ghost-floor">
      ${repeat(g.floor.rooms, (r) => r.id, (r) => svg`<polygon class="ghost-room"
        points=${r.points.map((p) => { const a = at(p); return `${a.x},${a.y}`; }).join(" ")}></polygon>`)}
      ${repeat(g.floor.walls, (w) => w.id, (w) => svg`<line class="ghost-wall"
        x1=${at(w.a).x} y1=${at(w.a).y} x2=${at(w.b).x} y2=${at(w.b).y}></line>`)}
    </g>`;
  }
```

Find the template section that currently renders `${this.renderBackground(l.floor)}` followed by `${this.renderRooms(l.floor)}`/`${this.renderWalls(l.floor)}` for the active layer (around line 898-910), and insert `${this.renderGhostFloor()}` between the background and the active floor's own rooms/walls, so the ghost sits above the background image but below the real geometry:

```ts
                    ${this.renderBackground(l.floor)}
                    ${this.renderGhostFloor()}
                    ${this.renderRooms(l.floor)}
```

- [ ] **Step 3: Add the `ghost` layer toggle**

`this.layers` is the existing `{ background: boolean; ... }`-shaped property already read above (`this.layers.background`). Find its type definition (likely a `Layers` interface or inline type in `zfp-canvas.ts` or `zfp-panel.ts` — run `grep -rn "layers.background\|interface Layers\|_layers\b" frontend/src` to find every place it's declared) and add a `ghost: boolean` member alongside `background`. In `zfp-panel.ts`, find where `this._layers` is initialized (`this._layers = { background: true, ... }` or similar, seen earlier at the background-upload success handler setting `this._layers = { ...this._layers, background: true }`) — add `ghost: true` to whatever object literal establishes the initial shape of `_layers` in the component's constructor/`connectedCallback`.

Find the existing layer-toggle row rendering (search for `toggle("background", "layers.background")` in `zfp-panel.ts`) and add a new row:

```ts
      ${toggle("ghost", "layers.ghost_floor")}
```

- [ ] **Step 4: Add CSS for the ghost styling**

In `frontend/src/canvas/zfp-canvas.ts`'s `static styles`, alongside the existing `.room` / `.wall` rules:

```css
      .ghost-floor {
        pointer-events: none;
      }
      .ghost-room {
        fill: none;
        stroke: currentColor;
        stroke-opacity: 0.35;
        stroke-width: 1;
        stroke-dasharray: 5 4;
      }
      .ghost-wall {
        stroke: currentColor;
        stroke-opacity: 0.35;
        stroke-width: 2;
        stroke-dasharray: 5 4;
      }
```

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts
git commit -m "feat: render a dim non-interactive ghost of another floor"
```

---

### Task 3: Ghost-floor picker in the Background/Layers pane

**Files:**
- Modify: `frontend/src/panel/panes.ts` (`renderFloorPane`, `PaneContext`)
- Modify: `frontend/src/panel/zfp-panel.ts` (wire `editFloor`/a new `setGhostFloor` call into the `PaneContext` object; already has `editFloor` wired per Task 1's note about `updateFloor` — this task adds the dropdown's own handler calling `setGhostFloor` directly since `ghostFloorId` isn't a plain `Partial<Floor>` patch-and-forget field, it needs the clear-vs-set op semantics from Task 1)
- Modify: `frontend/src/i18n.ts`

**Interfaces:**
- Consumes: `setGhostFloor` (Task 1)
- Produces: `PaneContext` gains `setGhostFloor(floorId: string | undefined): void`

- [ ] **Step 1: Add the dropdown**

In `frontend/src/panel/panes.ts`, inside `renderFloorPane`, add a new section right after the existing Background `<section>` block:

```ts
    <section>
      <div class="section-title">${t("floor.ghost")}</div>
      <label class="field"><span>${t("floor.ghost_hint")}</span>
        <select ?disabled=${disabled}
          @change=${(e: Event) => {
            const v = (e.target as HTMLSelectElement).value;
            ctx.setGhostFloor(v || undefined);
          }}>
          <option value="" ?selected=${!floor.ghostFloorId}>${t("floor.ghost_none")}</option>
          ${project.buildings.map((b) => {
            const choices = project.floors.filter((f) => f.id !== floor.id && f.buildingId === b.id);
            if (!choices.length) return nothing;
            return html`<optgroup label=${b.name}>
              ${choices.map((f) => html`<option value=${f.id} ?selected=${floor.ghostFloorId === f.id}>${f.name} (${f.level})</option>`)}
            </optgroup>`;
          })}
        </select>
      </label>
    </section>
```

Add `setGhostFloor(floorId: string | undefined): void;` to the `PaneContext` interface.

- [ ] **Step 2: Wire it in `zfp-panel.ts`**

Find where the `PaneContext` object literal is constructed (same place as `editFloor: (patch) => this.edit((p) => updateFloor(p, fid, patch)),` from the earlier grep) and add alongside it:

```ts
      setGhostFloor: (ghostFloorId) => this.edit((p) => setGhostFloor(p, fid, ghostFloorId)),
```

Add `setGhostFloor` to the existing `import { ... } from "../project/ops"` block in `zfp-panel.ts`.

- [ ] **Step 3: Add i18n keys**

In `frontend/src/i18n.ts`, add to the `en` object near the other `"floor.*"` keys:

```ts
  "floor.ghost": "Alignment overlay",
  "floor.ghost_hint": "Show another floor as a reference",
  "floor.ghost_none": "None",
  "layers.ghost_floor": "Alignment overlay",
```

Add the matching Spanish strings to the Spanish locale block (same relative position), e.g.:

```ts
  "floor.ghost": "Superposición de alineación",
  "floor.ghost_hint": "Mostrar otra planta como referencia",
  "floor.ghost_none": "Ninguna",
  "layers.ghost_floor": "Superposición de alineación",
```

- [ ] **Step 4: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/panes.ts frontend/src/panel/zfp-panel.ts frontend/src/i18n.ts
git commit -m "feat: add ghost-floor picker to the floor pane"
```

---

### Task 4: Manual verification

**Files:** none

- [ ] **Step 1: Verify in the dev server**

Run: `cd frontend && npm run dev`

Create two floors in the same building with different wall layouts, pick floor B as floor A's alignment overlay — confirm B's walls/rooms draw dim and dashed under A's own geometry, confirm clicking where a ghost wall is does nothing (no selection, no drag), confirm toggling the "Alignment overlay" layer checkbox hides/shows it. Pick a floor from a *different* building and confirm the ghost shifts by that building's `x/y` offset. Delete the ghost-referenced floor and confirm the current floor's view doesn't throw (ghost silently disappears) — reload the page afterward and confirm `floor.ghost` dropdown shows "None" (normalizeProject cleaned the dangling pointer per Task 1).

- [ ] **Step 2: Commit (if any fixups were needed)**

```bash
git add -A
git commit -m "fix: address manual QA findings for floor overlay ghost"
```

(Skip if nothing needed fixing.)
