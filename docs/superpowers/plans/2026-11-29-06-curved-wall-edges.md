# Curved Walls and Room Edges Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user bow any wall or room edge into a smooth curve by dragging a handle on its midpoint, with area, hit-testing, heatmap masking and RF wall-crossing all following the real curve.

**Architecture:** A curve is a quadratic Bézier control point: `Wall.curve?: Pt`, and `Room.curves?: (Pt | null)[]` parallel to `points` (`curves[i]` bows edge `points[i] → points[i+1]`). The handle the user drags sits *on* the curve (Bézier point at t=½); the control point is derived from it. Rendering uses SVG `Q` paths; all math goes through two pure helpers — `flattenEdge` and `roomPolyline`/`wallPolyline` — that sample the curve into straight segments, so existing straight-segment math (`polygonArea`, `pointInPolygon`, `WallGrid`) is reused unchanged.

**Tech Stack:** TypeScript, Lit (`svg`), Vitest.

## Global Constraints

- All new fields optional; straight geometry (no curve) must render and compute **identically** to today — keep the `<line>`/`<polygon>` branches for straight shapes.
- `normalizeProject` validates both fields (finite points; `curves` length must equal `points` length; drop the array if it holds no curve).
- Curved walls never carry door openings (decision recorded in the door plan). `DoorTool` must skip curved walls, and `setWallCurve` must refuse to curve a wall that has openings.
- Snapping: curved walls contribute their endpoints only, never their body (no "snap to wall" on a chord that no longer matches the drawn curve).
- Vertex-only uses (fit-to-view bbox, vertex snap list, marquee selection, vertex handles) keep reading raw `points`/`a`/`b` — that approximation is accepted.

---

### Task 1: Curve geometry helpers

**Files:**
- Modify: `frontend/src/geometry.ts`
- Test: `frontend/test/geometry.test.ts`

**Interfaces:**
- Produces:
  - `flattenEdge(a: Pt, b: Pt, control: Pt | null | undefined, steps?: number): Pt[]` — `[a, b]` when no control, else `steps + 1` points (default 12) from `a` to `b` inclusive
  - `curveMidpoint(a: Pt, b: Pt, control: Pt): Pt` — Bézier point at t=½
  - `controlFromMidpoint(a: Pt, b: Pt, mid: Pt): Pt` — inverse of `curveMidpoint`
  - `wallPolyline(wall: Wall): Pt[]`
  - `roomPolyline(room: Room): Pt[]` — closed polygon vertices (first point not repeated at the end), equal to `room.points` when no edge is curved

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/geometry.test.ts` (add the five names to the `"../src/geometry"` import; `polygonArea` is already exported there):

```ts
describe("curves", () => {
  it("flattenEdge is just the endpoints for a straight edge", () => {
    expect(flattenEdge(p(0, 0), p(2, 0), undefined)).toEqual([p(0, 0), p(2, 0)]);
    expect(flattenEdge(p(0, 0), p(2, 0), null)).toEqual([p(0, 0), p(2, 0)]);
  });

  it("flattenEdge samples a quadratic Bézier including both ends", () => {
    const pts = flattenEdge(p(0, 0), p(2, 0), p(1, 2), 4);
    expect(pts).toHaveLength(5);
    expect(pts[0]).toEqual(p(0, 0));
    expect(pts[4]).toEqual(p(2, 0));
    expect(pts[2]).toEqual(p(1, 1));
  });

  it("curveMidpoint and controlFromMidpoint are inverses", () => {
    const a = p(0, 0);
    const b = p(4, 0);
    const c = p(2, 3);
    const m = curveMidpoint(a, b, c);
    expect(m).toEqual(p(2, 1.5));
    expect(controlFromMidpoint(a, b, m)).toEqual(c);
  });

  it("roomPolyline equals points when nothing is curved", () => {
    const room = { id: "r", name: "", points: [p(0, 0), p(2, 0), p(2, 2), p(0, 2)] };
    expect(roomPolyline(room)).toBe(room.points);
    expect(roomPolyline({ ...room, curves: [null, null, null, null] })).toBe(room.points);
  });

  it("roomPolyline area follows an outward-bowed edge", () => {
    // 2x2 square, bottom edge (0,0)->(2,0) bowed down with control (1,-2):
    // parabolic segment area = 2/3 * triangle(a, control, b) = 2/3 * 2 = 4/3
    const room = { id: "r", name: "", points: [p(0, 0), p(2, 0), p(2, 2), p(0, 2)], curves: [p(1, -2), null, null, null] };
    expect(polygonArea(roomPolyline(room))).toBeCloseTo(4 + 4 / 3, 1);
  });

  it("wallPolyline is [a, b] for a straight wall", () => {
    const w = { id: "w", a: p(0, 0), b: p(3, 0), thickness: 0.1, material: "drywall" as const };
    expect(wallPolyline(w)).toEqual([p(0, 0), p(3, 0)]);
    expect(wallPolyline({ ...w, curve: p(1.5, 1) })).toHaveLength(13);
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run test/geometry.test.ts -t "curves"`
Expected: FAIL — not exported

- [ ] **Step 3: Implement**

In `frontend/src/geometry.ts` (types import already includes `Pt, Room, Wall` from earlier plans; add whichever is missing):

```ts
/** Quadratic Bézier a→b bent toward `control`, sampled into a polyline. */
export function flattenEdge(a: Pt, b: Pt, control: Pt | null | undefined, steps = 12): Pt[] {
  if (!control) return [a, b];
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push({
      x: u * u * a.x + 2 * u * t * control.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * control.y + t * t * b.y,
    });
  }
  out[0] = a;
  out[steps] = b;
  return out;
}

export const curveMidpoint = (a: Pt, b: Pt, c: Pt): Pt => ({
  x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x,
  y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y,
});

export const controlFromMidpoint = (a: Pt, b: Pt, m: Pt): Pt => ({
  x: 2 * m.x - (a.x + b.x) / 2,
  y: 2 * m.y - (a.y + b.y) / 2,
});

export function wallPolyline(wall: Wall): Pt[] {
  return flattenEdge(wall.a, wall.b, wall.curve);
}

/** Room outline with curved edges sampled; returns `room.points` itself when no edge is curved. */
export function roomPolyline(room: Room): Pt[] {
  if (!room.curves?.some((c) => c)) return room.points;
  const n = room.points.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const seg = flattenEdge(room.points[i], room.points[(i + 1) % n], room.curves[i]);
    for (let k = 0; k < seg.length - 1; k++) out.push(seg[k]);
  }
  return out;
}
```

This references `wall.curve` / `room.curves`, which Task 2 adds to the types — do Task 2's Step 3 (types only) first if the typecheck complains, or run Task 1 and Task 2 Step 3 back-to-back before running tests.

Check `curveMidpoint` by hand: a=(0,0), b=(4,0), c=(2,3) → (0.5·2+1, 0.5·3) = (2, 1.5) ✓; `controlFromMidpoint` → (4−2, 3−0) = (2, 3) ✓. `flattenEdge` t=½ with a=(0,0), c=(1,2), b=(2,0) → (0.5, 1)+(0.5,0)... = (0.5·1+0.25·2, 0.5·2) = (1, 1) ✓.

- [ ] **Step 4: Run to verify they pass**

Run: `cd frontend && npx vitest run test/geometry.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src/geometry.ts frontend/test/geometry.test.ts
git commit -m "feat: add quadratic curve geometry helpers"
```

---

### Task 2: Types, normalization, and ops

**Files:**
- Modify: `frontend/src/types.ts`
- Modify: `frontend/src/project/ops.ts` (`normWall`, `normRoom`, `moveItems`, new `setWallCurve`/`setRoomEdgeCurve`)
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Produces:
  - `setWallCurve(p: Project, floorId: string, wallId: string, control: Pt | undefined): Project` — no-op if the wall has openings
  - `setRoomEdgeCurve(p: Project, floorId: string, roomId: string, edge: number, control: Pt | undefined): Project`

- [ ] **Step 1: Write the failing tests**

Append to `frontend/test/ops.test.ts` (import `setWallCurve`, `setRoomEdgeCurve`, `addOpening`):

```ts
describe("curves", () => {
  it("curves and straightens a wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const p2 = setWallCurve(p1, floorId, ids[0], p(2, 2));
    expect(p2.floors[0].walls[0].curve).toEqual(p(2, 2));
    const p3 = setWallCurve(p2, floorId, ids[0], undefined);
    expect("curve" in p3.floors[0].walls[0]).toBe(false);
  });

  it("refuses to curve a wall that has a door", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2 } = addOpening(p1, floorId, ids[0], 0.5);
    expect(setWallCurve(p2, floorId, ids[0], p(2, 2))).toBe(p2);
  });

  it("curves one room edge and drops the array once all edges are straight", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    const p2 = setRoomEdgeCurve(p1, floorId, id, 1, p(3, 1));
    expect(p2.floors[0].rooms[0].curves).toEqual([null, p(3, 1), null, null]);
    const p3 = setRoomEdgeCurve(p2, floorId, id, 1, undefined);
    expect(p3.floors[0].rooms[0].curves).toBeUndefined();
  });

  it("moveItems shifts curve control points with the geometry", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2, id } = addRoom(p1, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setWallCurve(p2, floorId, ids[0], p(2, 2));
    q = setRoomEdgeCurve(q, floorId, id, 0, p(1, -1));
    q = moveItems(q, floorId, [ids[0], id], p(1, 1));
    expect(q.floors[0].walls[0].curve).toEqual(p(3, 3));
    expect(q.floors[0].rooms[0].curves).toEqual([p(2, 0), null, null, null]);
  });

  it("round-trips curves and rejects malformed ones in normalizeProject", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2, id } = addRoom(p1, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setWallCurve(p2, floorId, ids[0], p(2, 2));
    q = setRoomEdgeCurve(q, floorId, id, 2, p(1, 3));
    const ok = normalizeProject(JSON.parse(JSON.stringify(q)));
    expect(ok.floors[0].walls[0].curve).toEqual(p(2, 2));
    expect(ok.floors[0].rooms[0].curves).toEqual([null, null, p(1, 3), null]);
    const raw = JSON.parse(JSON.stringify(q));
    raw.floors[0].walls[0].curve = { x: "a" };
    raw.floors[0].rooms[0].curves = [null, null];
    const bad = normalizeProject(raw);
    expect(bad.floors[0].walls[0].curve).toBeUndefined();
    expect(bad.floors[0].rooms[0].curves).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "curves"`
Expected: FAIL — not exported

- [ ] **Step 3: Add the fields**

In `frontend/src/types.ts`, add to `Wall`:

```ts
  /** quadratic Bézier control point (world coords); absent = straight */
  curve?: Pt;
```

and to `Room`:

```ts
  /** curves[i] bows the edge points[i] → points[(i + 1) % n]; null = straight */
  curves?: (Pt | null)[];
```

- [ ] **Step 4: Normalize**

In `normWall`, after building `wall` and before the openings block:

```ts
  if (isPt(w.curve)) wall.curve = { x: w.curve.x, y: w.curve.y };
```

and after the openings block, enforce the no-doors-on-curves rule (openings win, since they carry more user data):

```ts
  if (wall.openings && wall.curve) delete wall.curve;
```

In `normRoom`, after `labelPos`:

```ts
  if (Array.isArray(r.curves) && r.curves.length === points.length) {
    const curves = r.curves.map((c) => (isPt(c) ? { x: c.x, y: c.y } : null));
    if (curves.some((c) => c)) room.curves = curves;
  }
```

- [ ] **Step 5: Ops**

After `updateRoom`:

```ts
export function setWallCurve(p: Project, floorId: string, wallId: string, control: Pt | undefined): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  if (!wall || (control && wall.openings?.length)) return p;
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => {
      if (w.id !== wallId) return w;
      if (!control) {
        const { curve: _drop, ...rest } = w;
        return rest;
      }
      return { ...w, curve: { ...control } };
    }),
  }));
}

export function setRoomEdgeCurve(p: Project, floorId: string, roomId: string, edge: number, control: Pt | undefined): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== roomId || edge < 0 || edge >= r.points.length) return r;
      const curves = r.points.map((_, i) => (i === edge ? (control ? { ...control } : null) : (r.curves?.[i] ?? null)));
      if (!curves.some((c) => c)) {
        const { curves: _drop, ...rest } = r;
        return rest;
      }
      return { ...r, curves };
    }),
  }));
}
```

In `moveItems`, the moved-wall branch becomes:

```ts
        if (set.has(w.id)) return { ...w, a: add(w.a, delta), b: add(w.b, delta), ...(w.curve ? { curve: add(w.curve, delta) } : {}) };
```

and the moved-room spread (from the labels plan) gains:

```ts
              ...(r.curves ? { curves: r.curves.map((c) => (c ? add(c, delta) : null)) } : {}),
```

**Vertex edits:** `moveVertex` leaves the control point where it is, which keeps the curve's bow while its endpoint moves — accepted behavior, no change needed. Room vertex removal doesn't exist as an op today, so `curves` can't get out of step with `points`.

- [ ] **Step 6: Run to verify they pass**

Run: `cd frontend && npx vitest run test/ops.test.ts`
Expected: PASS (all)

- [ ] **Step 7: Commit**

```bash
git add frontend/src/types.ts frontend/src/project/ops.ts frontend/test/ops.test.ts
git commit -m "feat: add Wall.curve / Room.curves fields and curve ops"
```

---

### Task 3: Make the math follow curves (area, containment, heatmap, RF)

**Files:**
- Modify: `frontend/src/geometry.ts` (`roomLabelAnchor` uses `roomPolyline`)
- Modify: `frontend/src/panel/panes.ts:163` (room area)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (label area text; room containment in `hitTest`)
- Modify: `frontend/src/canvas/tools.ts` (label clamp from the labels plan)
- Modify: `frontend/src/rf/heatmap.ts:31-65`
- Modify: `frontend/src/rf/model.ts` (`toSite`, `WallGrid` feed)
- Test: `frontend/test/rf.test.ts`

**Interfaces:**
- Consumes: `roomPolyline`, `wallPolyline` (Task 1), `wallSegmentsExcludingOpenings` (door plan)

- [ ] **Step 1: Write the failing RF test**

Add inside `describe("model", ...)` in `frontend/test/rf.test.ts`:

```ts
  it("a curved wall attenuates where the curve actually is, not along its chord", () => {
    const p = modelParams(DEFAULT_RF, null);
    // wall from (2,-5) to (2,5) bowed out to x≈4 at its middle (control (6,0) → midpoint (4,0))
    const bowed: Wall = { ...wall("w", 2, -5, 2, 5), curve: { x: 6, y: 0 } };
    // y=0.3 keeps the ray off the sample vertex at t=½ (a ray through a shared
    // vertex of two sampled pieces would count as crossing both)
    const scene = new RfScene(project([floor("g", 0, [bowed])], { c: at("g", 0, 0.3) }), types({ c: "Coordinator" }));
    const free3 = 5 - 40 - 10 * 2.2 * Math.log10(3);
    // receiver at x=3 sits past the chord (x=2) but before the curve (x≈4): no wall crossed
    expect(scene.rssi(scene.emitters[0], "g", { x: 3, y: 0.3 }, 1, p)).toBeCloseTo(free3);
    const free5 = 5 - 40 - 10 * 2.2 * Math.log10(5);
    // receiver at x=5 is beyond the curve: one concrete wall crossed
    expect(scene.rssi(scene.emitters[0], "g", { x: 5, y: 0.3 }, 1, p)).toBeCloseTo(free5 - 15);
  });
```

- [ ] **Step 2: Run to verify it fails**

Run: `cd frontend && npx vitest run test/rf.test.ts -t "curved wall"`
Expected: FAIL (the x=3 receiver currently sees −15 dB from the chord)

- [ ] **Step 3: RF wiring**

In `frontend/src/rf/model.ts`, make `toSite` shift curve control points too:

```ts
function toSite(floor: Floor, o: Pt): Floor {
  if (!o.x && !o.y) return floor;
  return {
    ...floor,
    walls: floor.walls.map((w) => ({ ...w, a: shift(w.a, o), b: shift(w.b, o), ...(w.curve ? { curve: shift(w.curve, o) } : {}) })),
    rooms: floor.rooms.map((r) => ({
      ...r,
      points: r.points.map((pt) => shift(pt, o)),
      ...(r.curves ? { curves: r.curves.map((c) => (c ? shift(c, o) : null)) } : {}),
    })),
  };
}
```

Replace the `WallGrid` feed (set up by the door plan) with a small module-level helper above `RfScene`:

```ts
/** Straight pieces of a wall that carry material: curved walls are sampled, door spans are cut out. */
function rfSegments(w: Wall): Wall[] {
  if (w.curve) {
    const pts = wallPolyline(w);
    const out: Wall[] = [];
    for (let i = 0; i < pts.length - 1; i++) out.push({ ...w, a: pts[i], b: pts[i + 1] });
    return out;
  }
  return wallSegmentsExcludingOpenings(w).map((seg) => ({ ...w, ...seg }));
}
```

and in the constructor: `grid: new WallGrid(floor.walls.flatMap(rfSegments), 1),`. Add `wallPolyline` to the geometry import and `Wall` to the types import.

(Only one segment of a sampled curve is crossed by a given ray in normal cases, so loss is counted once. A ray grazing exactly through a shared sample vertex could count two — `segIntersect` treats touching as crossing — accepted, same as today's behavior where two straight walls meet.)

- [ ] **Step 4: Run RF tests**

Run: `cd frontend && npx vitest run test/rf.test.ts`
Expected: PASS (all)

- [ ] **Step 5: Heatmap masking**

In `frontend/src/rf/heatmap.ts`, build polylines once and use them for bbox and containment:

```ts
  const rooms = floor.rooms.filter((r) => r.points.length >= 3);
  const outlines = rooms.map(roomPolyline);
  ...
  let box = rooms.length
    ? bboxOf(outlines.flat())
    : bboxOf(floor.walls.flatMap((w) => wallPolyline(w)));
  ...
      const inside = rooms.length ? outlines.some((poly) => pointInPolygon(pt, poly)) : true;
```

Import `roomPolyline`, `wallPolyline` from `"../geometry"`.

- [ ] **Step 6: Area and containment in the UI**

- `panes.ts:163` → `polygonArea(roomPolyline(room))`
- `zfp-canvas.ts` `renderRoomLabels` area line → `polygonArea(roomPolyline(r))`
- `zfp-canvas.ts` `hitTest` room containment:

```ts
    const rooms = f.rooms
      .map((r) => ({ r, poly: roomPolyline(r) }))
      .filter(({ poly }) => pointInPolygon(w, poly))
      .sort((a, b) => polygonArea(a.poly) - polygonArea(b.poly));
    if (rooms.length) return { kind: "room", id: rooms[0].r.id };
```

- `geometry.ts` `roomLabelAnchor`: replace `const pts = room.points.map(...)` with `const pts = roomPolyline(room).map((pt) => add(pt, offset));`
- `tools.ts` label drag clamp (labels plan, `SelectTool.move`/`up`): use `roomPolyline(room)` instead of `room.points` in both `pointInPolygon` and `clampToPolygon` calls.

- [ ] **Step 7: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/rf/model.ts frontend/src/rf/heatmap.ts frontend/src/geometry.ts frontend/src/panel/panes.ts frontend/src/canvas/zfp-canvas.ts frontend/src/canvas/tools.ts frontend/test/rf.test.ts
git commit -m "feat: area, containment, heatmap and RF follow curved edges"
```

---

### Task 4: Render curves; curve-aware wall hit-test, snapping, door exclusion

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`renderRooms`, `renderWalls`, `renderGhostFloor`, `hitTest`, `snap`)
- Modify: `frontend/src/canvas/tools.ts` (`DoorTool.nearestWall`)

- [ ] **Step 1: SVG path builders**

In `zfp-canvas.ts`, add module-level helpers (below the imports):

```ts
const roomPath = (r: Room): string => {
  const n = r.points.length;
  let d = `M${r.points[0].x} ${r.points[0].y}`;
  for (let i = 0; i < n; i++) {
    const b = r.points[(i + 1) % n];
    const c = r.curves?.[i];
    d += c ? ` Q${c.x} ${c.y} ${b.x} ${b.y}` : ` L${b.x} ${b.y}`;
  }
  return `${d} Z`;
};

const wallPath = (w: Wall): string => `M${w.a.x} ${w.a.y} Q${w.curve!.x} ${w.curve!.y} ${w.b.x} ${w.b.y}`;
```

- [ ] **Step 2: Rooms**

`renderRooms`:

```ts
      (r) => r.curves
        ? svg`<path class="room ${this.selection.includes(r.id) ? "selected" : ""}" d=${roomPath(r)}></path>`
        : svg`<polygon class="room ${this.selection.includes(r.id) ? "selected" : ""}"
            points=${r.points.map((p) => `${p.x},${p.y}`).join(" ")}></polygon>`,
```

- [ ] **Step 3: Walls**

In `renderWalls`, both `repeat` callbacks branch on `w.curve` *before* the straight logic (which, after the door plan, iterates `wallSegmentsExcludingOpenings`). Selection outline:

```ts
        (w) => w.curve
          ? svg`<path class="wall-sel" d=${wallPath(w)} fill="none" stroke-width=${w.thickness + 6 * px}></path>`
          : svg`<line class="wall-sel" x1=${w.a.x} y1=${w.a.y} x2=${w.b.x} y2=${w.b.y} stroke-width=${w.thickness + 6 * px}></line>`,
```

Body — at the top of the body callback, after `const glass = ...`:

```ts
        if (w.curve) {
          const d = wallPath(w);
          return svg`<path class="wall" d=${d} fill="none" stroke=${m.color} stroke-width=${Math.max(w.thickness, 2 * px)}></path>
            ${glass
              ? svg`<path class="wall-glass" d=${d} fill="none" stroke-width=${Math.max(w.thickness * 0.3, px)}></path>`
              : m.pattern === "dense"
                ? svg`<path class="wall-core" d=${d} fill="none" stroke-width=${Math.max(w.thickness * 0.25, px)}
                    stroke-dasharray=${`${4 * px} ${3 * px}`}></path>`
                : nothing}`;
        }
```

(Confirm the `.wall`/`.wall-glass`/`.wall-core` CSS rules don't depend on being `<line>`: they style `stroke*`, which paths honor; `fill="none"` is set inline because paths fill black by default.)

`renderGhostFloor` (ghost plan): use `roomPath(r)` in a `<path class="ghost-room">` when `r.curves`, and `<path class="ghost-wall" d=...>` with `fill="none"` when `w.curve` — both need the ghost's `dx/dy`, so translate the whole ghost `<g>` instead: change its opening tag to `<g class="ghost-floor" transform=${`translate(${g.dx} ${g.dy})`}>` and drop the per-point `at(...)` shifting, then reuse `roomPath`/`wallPath` directly.

- [ ] **Step 4: Wall hit-test**

In `hitTest`, replace the wall distance with the min over the polyline:

```ts
    for (const wall of f.walls) {
      const pts = wallPolyline(wall);
      let d = Infinity;
      for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distToSegment(w, pts[i], pts[i + 1]));
      const tol = wall.thickness / 2 + HIT_PAD_PX / this._vp.scale;
      if (d <= tol && (!wallHit || d < wallHit.d)) wallHit = { id: wall.id, d };
    }
```

- [ ] **Step 5: Snapping excludes curved wall bodies**

In `snap()`: `walls: opts.gridOnly ? [] : (f?.walls.filter((w) => !w.curve) ?? []),`

- [ ] **Step 6: Doors skip curved walls**

In `tools.ts` `DoorTool.nearestWall`, first line of the loop body: `if (wall.curve) continue;`

- [ ] **Step 7: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts frontend/src/canvas/tools.ts
git commit -m "feat: render curved walls/rooms and make hit-test/snap/doors curve-aware"
```

---

### Task 5: Curve handles in the Select tool

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`CurveRef`, `Hit`, `Drag`, `SelectTool`)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`hitTest`, `renderSelectionHandles`, CSS)
- Modify: `frontend/src/i18n.ts` (hint text)

**Interfaces:**
- Consumes: `curveMidpoint`, `controlFromMidpoint`, `distToSegment` (geometry), `setWallCurve`, `setRoomEdgeCurve` (Task 2)
- Produces: `type CurveRef = { kind: "wall"; id: string } | { kind: "room"; id: string; edge: number }`; `Hit` gains `{ kind: "curve"; ref: CurveRef }`

- [ ] **Step 1: Shared "edge endpoints" lookup**

In `tools.ts`:

```ts
export type CurveRef = { kind: "wall"; id: string } | { kind: "room"; id: string; edge: number };

/** Endpoints and current control point of the edge a curve handle belongs to. */
export function curveEdge(floor: Floor, ref: CurveRef): { a: Pt; b: Pt; control: Pt | null } | null {
  if (ref.kind === "wall") {
    const w = floor.walls.find((x) => x.id === ref.id);
    return w ? { a: w.a, b: w.b, control: w.curve ?? null } : null;
  }
  const r = floor.rooms.find((x) => x.id === ref.id);
  if (!r) return null;
  return { a: r.points[ref.edge], b: r.points[(ref.edge + 1) % r.points.length], control: r.curves?.[ref.edge] ?? null };
}

/** Where a curve handle is drawn: on the curve at t=½, or the chord midpoint when straight. */
export function curveHandlePos(e: { a: Pt; b: Pt; control: Pt | null }): Pt {
  return e.control ? curveMidpoint(e.a, e.b, e.control) : lerp(e.a, e.b, 0.5);
}

/** Apply a dragged handle position: straighten when dropped within `tol` of the chord. */
export function applyCurveHandle(p: Project, floorId: string, ref: CurveRef, e: { a: Pt; b: Pt }, at: Pt, tol: number): Project {
  const control = distToSegment(at, e.a, e.b) <= tol ? undefined : controlFromMidpoint(e.a, e.b, at);
  return ref.kind === "wall"
    ? setWallCurve(p, floorId, ref.id, control)
    : setRoomEdgeCurve(p, floorId, ref.id, ref.edge, control);
}
```

Add `Hit`: `| { kind: "curve"; ref: CurveRef }`, `Drag`: `| { kind: "curve"; ref: CurveRef; startScreen: Pt; moved: boolean }`. Imports: `curveMidpoint`, `controlFromMidpoint`, `distToSegment`, `lerp` (geometry); `setWallCurve`, `setRoomEdgeCurve` (ops).

- [ ] **Step 2: Hit-test and draw the handles**

In `zfp-canvas.ts` `hitTest`, right after the vertex-handle loops (vertex handles win ties because they're checked first):

```ts
    const curveHandles: CurveRef[] = [
      ...f.walls.filter((wl) => this.selection.includes(wl.id) && !wl.openings?.length).map((wl): CurveRef => ({ kind: "wall", id: wl.id })),
      ...f.rooms.filter((r) => this.selection.includes(r.id)).flatMap((r) => r.points.map((_, edge): CurveRef => ({ kind: "room", id: r.id, edge }))),
    ];
    for (const ref of curveHandles) {
      const e = curveEdge(f, ref);
      if (e && dist(toScreen(this._vp, curveHandlePos(e)), s) <= handleTol) return { kind: "curve", ref };
    }
```

(Walls with doors get no handle — they can't be curved.)

In `renderSelectionHandles`, collect the same refs and emit small diamonds (distinct from the square vertex handles):

```ts
    const diamonds = curveHandles.map((ref) => {
      const e = curveEdge(f, ref);
      if (!e) return nothing;
      const c = toScreen(this._vp, curveHandlePos(e));
      return svg`<path class="handle curve" d=${`M${c.x} ${c.y - 6}L${c.x + 6} ${c.y}L${c.x} ${c.y + 6}L${c.x - 6} ${c.y}Z`}></path>`;
    });
```

Factor the `curveHandles` list into a private method `selectedCurveRefs(f: Floor): CurveRef[]` used by both places instead of duplicating it. Add `.handle.curve { opacity: 0.85; }` CSS.

- [ ] **Step 3: Drag in `SelectTool`**

`down`, before the wall/room/item branch:

```ts
    if (hit?.kind === "curve") {
      this.drag = { kind: "curve", ref: hit.ref, startScreen: screen, moved: false };
      return;
    }
```

`move`:

```ts
    } else if (d.kind === "curve") {
      const e = curveEdge(host.floor, d.ref);
      if (e) host.setPreview(applyCurveHandle(host.project, host.floor.id, d.ref, e, world, 8 / host.vp.scale));
    }
```

`up` (after the shared `world`/`setPreview(null)` lines):

```ts
    if (d.kind === "curve") {
      const e = curveEdge(host.floor, d.ref);
      if (e) host.commit((p) => applyCurveHandle(p, host.floor.id, d.ref, e, world, 8 / host.vp.scale));
      return;
    }
```

- [ ] **Step 4: Unit-test `applyCurveHandle`**

Append to `frontend/test/ops.test.ts` (import `applyCurveHandle` from `"../src/canvas/tools"` — the module only imports `lit`, which vitest resolves fine; confirm by checking the other tests don't already avoid importing canvas modules for a reason: `grep -rn "canvas/tools" frontend/test` — `canvas-math.test.ts` may already do it):

```ts
describe("curve handle", () => {
  it("bows when dragged away and straightens when dropped near the chord", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const e = { a: p(0, 0), b: p(4, 0) };
    const ref = { kind: "wall" as const, id: ids[0] };
    const bowed = applyCurveHandle(p1, floorId, ref, e, p(2, 1), 0.2);
    expect(bowed.floors[0].walls[0].curve).toEqual(p(2, 2));
    const straight = applyCurveHandle(bowed, floorId, ref, e, p(2, 0.1), 0.2);
    expect(straight.floors[0].walls[0].curve).toBeUndefined();
  });
});
```

Run: `cd frontend && npx vitest run test/ops.test.ts -t "curve handle"`
Expected: PASS

- [ ] **Step 5: Hint text**

Extend `"hint.select"` in both locales: en `"... · drag the ◆ on an edge to curve it"`, es `"... · arrastrá el ◆ de un borde para curvarlo"` (append to the existing sentence, keep its existing parts).

- [ ] **Step 6: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/i18n.ts frontend/test/ops.test.ts
git commit -m "feat: curve walls and room edges by dragging a midpoint handle"
```

---

### Task 6: Manual verification

- [ ] **Step 1:** `cd frontend && npm run dev`. Select a wall → a ◆ appears mid-wall; drag it → wall bows smoothly; drop it back on the line → straight again. Same for each room edge (area in the inspector changes). Curved wall can't get a door (Doors tool ignores it); a wall with a door shows no ◆. Run RF coverage → the heatmap follows the curve. Move a curved room/wall with arrows → the curve moves with it. Reload → persists.
- [ ] **Step 2:** Commit any fixups (`fix: address manual QA findings for curved edges`), or skip.
