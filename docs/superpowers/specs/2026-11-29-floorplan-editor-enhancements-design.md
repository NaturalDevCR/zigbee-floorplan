# Floorplan editor enhancements — design

Date: 2026-11-29
Status: approved by user, pending spec self-review sign-off

## Overview

Eight related additions to the Z2M floorplan editor (`frontend/src/`), all built on top of
the existing `Project`/`Floor`/`Wall`/`Room` model in [types.ts](../../../frontend/src/types.ts)
and the existing tool/ops/render pattern (`canvas/tools.ts` → `project/ops.ts` →
`canvas/zfp-canvas.ts`). Implemented and shipped in the order below; each is its own
implementation phase/PR so the editor stays usable between them.

1. Movable room labels
2. Background image crop (non-destructive)
3. Floor overlay ("ghost" of another floor, for alignment)
4. Doors (real openings in walls, with material)
5. Furniture items (chairs, tables, sofas, beds, firepit, generic)
6. Curved wall/room edges
7. Sloped roof annotation (2D) + decorative skylight openings
8. Fix: drag-and-drop device placement forces the inspector tab open

All new fields are optional and default to the current behavior, so existing saved
projects keep rendering identically until a user opts into a new feature.

**Out of scope:** 3D rendering/viewing (confirmed with user — roof slope is a 2D plan
annotation only, not a 3D model), roof openings affecting RF calculation (confirmed
visual/documentation only), destructive image cropping (confirmed non-destructive).

## Shared groundwork

### Curve flattening helper (needed by #4's arc rendering math, #6, and reused by #4)

New function in [geometry.ts](../../../frontend/src/geometry.ts):

```ts
/** Sample a quadratic Bezier (a, control, b) into a polyline for math that needs straight segments. */
export function flattenEdge(a: Pt, b: Pt, control: Pt | null | undefined, steps = 12): Pt[]
```

Any geometry function that currently assumes straight `Wall.a`→`Wall.b` or consecutive
`Room.points` must flatten first when a curve is present: area (`polygonArea`), bbox
(`bboxOf`), point-in-polygon, snapping targets, and the RF engine's wall-intersection
test. Each call site flattens locally — `flattenEdge` returns a plain `Pt[]`, so callers
that loop over wall segments or polygon edges just expand one edge into N and continue
with existing straight-segment math. No new "flattened room" type is introduced.

## 1. Movable room labels

**Data model** — [types.ts](../../../frontend/src/types.ts) `Room`:

```ts
export interface Room {
  id: string;
  name: string;
  points: Pt[];
  labelPos?: Pt; // world coords; absent = auto-placed (current behavior)
}
```

**Ops** — new `moveRoomLabel(p: Project, floorId: string, roomId: string, pos: Pt | undefined): Project`
in [ops.ts](../../../frontend/src/project/ops.ts), implemented via the existing
`mapFloor` helper (same shape as `updateRoom`). Passing `undefined` resets to auto.

**Interaction** — in Select tool only (no new tool id). `zfp-canvas.ts` hit-testing gains
a `label` hit kind (checked before `room` body, since the label sits visually on top).
Dragging a label hit:
- computes the new `labelPos` from pointer delta,
- clamps it to stay inside `room.points` (reuse `pointInPolygon`; if the dragged point
  would fall outside, clamp to the nearest point on the polygon boundary — reuse the
  same boundary-clamp logic already used for snap-to-room-interior fallback at
  [zfp-canvas.ts:974](../../../frontend/src/canvas/zfp-canvas.ts)),
- commits via `host.commit((p) => moveRoomLabel(p, floor.id, room.id, pos))` on pointer up,
  previews via `host.setPreview` while dragging (same pattern as `ImageTool`).

Double-click on a label resets it (`moveRoomLabel(..., undefined)`).

**Rendering** — `renderRoomLabels` in zfp-canvas.ts: if `room.labelPos` is set, anchor
there instead of computing the top-left/centroid fallback; area text still renders as a
second line below the name, same as today.

**Error handling** — no new error states; `labelPos` is purely cosmetic and never
invalidates a room. If a room is resized such that a stored `labelPos` ends up outside
the new polygon, the existing in-polygon fallback check (already in `renderRoomLabels`)
re-clamps it to the centroid automatically on next render — no migration needed.

## 2. Background image crop (non-destructive)

**Data model** — `FloorBackground`:

```ts
export interface FloorBackground {
  imageId: string;
  width: number;
  height: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  crop?: { x: number; y: number; w: number; h: number }; // image-pixel space; absent = full image
}
```

**Ops** — `setBackgroundCrop(p: Project, floorId: string, crop: FloorBackground["crop"]): Project`,
same `mapFloor`-over-`updateFloor` shape as `setBackground`.

**Tool** — new `CropTool` (`id: "crop"`) in [tools.ts](../../../frontend/src/canvas/tools.ts),
modeled on the existing `ImageTool`/`RoomTool` pattern:
- on activation, seeds a working rect from `bg.crop` or the full image bounds,
- draws 4 corner handles + 4 edge handles in `overlay()` (same SVG-handle style as
  `renderSelectionHandles`), drag resizes the rect (clamped to the image's natural
  `width`/`height` in pixel space),
- `Enter`/double-click commits `setBackgroundCrop(p, floorId, rect)`, `Escape` cancels
  and restores the pre-edit rect,
- while active, the rest of the image outside the rect is dimmed (lower opacity overlay
  rect) so the user sees what will be cut.

**Rendering** — `renderBackground` in zfp-canvas.ts: when `bg.crop` is set, the `<image>`
keeps its full natural `width*scale`/`height*scale` size but is translated by
`(-crop.x*scale, -crop.y*scale)` and wrapped in a `<clipPath>` whose rect is
`(bg.x, bg.y, crop.w*scale, crop.h*scale)`. `bg.x/bg.y` keep meaning "top-left of the
visible (cropped) area" so `ImageTool` (move) and `contentBox()` need no changes — they
already only look at `bg.x/y` plus the *visible* size, which becomes `crop.w*scale` /
`crop.h*scale` instead of `width*scale`/`height*scale` when a crop is set.

**Error handling** — crop rect is clamped server-side-free (pure client math) to
`[0, width] × [0, height]`; a degenerate rect (w or h ≤ 0) is rejected by the tool before
commit (falls back to the previous rect, same as pressing Escape).

## 3. Floor overlay ("ghost" floor for alignment)

**State** — lives in `zfp-panel.ts` only (not in `Project` — it's a transient view
preference, not saved data... decision: **do** persist it per floor as `Floor.ghostFloorId?:
string`, so the alignment reference survives a reload while you work floor-by-floor; it
is never rendered as part of exports/printouts). Add to `Floor`:

```ts
ghostFloorId?: string; // another floor's id shown as a dim alignment reference
```

**Ops** — `setGhostFloor(p: Project, floorId: string, ghostFloorId: string | undefined): Project`.

**UI** — dropdown in the Background/Layers pane ([panes.ts](../../../frontend/src/panel/panes.ts),
near the existing background section), listing all floors except the current one,
grouped by building, labelled with level (reusing the `↑/↓<level>` tag already built for
cross-floor device info at [zfp-canvas.ts:1056](../../../frontend/src/canvas/zfp-canvas.ts)).

**Rendering** — `zfp-canvas.ts` resolves `ghostFloor = project.floors.find(f => f.id ===
floor.ghostFloorId)` and, if found and its layer toggle is on, computes an offset exactly
like `viewLayers()` does for site view: `{dx, dy} = sameBuilding ? {0,0} : {ghostBuilding.x
- building.x, ghostBuilding.y - building.y}`. New `renderGhostFloor(ghostFloor, dx, dy)`
draws only `<polygon class="ghost-room">` and `<line class="ghost-wall">` (walls flattened
through `flattenEdge` if curved, per the shared groundwork) in a dim gray, dashed,
`pointer-events: none` layer beneath the active floor's own walls/rooms. No labels, no
background image, no devices, no items — confirmed scope.

**Layer toggle** — reuses the existing `_layers` toggle-row mechanism (`toggle("ghost",
"layers.ghost_floor")`), disabled/hidden when no `ghostFloorId` is set.

## 4. Doors (openings in walls)

**Data model** — `Wall` gains openings:

```ts
export interface Opening {
  id: string;
  offset: number; // 0..1, position along the wall from a to b
  width: number; // meters
  material: MaterialId; // reuses the existing wall-material enum/catalog
  swing: "left" | "right" | "none";
}

export interface Wall {
  id: string;
  a: Pt;
  b: Pt;
  thickness: number;
  material: MaterialId;
  curve?: Pt; // see #6
  openings?: Opening[];
}
```

**Ops**:
- `addOpening(p, floorId, wallId, offset, patch?): { project, id }` — default width 0.9m,
  material `"wood"`, swing `"right"`.
- `updateOpening(p, floorId, wallId, openingId, patch: Partial<Omit<Opening, "id">>): Project`.
- `removeOpening(p, floorId, wallId, openingId): Project`.
- `removeItems` (walls/rooms deletion) already removes the whole wall object, so openings
  are deleted implicitly — no change needed there.

**Tool** — new `DoorTool` (`id: "door"`): on `down`, hit-tests against wall segments
(reuses the wall hit-test already in zfp-canvas.ts, extended to project the click point
onto the wall's chord — or its flattened polyline if curved — to get `offset`), then
`addOpening`. The new opening is immediately selected so its property panel (material,
width, swing) shows in the inspector, matching the existing "create → auto-select" pattern
used by `RoomTool.close()`.

**Moving an opening** — in Select tool, an opening handle (small tick mark at its position
on the wall) drags along the wall only: new pointer delta is reprojected onto the wall
chord to recompute `offset`, clamped to `[marginFromEnd, 1 - marginFromEnd]` so the
opening's rect never crosses the wall's endpoints (margin = half the opening width in the
wall's local 0..1 parametrization).

**Rendering** — in `renderWalls`: for each wall with `openings`, split the wall line into
the segments *between* openings (the material-colored "wall" line only draws for those
sub-segments — the opening's own span is skipped, producing the visual gap), then draw:
- a door-frame rect using `MATERIALS[opening.material].color`,
- if `swing !== "none"`, a quarter-circle arc (`<path>` with an `A` command) from the
  hinge side, radius = `opening.width`, consistent with standard architectural door
  symbols.

**RF engine impact** — [rf/engine.ts](../../../frontend/src/rf/engine.ts)'s wall
intersection test must treat the opening's span as "no wall" (full transmission, no
material attenuation) for rays crossing that sub-segment — same split-into-sub-segments
approach as rendering, reused so the two never drift out of sync (new shared helper
`wallSegmentsExcludingOpenings(wall): {a: Pt, b: Pt}[]` in geometry.ts, used by both
`renderWalls` and `rf/engine.ts`).

**Error handling** — `addOpening` rejects (returns the project unchanged, tool shows a
toast) if the wall is shorter than the minimum door width, or if the new opening would
overlap an existing one on the same wall (checked via interval overlap on `[offset -
width/2, offset + width/2]` in the wall's local parametrization).

## 5. Furniture items

**Data model** — new type + `Floor.items`:

```ts
export type ItemType = "chair" | "table" | "sofa" | "bed" | "firepit" | "generic";

export interface Item {
  id: string;
  type: ItemType;
  name: string; // catalog default label, editable (required for "generic")
  x: number;
  y: number;
  width: number;
  depth: number;
  rotation: number; // degrees
}

export interface Floor {
  // ...existing fields
  items: Item[]; // defaults to [] for existing floors via normalizeProject
}
```

**Catalog** — new `frontend/src/items.ts` (parallel to `materials.ts`):
`ITEM_CATALOG: Record<ItemType, { label: I18nKey; defaultWidth: number; defaultDepth: number; icon: string }>`
with sane defaults (chair 0.5×0.5, table 1.2×0.8, sofa 2×0.9, bed 1.4×2, firepit
0.8×0.8 round-rendered-as-square-footprint, generic 1×1).

**Ops** — `addItem(p, floorId, type, pt): { project, id }`, `updateItem(p, floorId, id,
patch: Partial<Omit<Item,"id">>): Project`, folded into the existing `removeItems`/
`moveItems` functions by extending their `set.has(...)` filters to also touch
`f.items` (rename internal usage stays — these two ops already operate on a generic
"selected ids across kinds" model, items slot in the same way rooms do today). Rotation
is a new per-item-only concept: `rotateItem(p, floorId, id, rotation): Project`.

**Tool** — new `ItemTool` (`id: "item"`) parameterized by `ItemType`, click-to-place
(same pattern as `placeAt` for devices): panel shows a small catalog strip (icons), click
one arms placement mode, click on canvas calls `addItem`. Dragging an existing item in
Select tool uses `moveItems` like walls/rooms. A new rotation handle (small circular grip
offset from one corner, consistent in spirit with the existing vertex-handle squares)
drives `rotateItem`; width/depth are edited as numeric fields in the inspector panel
(not drag-resized, to keep the first version simple) — "generic" items additionally show
an editable name field.

**Rendering** — new `renderItems(f)` in zfp-canvas.ts: a `<g transform="rotate(...)
translate(...)">` per item containing a rect (`width`×`depth`, centered), a small catalog
icon (new icons added to [ui/icons.ts](../../../frontend/src/ui/icons.ts) for chair/
table/sofa/bed/firepit/generic — reuse mdi-style paths), and the name as text below the
icon, hidden under the same zoom threshold `renderRoomLabels` already uses
(`this._vp.scale < 14`).

**Error handling** — none beyond standard commit/undo; items have no material/thickness
so there's nothing to validate beyond width/depth > 0 (inspector number inputs clamp to a
minimum of 0.1m).

## 6. Curved wall/room edges

**Data model**:

```ts
export interface Wall {
  // ...
  curve?: Pt; // quadratic-bezier control point, world coords; absent = straight
}

export interface Room {
  id: string;
  name: string;
  points: Pt[];
  labelPos?: Pt;
  curves?: (Pt | null)[]; // curves[i] bows the edge points[i] -> points[(i+1) % points.length]; absent/null entry = straight
}
```

**Ops** — `setWallCurve(p, floorId, wallId, control: Pt | undefined): Project`;
`setRoomEdgeCurve(p, floorId, roomId, edgeIndex, control: Pt | undefined): Project`
(writes into `curves[edgeIndex]`, growing/padding the array with `null`s as needed, same
defensive pattern as any sparse-array write elsewhere in `ops.ts`).

**Interaction** — Select tool gains a new handle type at each edge's midpoint (computed
on the current control point if curved, else the chord midpoint). Dragging it:
- sets the control point to the drag position directly (what-you-see-is-what-you-get —
  no bulge-factor math exposed to the user),
- if dropped within `snapTol` of the straight chord, clears the curve (back to `undefined`/`null`).

**Geometry** — every function that walks `Wall.a→b` or consecutive `Room.points` for
math (not rendering) is updated to flatten first via the shared `flattenEdge` helper
(see Shared groundwork): `polygonArea`, `bboxOf` usage on rooms, `pointInPolygon`,
snapping candidates (`snapping.ts`), and the RF engine's wall-crossing test
(`rf/engine.ts`, same call site that will also consume `wallSegmentsExcludingOpenings`
from #4 — the two combine naturally: flatten each opening-free sub-segment).

**Rendering** — walls/room edges render as `<path d="M a.x,a.y Q control.x,control.y
b.x,b.y">` when curved, falling back to the current `<line>`/`<polygon>` when not — kept
as two branches rather than always using `<path>`, so straight geometry (the overwhelming
common case) is unaffected byte-for-byte.

**Snapping** — curved edges contribute only their two endpoints and the control-point
handle to the snap-candidate set; no snapping to arbitrary points along the arc (matches
the earlier decision to keep snapping cheap and predictable).

## 7. Sloped roof annotation (2D) + skylights

**Data model** — `Room` gains:

```ts
export interface RoofOpening {
  id: string;
  points: Pt[]; // small polygon within the room, documentation only
}

export interface Roof {
  shape: "flat" | "shed" | "gable";
  lowHeight: number; // meters, at the eave
  highHeight: number; // meters, at the ridge (ignored/equal to lowHeight when shape = "flat")
  ridgeAngleDeg: number; // direction of the ridge line, 0 = along +x
  openings?: RoofOpening[];
}

export interface Room {
  // ...
  roof?: Roof; // absent = flat at floor.height, current behavior
}
```

**Ops** — `setRoomRoof(p, floorId, roomId, roof: Roof | undefined): Project`;
`addRoofOpening`/`removeRoofOpening` nested the same way `addRoom`/`removeItems` work
today, keyed by `(roomId, openingId)`.

**UI** — new "Roof" section in the room inspector panel (`panes.ts`, same section-title
style as the existing Background section): shape selector (flat/shed/gable radio or
select), two numeric height fields (hidden/disabled for "flat"), a ridge-angle numeric
field. A draggable arrow overlay on the canvas (visible only while a room with a roof is
selected and the Roof panel is open) lets you set the angle visually by dragging its tip;
dragging updates `ridgeAngleDeg = atan2(...)` in real time via `host.setPreview`.

**Skylights** — small nested polygon tool (same close-on-click-near-start /
Enter-to-close pattern as `RoomTool`), only reachable from the Roof panel's "add
skylight" button, constrained to start/stay inside the parent room's polygon (points
outside are clamped the same way the label-position clamp in #1 works).

**Rendering** — `renderRoofAnnotation(room)`: a dashed ridge line through the room's
centroid at `ridgeAngleDeg`, a small arrow at one end indicating the "high" direction,
and `lowHeight`/`highHeight` printed as small text near each end. Skylights render as a
lighter-fill polygon with a small icon, using the same under-zoom-threshold hide rule as
labels/items. None of this feeds `rf/engine.ts` — confirmed visual/documentation only.

**Error handling** — the inspector clamps `highHeight` to `lowHeight` whenever an edit
would make it lower (never swaps the two fields). `shape: "flat"` greys out (disables,
does not clear) the `highHeight`/`ridgeAngleDeg` inputs, so switching back from "flat" to
"gable" restores the previous values instead of defaulting them.

## 8. Fix: drag-and-drop device placement forces inspector open

**Root cause** — [zfp-canvas.ts:849](../../../frontend/src/canvas/zfp-canvas.ts) emits
`zfp-select` right after a drag-and-drop placement, which `zfp-panel.ts:934` turns into
`this._tab = "inspector"`, yanking focus away from the device list the user is dragging
from, mid multi-device placement.

**Fix** — remove that `zfp-select` emit in `onDrop` (zfp-canvas.ts), matching the
existing click-to-place path (`onPointerDown`'s `this.placing` branch), which already
places without forcing a selection/tab change. The device is still placed and visible on
the canvas immediately; the user can click it afterward to inspect/edit height or
tx-power, same as any other placed device.

**Testing** — manual verification via the dev server (drag two devices from the list in
a row, confirm the drawer stays on the devices tab both times); no automated test exists
today for `zfp-canvas.ts` pointer/drag events (see Testing strategy below), so none is
added for this one-line fix.

## Testing strategy (all items)

- **Pure functions** (`ops.ts`, `geometry.ts` additions) get unit tests in
  `frontend/test/ops.test.ts` / `geometry.test.ts` / a new `items.test.ts`, following the
  existing style (plain input/output assertions, no DOM).
- **Curve flattening** (#6) gets dedicated tests in `geometry.test.ts`: straight-edge
  equivalence (no curve = same result as today), area of a known bowed shape against a
  hand-computed approximation, and RF ray-intersection through a curved wall vs. its
  flattened straight-segment equivalent.
- **RF engine impact** (#4 openings, #6 curves) gets tests in `rf.test.ts`: a ray through
  an opening should see zero wall attenuation; a ray through a curved wall should see
  attenuation comparable to an equivalent straight wall of the same material/thickness.
- **Backward compatibility**: `ops.test.ts` gets a round-trip test loading a pre-existing
  (old-shape) saved project through `normalizeProject` and asserting all new optional
  fields come back `undefined`/`[]` and rendering-affecting defaults match current
  behavior exactly.
- Canvas/tool interaction (drag handles, tool activation) is not unit-testable with the
  current test setup (no DOM/canvas harness in `frontend/test/`) — verified manually via
  the dev server (`frontend/dev`) per feature, per this project's existing convention (no
  existing tool in `tools.ts` has dedicated interaction tests either).

## Migration / backward compatibility

Every new field across all 8 items is optional (`?:`) with "absent = current behavior."
`normalizeProject` in `ops.ts` gets one addition: default `items: []` for floors loaded
from projects saved before this work (same pattern already used there for other
array fields). No other field needs a default since `undefined` is itself the
backward-compatible default for all of them.
