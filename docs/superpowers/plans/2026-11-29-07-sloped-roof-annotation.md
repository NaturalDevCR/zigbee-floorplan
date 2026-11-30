# Sloped Roof Annotation and Skylights Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user describe a room's ceiling as flat, shed (single slope) or gable (two slopes meeting at a ridge) with low/high heights and a ridge direction, see it annotated on the 2D plan, and draw rectangular skylights inside the room — all documentation only, no RF effect.

**Architecture:** `Room.roof?: Roof` holds shape, heights, ridge angle and `openings` (skylights). A pure helper module `roof.ts` computes the height at any point and the ridge/eave lines from the room outline, so rendering stays thin and the math is unit-tested. The inspector's room section gains a Roof block; the Select tool gains a ridge-direction handle; a new `SkylightTool` drags a rectangle inside the selected room.

**Tech Stack:** TypeScript, Lit, Vitest.

## Global Constraints

- 2D annotation only — no 3D view (confirmed with user). Roof data never feeds `rf/*`.
- Absent `roof` = flat ceiling at `floor.height`, today's behavior.
- `normalizeProject` validates all fields; invalid shape drops the whole roof; `highHeight` is clamped to ≥ `lowHeight`.
- Switching shape to `"flat"` keeps the stored `highHeight`/`ridgeAngleDeg` (inputs disabled, not cleared) so switching back restores them.
- Skylights are axis-aligned rectangles stored as 4 corner points (spec's "small polygon" — a rectangle is the v1 shape), and must lie fully inside the room outline.
- Depends on `roomPolyline` (curved-edges plan) and `roomPath` (curved-edges plan, module-level in `zfp-canvas.ts`). If that plan hasn't landed, use `room.points` and an `M…L…Z` path instead.

---

### Task 1: Types, normalization, ops

**Files:**
- Modify: `frontend/src/types.ts`
- Modify: `frontend/src/project/ops.ts`
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Produces:
  - `type RoofShape = "flat" | "shed" | "gable"`
  - `interface RoofOpening { id: string; points: Pt[] }`
  - `interface Roof { shape: RoofShape; lowHeight: number; highHeight: number; ridgeAngleDeg: number; openings?: RoofOpening[] }`
  - `setRoomRoof(p: Project, floorId: string, roomId: string, roof: Roof | undefined): Project`
  - `addRoofOpening(p: Project, floorId: string, roomId: string, points: Pt[]): { project: Project; id: string | null }` (null when the room has no roof)
  - `removeRoofOpening(p: Project, floorId: string, roomId: string, openingId: string): Project`

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/ops.test.ts` (import the three ops):

```ts
describe("roof", () => {
  const square = [p(0, 0), p(4, 0), p(4, 4), p(0, 4)];
  const gable = { shape: "gable" as const, lowHeight: 2.4, highHeight: 4, ridgeAngleDeg: 0 };

  it("sets, updates and clears a roof", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    expect(p2.floors[0].rooms[0].roof).toEqual(gable);
    const p3 = setRoomRoof(p2, floorId, id, undefined);
    expect("roof" in p3.floors[0].rooms[0]).toBe(false);
  });

  it("adds and removes skylights only on rooms with a roof", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    expect(addRoofOpening(p1, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]).id).toBeNull();
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const { project: p3, id: sid } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    expect(p3.floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: [p(1, 1), p(2, 1), p(2, 2), p(1, 2)] }]);
    const p4 = removeRoofOpening(p3, floorId, id, sid!);
    expect(p4.floors[0].rooms[0].roof?.openings).toEqual([]);
  });

  it("moveItems carries skylights with the room", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const { project: p3 } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    const p4 = moveItems(p3, floorId, [id], p(1, 0));
    expect(p4.floors[0].rooms[0].roof?.openings?.[0].points[0]).toEqual(p(2, 1));
  });

  it("normalizes roofs: clamps heights, drops bad shapes and bad skylights", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const raw = JSON.parse(JSON.stringify(setRoomRoof(p1, floorId, id, gable)));
    raw.floors[0].rooms[0].roof.highHeight = 1;
    raw.floors[0].rooms[0].roof.openings = [{ id: "s", points: [p(1, 1), p(2, 1), p(2, 2)] }, { id: "bad", points: [{ x: "?" }] }];
    const n = normalizeProject(raw);
    expect(n.floors[0].rooms[0].roof).toEqual({ ...gable, highHeight: 2.4, openings: [{ id: "s", points: [p(1, 1), p(2, 1), p(2, 2)] }] });
    raw.floors[0].rooms[0].roof.shape = "dome";
    expect(normalizeProject(raw).floors[0].rooms[0].roof).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "roof"`
Expected: FAIL — not exported

- [ ] **Step 3: Types**

In `frontend/src/types.ts`, before `Room`:

```ts
export type RoofShape = "flat" | "shed" | "gable";

/** A skylight drawn on the plan; documentation only. */
export interface RoofOpening {
  id: string;
  points: Pt[];
}

/** Ceiling description for the 2D plan; never used by the RF model. */
export interface Roof {
  shape: RoofShape;
  /** meters, at the eave(s) — also the flat height */
  lowHeight: number;
  /** meters, at the ridge / high edge */
  highHeight: number;
  /** direction of the ridge line, degrees, 0 = along +x */
  ridgeAngleDeg: number;
  openings?: RoofOpening[];
}
```

Add to `Room`: `roof?: Roof;`

- [ ] **Step 4: Normalization**

In `ops.ts` (add `Roof`, `RoofOpening` to the type import), above `normRoom`:

```ts
function normRoof(raw: unknown): Roof | undefined {
  const r = obj(raw);
  if (r.shape !== "flat" && r.shape !== "shed" && r.shape !== "gable") return undefined;
  const lowHeight = Math.max(0.5, num(r.lowHeight, DEFAULT_FLOOR_HEIGHT));
  const roof: Roof = {
    shape: r.shape,
    lowHeight,
    highHeight: Math.max(lowHeight, num(r.highHeight, lowHeight)),
    ridgeAngleDeg: num(r.ridgeAngleDeg, 0),
  };
  if (Array.isArray(r.openings)) {
    roof.openings = r.openings
      .map((o): RoofOpening | null => {
        const oo = obj(o);
        const pts = Array.isArray(oo.points) ? oo.points : [];
        if (pts.length < 3 || !pts.every(isPt)) return null;
        return { id: str(oo.id, newId()), points: pts.map((pt: Pt) => ({ x: pt.x, y: pt.y })) };
      })
      .filter((o): o is RoofOpening => !!o);
  }
  return roof;
}
```

In `normRoom`, after `curves`: `const roof = normRoof(r.roof); if (roof) room.roof = roof;`

- [ ] **Step 5: Ops**

After `setRoomEdgeCurve` (or `updateRoom`):

```ts
export function setRoomRoof(p: Project, floorId: string, roomId: string, roof: Roof | undefined): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== roomId) return r;
      if (!roof) {
        const { roof: _drop, ...rest } = r;
        return rest;
      }
      return { ...r, roof: { ...roof, highHeight: Math.max(roof.lowHeight, roof.highHeight) } };
    }),
  }));
}

export function addRoofOpening(p: Project, floorId: string, roomId: string, points: Pt[]): { project: Project; id: string | null } {
  const room = getFloor(p, floorId)?.rooms.find((r) => r.id === roomId);
  if (!room?.roof) return { project: p, id: null };
  const opening: RoofOpening = { id: newId(), points: points.map((pt) => ({ ...pt })) };
  const roof = { ...room.roof, openings: [...(room.roof.openings ?? []), opening] };
  return { project: setRoomRoof(p, floorId, roomId, roof), id: opening.id };
}

export function removeRoofOpening(p: Project, floorId: string, roomId: string, openingId: string): Project {
  const room = getFloor(p, floorId)?.rooms.find((r) => r.id === roomId);
  if (!room?.roof) return p;
  return setRoomRoof(p, floorId, roomId, { ...room.roof, openings: (room.roof.openings ?? []).filter((o) => o.id !== openingId) });
}
```

In `moveItems`' moved-room spread, add:

```ts
              ...(r.roof?.openings
                ? { roof: { ...r.roof, openings: r.roof.openings.map((o) => ({ ...o, points: o.points.map((pt) => add(pt, delta)) })) } }
                : {}),
```

- [ ] **Step 6: Run to verify they pass**

Run: `cd frontend && npx vitest run test/ops.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add frontend/src/types.ts frontend/src/project/ops.ts frontend/test/ops.test.ts
git commit -m "feat: add Room.roof with skylights, normalization and ops"
```

---

### Task 2: Roof geometry module

**Files:**
- Create: `frontend/src/roof.ts`
- Test: `frontend/test/roof.test.ts` (new)

**Interfaces:**
- Produces:
  - `roofHeightAt(outline: Pt[], roof: Roof, pt: Pt): number`
  - `roofLines(outline: Pt[], roof: Roof): { ridge: [Pt, Pt]; eaves: [Pt, Pt][]; low: Pt; high: Pt }` — `ridge` is the ridge (gable) or high edge (shed); `eaves` the low edge(s); `low`/`high` are label anchor points midway along an eave and the ridge

- [ ] **Step 1: Write the failing tests**

Create `frontend/test/roof.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { roofHeightAt, roofLines } from "../src/roof";

const p = (x: number, y: number) => ({ x, y });
const square = [p(0, 0), p(4, 0), p(4, 4), p(0, 4)];
const base = { lowHeight: 2.4, highHeight: 4, ridgeAngleDeg: 0 };

describe("roofHeightAt", () => {
  it("flat is lowHeight everywhere", () => {
    expect(roofHeightAt(square, { ...base, shape: "flat" }, p(1, 3))).toBe(2.4);
  });

  it("shed rises linearly across the ridge direction", () => {
    const roof = { ...base, shape: "shed" as const };
    expect(roofHeightAt(square, roof, p(2, 0))).toBeCloseTo(2.4);
    expect(roofHeightAt(square, roof, p(2, 2))).toBeCloseTo(3.2);
    expect(roofHeightAt(square, roof, p(2, 4))).toBeCloseTo(4);
  });

  it("gable peaks at the centered ridge", () => {
    const roof = { ...base, shape: "gable" as const };
    expect(roofHeightAt(square, roof, p(1, 2))).toBeCloseTo(4);
    expect(roofHeightAt(square, roof, p(1, 1))).toBeCloseTo(3.2);
    expect(roofHeightAt(square, roof, p(1, 4))).toBeCloseTo(2.4);
  });

  it("follows the ridge angle", () => {
    const roof = { ...base, shape: "shed" as const, ridgeAngleDeg: 90 };
    // ridge along +y → slope runs along x, rising toward −x (perpendicular n = (−1, 0))
    expect(roofHeightAt(square, roof, p(0, 2))).toBeCloseTo(4);
    expect(roofHeightAt(square, roof, p(4, 2))).toBeCloseTo(2.4);
  });
});

describe("roofLines", () => {
  it("gable: centered ridge, two eaves", () => {
    const l = roofLines(square, { ...base, shape: "gable" });
    expect(l.ridge).toEqual([p(0, 2), p(4, 2)]);
    expect(l.eaves).toEqual([[p(0, 0), p(4, 0)], [p(0, 4), p(4, 4)]]);
    expect(l.high).toEqual(p(2, 2));
    expect(l.low).toEqual(p(2, 0));
  });

  it("shed: high edge as ridge, one eave", () => {
    const l = roofLines(square, { ...base, shape: "shed" });
    expect(l.ridge).toEqual([p(0, 4), p(4, 4)]);
    expect(l.eaves).toEqual([[p(0, 0), p(4, 0)]]);
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run test/roof.test.ts`
Expected: FAIL — cannot resolve `../src/roof`

- [ ] **Step 3: Implement**

Create `frontend/src/roof.ts`:

```ts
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
```

Check angle 0: u=(1,0), n=(0,1) → s=y ✓ (matches the "shed rises with y" test). Angle 90: u=(0,1), n=(−1,0) → s=−x, smax at x=0 → high at x=0 ✓.

- [ ] **Step 4: Run to verify they pass**

Run: `cd frontend && npx vitest run test/roof.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/roof.ts frontend/test/roof.test.ts
git commit -m "feat: add roof height and ridge-line geometry"
```

---

### Task 3: Render the annotation and skylights

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts`

**Interfaces:**
- Consumes: `roofLines` (Task 2), `roomPolyline`, `roomPath` (curved-edges plan)

- [ ] **Step 1: `renderRoofs`**

Add after `renderItems` (or `renderRooms`):

```ts
  private renderRoofs(f: Floor) {
    if (!this.layers.roof) return nothing;
    const px = 1 / this._vp.scale;
    return repeat(f.rooms.filter((r) => r.roof), (r) => r.id, (r) => {
      const roof = r.roof!;
      const clip = `roof-clip-${r.id}`;
      const skylights = (roof.openings ?? []).map((o) => svg`<polygon class="skylight"
        points=${o.points.map((pt) => `${pt.x},${pt.y}`).join(" ")}></polygon>`);
      if (roof.shape === "flat") return svg`<g class="roof">${skylights}</g>`;
      const l = roofLines(roomPolyline(r), roof);
      const seg = ([a, b]: [Pt, Pt], cls: string) => svg`<line class=${cls} x1=${a.x} y1=${a.y} x2=${b.x} y2=${b.y}
        stroke-width=${1.5 * px} stroke-dasharray=${`${6 * px} ${4 * px}`}></line>`;
      const showText = this._vp.scale >= 14;
      return svg`<g class="roof">
        <defs><clipPath id=${clip}><path d=${roomPath(r)}></path></clipPath></defs>
        <g clip-path=${`url(#${clip})`}>
          ${seg(l.ridge, "roof-ridge")}
          ${l.eaves.map((e) => seg(e, "roof-eave"))}
          <line class="roof-arrow" x1=${l.low.x} y1=${l.low.y} x2=${l.high.x} y2=${l.high.y}
            stroke-width=${1.25 * px} marker-end="url(#roof-arrowhead)"></line>
        </g>
        ${skylights}
        ${showText ? svg`
          <text class="roof-h" x=${l.low.x} y=${l.low.y} font-size=${10 * px} dy=${-4 * px} text-anchor="middle">${roof.lowHeight.toFixed(2)} m</text>
          <text class="roof-h" x=${l.high.x} y=${l.high.y} font-size=${10 * px} dy=${-4 * px} text-anchor="middle">${roof.highHeight.toFixed(2)} m</text>` : nothing}
      </g>`;
    });
  }
```

Add one shared arrowhead marker once inside the world-space `<svg>`'s `<defs>` (find an existing `<defs>` in the main template, or add one at the top of the world `<g>`):

```ts
<marker id="roof-arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10Z" class="roof-arrowhead"></path>
</marker>
```

Insert `${this.renderRoofs(l.floor)}` in the template right after `${this.renderRooms(l.floor)}` (below items, walls and labels). The clip ids include the room id, which is unique per project; if the same floor can be drawn twice on one page (site view + floor view are separate component instances, each with its own shadow root), ids stay unique per shadow root.

- [ ] **Step 2: `roof` layer toggle**

Add `roof: boolean` to the layers type (same places the ghost plan added `ghost`), default `true`, and a toggle row `${toggle("roof", "layers.roof")}`.

- [ ] **Step 3: CSS**

```css
      .roof { pointer-events: none; }
      .roof-ridge { stroke: var(--zfp-warning, #d97706); }
      .roof-eave { stroke: var(--zfp-warning, #d97706); stroke-opacity: 0.5; }
      .roof-arrow { stroke: var(--zfp-warning, #d97706); stroke-opacity: 0.8; }
      .roof-arrowhead { fill: var(--zfp-warning, #d97706); }
      .roof-h { fill: var(--zfp-warning, #d97706); font-weight: 600; }
      .skylight {
        fill: color-mix(in srgb, #7cc4e4 35%, transparent);
        stroke: #4f8fb3;
        vector-effect: non-scaling-stroke;
        stroke-width: 1.25;
      }
```

(`--zfp-warning` already exists — it's used in `zfp-panel.ts`'s status styles. Confirm with `grep -rn "zfp-warning" frontend/src/ui/styles.ts frontend/src/panel/zfp-panel.ts` and use whatever variable name is actually defined.)

- [ ] **Step 4: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: clean.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts
git commit -m "feat: annotate sloped roofs and skylights on the plan"
```

---

### Task 4: Roof inspector, ridge-direction handle, skylight tool

**Files:**
- Modify: `frontend/src/panel/panes.ts` (room section, `PaneContext`)
- Modify: `frontend/src/panel/zfp-panel.ts` (wire context; `skylight` tool)
- Modify: `frontend/src/canvas/tools.ts` (`ToolId`, `Hit`/`Drag` "ridge", `SkylightTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest`, handle rendering)
- Modify: `frontend/src/i18n.ts`

**Interfaces:**
- Consumes: `setRoomRoof`, `addRoofOpening`, `removeRoofOpening` (Task 1), `roofLines` (Task 2)
- Produces: `ToolId` gains `"skylight"`; `PaneContext` gains `editRoof(roomId: string, roof: Roof | undefined): void`, `removeSkylight(roomId: string, id: string): void`; `setTool` accepts `"skylight"`

- [ ] **Step 1: Inspector Roof block**

In `panes.ts` `renderInspector`'s `for (const room of rooms)` section, before the closing `</section>`:

```ts
      <div class="section-title">${t("roof.title")}</div>
      <label class="field"><span>${t("roof.shape")}</span>
        <select ?disabled=${!ctx.canEdit} @change=${(e: Event) => {
          const v = (e.target as HTMLSelectElement).value;
          if (v === "none") return ctx.editRoof(room.id, undefined);
          const prev = room.roof ?? { lowHeight: floor.height, highHeight: floor.height + 1.5, ridgeAngleDeg: 0 };
          ctx.editRoof(room.id, { ...prev, shape: v as RoofShape });
        }}>
          ${(["none", "flat", "shed", "gable"] as const).map((s) => html`<option value=${s}
            ?selected=${(room.roof?.shape ?? "none") === s}>${t(`roof.shape_${s}` as I18nKey)}</option>`)}
        </select></label>
      ${room.roof
        ? html`<div class="row">
              ${numberField(t("roof.low"), room.roof.lowHeight, (v) => ctx.editRoof(room.id, { ...room.roof!, lowHeight: Math.max(0.5, v) }), { min: 0.5, step: 0.1, disabled: !ctx.canEdit })}
              ${numberField(t("roof.high"), room.roof.highHeight, (v) => ctx.editRoof(room.id, { ...room.roof!, highHeight: v }), { min: room.roof.lowHeight, step: 0.1, disabled: !ctx.canEdit || room.roof.shape === "flat" })}
            </div>
            ${numberField(t("roof.angle"), room.roof.ridgeAngleDeg, (v) => ctx.editRoof(room.id, { ...room.roof!, ridgeAngleDeg: ((v % 360) + 360) % 360 }), { step: 15, disabled: !ctx.canEdit || room.roof.shape === "flat" })}
            <div class="kv"><span>${t("roof.skylights")}</span><b>${room.roof.openings?.length ?? 0}</b></div>
            ${(room.roof.openings ?? []).map((o, i) => html`<div class="kv"><span>${t("roof.skylight")} ${i + 1}</span>
              ${ctx.canEdit ? html`<button class="btn small danger" @click=${() => ctx.removeSkylight(room.id, o.id)}>${icon(mdiDeleteOutline, 16)}</button>` : nothing}</div>`)}
            ${ctx.canEdit ? html`<button class="btn small ${ctx.activeTool === "skylight" ? "primary" : ""}"
              @click=${() => ctx.setTool(ctx.activeTool === "skylight" ? "select" : "skylight")}>${t("roof.add_skylight")}</button>` : nothing}`
        : nothing}
```

`setRoomRoof` already clamps `highHeight ≥ lowHeight` (spec: clamp, never swap). Add `editRoof`, `removeSkylight` to `PaneContext` and extend `setTool`'s union with `"skylight"`. Wire in `zfp-panel.ts`:

```ts
      editRoof: (roomId, roof) => this.edit((p) => setRoomRoof(p, fid, roomId, roof)),
      removeSkylight: (roomId, id) => this.edit((p) => removeRoofOpening(p, fid, roomId, id)),
```

- [ ] **Step 2: Ridge-direction handle**

`tools.ts`: `Hit` gains `| { kind: "ridge"; roomId: string }`, `Drag` gains `| { kind: "ridge"; roomId: string; startScreen: Pt; moved: boolean }`.

Add a helper (exported, used by canvas and tool):

```ts
/** Handle at the far end of the ridge line, for rooms with a sloped roof. */
export function ridgeHandle(room: Room): Pt | null {
  if (!room.roof || room.roof.shape === "flat") return null;
  return roofLines(roomPolyline(room), room.roof).ridge[1];
}

function ridgeAngleToward(room: Room, world: Pt, free: boolean): number {
  const c = polygonCentroid(roomPolyline(room));
  const deg = (Math.atan2(world.y - c.y, world.x - c.x) * 180) / Math.PI;
  const snapped = free ? deg : Math.round(deg / 15) * 15;
  return ((snapped % 360) + 360) % 360;
}
```

`zfp-canvas.ts` `hitTest`, after the curve-handle check: for each selected room with `ridgeHandle(room)`, return `{ kind: "ridge", roomId }` within `handleTol`. `renderSelectionHandles`: draw `<circle class="handle ridge" r="6">` at each such point.

`SelectTool`:
- `down`: `if (hit?.kind === "ridge") { this.drag = { kind: "ridge", roomId: hit.roomId, startScreen: screen, moved: false }; return; }`
- `move`: `setPreview(setRoomRoof(host.project, host.floor.id, d.roomId, { ...room.roof!, ridgeAngleDeg: ridgeAngleToward(room, world, ev.shiftKey) }))` (look up `room` from `host.floor.rooms`; skip if missing or no roof)
- `up`: same via `host.commit`.

CSS: `.handle.ridge { fill: var(--zfp-warning, #d97706); }`

- [ ] **Step 3: `SkylightTool`**

```ts
export class SkylightTool implements Tool {
  readonly id = "skylight" as const;
  private start: Pt | null = null;
  private current: Pt | null = null;

  private room(host: ToolHost): Room | undefined {
    return host.floor.rooms.find((r) => host.selection.includes(r.id) && r.roof);
  }

  cursor(host: ToolHost): string {
    return this.room(host) ? "crosshair" : "not-allowed";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (!this.room(host)) return;
    this.start = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    this.current = this.start;
  }

  move(ev: PointerEvent, host: ToolHost): void {
    if (!this.start) return;
    this.current = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    host.redraw();
  }

  private corners(): Pt[] | null {
    if (!this.start || !this.current) return null;
    const x0 = Math.min(this.start.x, this.current.x), x1 = Math.max(this.start.x, this.current.x);
    const y0 = Math.min(this.start.y, this.current.y), y1 = Math.max(this.start.y, this.current.y);
    if (x1 - x0 < 0.1 || y1 - y0 < 0.1) return null;
    return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  }

  up(_ev: PointerEvent, host: ToolHost): void {
    const room = this.room(host);
    const pts = this.corners();
    this.start = this.current = null;
    host.redraw();
    if (!room || !pts) return;
    const outline = roomPolyline(room);
    if (!pts.every((pt) => pointInPolygon(pt, outline))) return;
    host.commit((p) => addRoofOpening(p, host.floor.id, room.id, pts).project);
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Escape" && this.start) {
      this.cancel(host);
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.start = this.current = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    const pts = this.corners();
    if (!pts) return nothing;
    const s = pts.map((pt) => host.toScreen(pt));
    return svg`<polygon class="skylight-preview" points=${s.map((q) => `${q.x},${q.y}`).join(" ")}></polygon>`;
  }
}
```

Add `"skylight"` to `ToolId` and `createTool`. CSS: `.skylight-preview { fill: color-mix(in srgb, #7cc4e4 25%, transparent); stroke: #4f8fb3; stroke-dasharray: 4 3; pointer-events: none; }`. Imports: `addRoofOpening`, `setRoomRoof` (ops), `roofLines` (`../roof`), `roomPolyline`, `polygonCentroid`, `pointInPolygon` (geometry), `Room` (types).

- [ ] **Step 4: i18n**

en:

```ts
  "roof.title": "Ceiling / roof",
  "roof.shape": "Shape",
  "roof.shape_none": "Same as floor",
  "roof.shape_flat": "Flat",
  "roof.shape_shed": "Single slope",
  "roof.shape_gable": "Gable (two slopes)",
  "roof.low": "Low height (m)",
  "roof.high": "High height (m)",
  "roof.angle": "Ridge direction (°)",
  "roof.skylights": "Skylights",
  "roof.skylight": "Skylight",
  "roof.add_skylight": "Draw skylight",
  "hint.skylight": "Drag a rectangle inside the selected room to add a skylight · Esc cancels",
  "layers.roof": "Roofs",
```

es:

```ts
  "roof.title": "Techo",
  "roof.shape": "Forma",
  "roof.shape_none": "Igual a la planta",
  "roof.shape_flat": "Plano",
  "roof.shape_shed": "Una caída",
  "roof.shape_gable": "Dos aguas",
  "roof.low": "Altura baja (m)",
  "roof.high": "Altura alta (m)",
  "roof.angle": "Dirección de la cumbrera (°)",
  "roof.skylights": "Claraboyas",
  "roof.skylight": "Claraboya",
  "roof.add_skylight": "Dibujar claraboya",
  "hint.skylight": "Arrastrá un rectángulo dentro del ambiente seleccionado para agregar una claraboya · Esc cancela",
  "layers.roof": "Techos",
```

Add the `"skylight"` case to the active-tool hint lookup.

- [ ] **Step 5: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/panel/panes.ts frontend/src/panel/zfp-panel.ts frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/i18n.ts
git commit -m "feat: roof inspector, ridge handle and skylight tool"
```

---

### Task 5: Manual verification

- [ ] **Step 1:** `cd frontend && npm run dev`. Select a room → set shape Gable → dashed ridge, eaves, arrow and two height labels appear; change heights/angle in the inspector; drag the orange handle → ridge rotates in 15° steps (free with Shift). Single slope shows one eave + high edge. Flat keeps values but disables the inputs; switching back restores them. "Draw skylight" → drag a rectangle inside the room → light-blue skylight; a rectangle poking outside the room is ignored. Toggle the Roofs layer. Reload → persists. Run RF → coverage unchanged by roofs.
- [ ] **Step 2:** Commit any fixups (`fix: address manual QA findings for roof annotation`), or skip.
