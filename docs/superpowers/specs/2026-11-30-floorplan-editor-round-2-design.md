# Floorplan editor — round 2 design

Date: 2026-11-30. Target release: 0.3.0.

User feedback after 0.2.0, ten items. Snap symptoms confirmed by the user: points don't land on the visible grid lines, lengths come out inexact (2.98 m instead of 3 m), and snapping grabs walls/vertices the user didn't want.

## Global constraints

- Old saved projects load and render identically, except for the intended visual change to wall joins (feature F). Every new field is optional and validated in `normalizeProject`; hostile JSON is clamped or dropped, never thrown.
- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Every model change is an immutable op in `frontend/src/project/ops.ts` with Vitest coverage; one user gesture = one undo step.
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The RF worker request (`rfProject`) only carries fields the RF model reads. Wall `height` is one of them; text labels are not.

---

## A. Half walls (wall height)

- `Wall.height?: number` — meters above the floor. Absent = full height (the floor's `height`). Normalize: finite, clamp to [0.1, 20]; values ≥ floor height are dropped (full).
- Inspector (walls section): "Altura" number field, placeholder = floor height ("completa"). Multi-selection edits all; mixed values show "—". Clearing the field restores full height.
- Wall tool options: same "Altura" field for new walls (default full), kept in panel prefs like thickness/material.
- RF: `WallGrid` segments carry `top` (absolute z = floor elevation + wall height, or +∞ for full). When a ray crosses a wall segment at parameter t, compute the ray's z at t (linear between transmitter and receiver absolute heights); if z > top, the wall adds no attenuation. Full walls behave exactly as today.
- Render: half walls use the material color at 55% opacity with a dashed centerline, so they read as "low wall" at a glance. Measurements layer (I) shows "h 1.0 m" next to the length label.

## B. Door opening side

- `Opening.flip?: boolean` — leaf opens to the other side of the wall (mirrors the swing across the wall line). Absent/false = today's side.
- `doorSymbol` uses `normal × (flip ? -1 : 1)`.
- Inspector: per opening, replace the swing select with two controls: "Bisagra" (Izquierda / Derecha / Sin hoja) and an "Invertir lado" toggle button showing which side it opens to. Canvas shortcut: double-click a door handle in Select flips the side (one undo step).

## C. Free text labels

- `Floor.labels?: TextLabel[]`, `TextLabel = { id, text, x, y, size, rotation }`. `size` = text height in meters (default 0.3, clamp [0.05, 5]); `rotation` degrees, wrapped to [0, 360). Text trimmed, max 200 chars; empty text drops the label. Cap 500 labels per floor on load.
- New tool "Texto" (icon `mdiFormatText`, shortcut T): click places a label "Texto", selects it, switches to Select and focuses the inspector text field.
- Rendered in world units (scales with zoom, like a drawing), with a background-colored halo for legibility; hidden when its screen height < 5 px.
- Select tool: hit test by rotated bounding box; part of marquee, group move/rotate (G, H), Delete, Ctrl+D duplicate, arrow nudge.
- Inspector: text, size, rotation.
- Layer: "Etiquetas" (I).

## D. Rotate selection (rooms included)

- One rotate handle for any selection that contains geometry (walls, rooms, items, text labels, devices): a circle 28 px above the top-center of the selection's bounding box, joined by a thin stem. It replaces the item-only rotate handle.
- Drag rotates around the bounding-box center, snapping to 15°; Shift = free. Preview while dragging shows the angle.
- Inspector: a "Selección" row with "↺ 90°" and "↻ 90°" buttons whenever the selection has geometry.
- Op `rotateSelection(p, floorId, ids, center, deg)`: walls (endpoints, curve control), rooms (points, labelPos, curves, roof skylights, `ridgeAngle += deg` wrapped), items (center, `rotation += deg`), text labels (position, rotation), placed devices on that floor (position). Unselected walls sharing an endpoint with a rotated wall follow it (same rule as `moveItems`). Openings keep their offsets.

## E. Precise snapping

Snap rules (`canvas/snapping.ts`), replacing the current ones:

1. Vertex snap (wall ends and room points) within 8 px — only when "Objetos" snapping is on.
2. Wall snap — only when "Objetos" is on: the cursor near a straight wall snaps to the point where that wall crosses the nearest grid line (so it stays on the grid); never to an arbitrary projection.
3. Axis lock from the anchor (drawing tools only): within 8 px of the horizontal or vertical line through the anchor, keep the anchor's coordinate and grid-snap the other. The 15° angle snap is removed (it produced off-grid points).
4. Otherwise the nearest grid point.

- Shift = no snapping at all (unchanged). Tool options get two toggles, "Grilla" and "Objetos", persisted in prefs (default both on). With "Grilla" off, points are free except vertex/wall snaps.
- Grid drawing: minor lines are drawn at the snap step whenever that step is ≥ 6 px on screen; when zoomed out further, the grid shows lines at the next legible multiple and the snap indicator shows the snapped point, plus a small "x, y" readout next to the cursor while drawing.
- Devices and furniture snap their center to the grid (Shift = free) instead of the fixed 5 cm rounding.
- Wall rendering ends exactly at the endpoints (no square-cap overhang; joins come from F), so drawn and measured lengths match.
- Inspector: a single straight wall's "Largo" becomes editable; it moves end `b` along the wall's direction, and walls attached to `b` follow.

## F. Clean wall joins

- New pure module `frontend/src/wall-joins.ts`: `wallOutlines(walls): Map<wallId, Pt[][]>` returns, per wall, the outline polygons of its solid pieces (split at openings).
- Junctions: wall ends within `SAME_POINT` form a node. Incident ends are sorted by angle; each consecutive pair's facing offset lines (±thickness/2) are intersected to get the shared corner (miter). Miter longer than 3× the half-thickness falls back to a bevel. A single end gets a square (butt) end exactly at the endpoint. Collinear ends (angle < 1°) use the perpendicular.
- T-junctions: a wall end lying on another wall's body (not its ends, within that wall's half-thickness) is trimmed/extended to the near face of that wall.
- Curved walls use their flattened polyline; end directions come from the first/last segment.
- Rendering draws each piece as a filled polygon in the material color (no stroke); glass/dense patterns keep their centerline overlays clipped to the wall's pieces. The selection halo stays a stroke.
- Tests: L corner, T junction, X crossing of four ends, different thicknesses, acute angle bevel, door split pieces, collinear continuation.

## G. Group move

- Pressing on any member of a multi-selection (wall, room, item, text label, device) starts a move of the whole selection — geometry, text labels and devices together, one undo step, grid-snapped delta (Shift = free).
- Vertex and ◆ curve handles are active only when the selection is exactly one wall or one room; with a multi-selection they don't intercept the press.
- Pressing on an unselected entity selects it (Shift adds) and moves it, as today.
- Arrow-key nudge and Ctrl+D already cover the selection; they include text labels.

## H. Messages without overlap

- The canvas overlay becomes a CSS grid: top row = [left controls | notices | right controls], bottom row = [— | hint + toasts | zoom]. Banners live in the top-center cell, stack vertically, wrap their text (no fixed `max-content`) and never sit under the layers/tool-options column or the drawer toggle.
- Toasts and the tool hint share one bottom-center stack (toasts above the hint), so they can't cover each other. `zfp-toast` stops positioning itself absolutely; the panel places it.
- The "N devices have no link data" banner gets a close button (hidden for the rest of the session).
- Narrow layout keeps the same cells collapsed into one column.

## I. Layers: devices, labels, measurements

`Layers` gains `devices` and `measurements`; meaning of each toggle:

- **Dispositivos** (`devices`): device markers and their names. Off also hides links and suggestions (they're drawn between devices); their toggles show disabled.
- **Etiquetas** (`labels`): room names, free text labels, device names, link LQI numbers (as today).
- **Medidas** (`measurements`): wall length labels, wall heights for half walls, room areas, and areas of regions enclosed by walls (J). Room area moves out of the room label into this layer; with labels off and measurements on, the area shows alone at the label anchor.
- Old prefs without the new keys default both to on. The Lovelace card accepts `devices` and `measurements` in `layers`; default card layers add `devices`, not `measurements`.

Wall length labels: centered on each straight wall (curves: at the curve midpoint, showing the arc length), parallel to it, flipped to stay upright, offset to one side; shown when the label fits within the wall's on-screen length; formatted like "3.25 m" (2 decimals, trailing zeros trimmed).

## J. Areas of rooms formed by walls

- New pure module `frontend/src/wall-faces.ts`: `wallFaces(walls): Pt[][]` builds a planar graph from wall centerlines (curves flattened), splitting walls at crossings and T-junctions (end within half-thickness of another wall's body), and returns the bounded faces (outer face dropped, faces < 0.25 m² dropped).
- Measurements layer: each face not already represented by a Room (a room whose polygon contains the face's interior point and whose area is within 5%) shows its area at an interior point, styled lighter than room areas.
- Room tool: when not mid-drawing, hovering a face highlights it; double-click creates a Room with that polygon (centerline), named with the next default room name, then selects it.
- Recomputed with memoization keyed on the walls array identity.

## Out of scope

- Area to inner wall faces (net area); areas are measured on wall centerlines.
- 3D view of half walls; ceiling-height RF effects beyond wall tops.
