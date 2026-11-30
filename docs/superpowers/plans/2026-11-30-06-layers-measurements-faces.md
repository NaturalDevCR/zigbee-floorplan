# Layers (Devices, Labels, Measurements) and Wall-Face Areas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add "Dispositivos" and "Medidas" layers (wall lengths, half-wall heights, room areas, areas of wall-enclosed regions) to the panel and the Lovelace card, and let the Room tool turn a wall-enclosed region into a room with a double-click.

**Architecture:** Three new pure modules carry all the logic and are unit-tested: `layers.ts` (the `Layers` shape, prefs normalization, card layer lists with pre-0.3 compatibility), `measurements.ts` (`formatLength`, `wallDimension` placement of a wall's length label) and `wall-faces.ts` (planar graph of wall centerlines → bounded faces, memoized on the walls array). `zfp-canvas.ts` only gates and draws what those return; `RoomTool` uses `wall-faces.ts` for hover/double-click; the panel and card consume `layers.ts`.

**Tech Stack:** TypeScript, Lit, Vitest

## Global Constraints

- Old saved projects load and render identically, except for the intended visual change to wall joins (feature F). Every new field is optional and validated in `normalizeProject`; hostile JSON is clamped or dropped, never thrown.
- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Every model change is an immutable op in `frontend/src/project/ops.ts` with Vitest coverage; one user gesture = one undo step.
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The RF worker request (`rfProject`) only carries fields the RF model reads. Wall `height` is one of them; text labels are not.

Section-specific requirements (spec I and J), binding:

- `Layers` gains `devices` and `measurements`. **Dispositivos** (`devices`): device markers and their names; off also hides links and suggestions, whose toggles show disabled. **Etiquetas** (`labels`): room names, free text labels, device names, link LQI numbers (as today). **Medidas** (`measurements`): wall length labels, wall heights for half walls, room areas, areas of regions enclosed by walls. Room area moves out of the room label into this layer; with labels off and measurements on, the area shows alone at the label anchor.
- Old prefs without the new keys default both to on. The Lovelace card accepts `devices` and `measurements` in `layers`; default card layers add `devices`, not `measurements`.
- Wall length labels: centered on each straight wall (curves: at the curve midpoint, showing the arc length), parallel to it, flipped to stay upright, offset to one side; shown when the label fits within the wall's on-screen length; formatted like "3.25 m" (2 decimals, trailing zeros trimmed).
- `wallFaces(walls): Pt[][]` builds a planar graph from wall centerlines (curves flattened), splitting walls at crossings and T-junctions (end within half-thickness of another wall's body), and returns the bounded faces (outer face dropped, faces < 0.25 m² dropped). Recomputed with memoization keyed on the walls array identity.
- Each face not already represented by a Room (a room whose polygon contains the face's interior point and whose area is within 5%) shows its area at an interior point, styled lighter than room areas.
- Room tool: when not mid-drawing, hovering a face highlights it; double-click creates a Room with that polygon (centerline), named with the next default room name, then selects it.

**Dependencies on earlier plans (all run before this one):**

- Plan 03 exports `wallHeightLabel(wall: Wall, floor: Floor): string | null` from `frontend/src/geometry.ts` (e.g. `"h 1.0 m"` for a half wall, `null` for a full-height wall). Task 4 calls it. Before Task 4, run `cd frontend && grep -n "export function wallHeightLabel" src/geometry.ts`; it must print one line. If it doesn't, stop and report — plan 03 has not landed.
- Plan 04 draws free text labels (`Floor.labels`) gated on `this.layers.labels` in `zfp-canvas.ts`. Leave that gating exactly as plan 04 wrote it; this plan only changes the room-label, links, suggestions and devices lines of `render()`.
- Plans 01/04/05 may have edited `hitTest`, `marqueeSelect`, `SelectTool` and the `hint.room` strings. The edits below are anchored on small blocks (device hit loop, the placements loop in `marqueeSelect`, the `RoomTool` class); if surrounding code moved, apply the same change to the block with the same role.

**Decisions taken where the spec is silent:**

- Card compatibility: card layer lists written before 0.3.0 contain neither `devices` nor `measurements` (every card added through the UI got an explicit list from `getStubConfig`). Such a list keeps devices visible, so existing dashboards render identically. A list that names either new key is taken literally. Consequence: "devices off + measurements off" on a card shows devices; the editor shows "devices" checked in that case, consistent with what the card draws.
- Devices layer off also makes devices non-hit-testable (no click/drag/hover on invisible markers) and keeps them out of marquee selections. Starting to place a device or "locate" from the device list turns the layer back on.
- Wall-face hover and double-click only consider faces no room already covers (same 5% rule), so double-clicking can't create duplicate rooms.
- Faces are measured on the full graph: an island (a separate wall loop inside a room) is not subtracted from the surrounding face's area (net area is out of scope).
- Half-wall height joins the length label as `"3.25 m · h 1.0 m"`.

---

### Task 1: Layer model, prefs normalization and card layer lists

**Files:**
- Create: `frontend/src/layers.ts`
- Test: `frontend/test/layers.test.ts`
- Modify: `frontend/src/canvas/zfp-canvas.ts` (lines 66-84: move `Layers`/`DEFAULT_LAYERS` out, re-export)
- Modify: `frontend/src/panel/zfp-panel.ts` (line 3 import; line 204 prefs load)
- Modify: `frontend/src/card/zfp-card.ts` (lines 3, 16, 32-34, 211-214)
- Modify: `frontend/src/card/card-editor.ts` (lines 5, 104-112)
- Modify: `frontend/src/i18n.ts` (`en` and `es` blocks, next to `layers.roof`)

**Interfaces:**
- Produces (in `frontend/src/layers.ts`):
  - `interface Layers { heatmap; devices; links; labels; measurements; background; suggestions; ghost; roof }` (all `boolean`) — `Layers.devices`, `Layers.measurements` are new
  - `DEFAULT_LAYERS: Layers` (everything `true`)
  - `normalizeLayers(raw: unknown): Layers`
  - `type CardLayer = keyof Layers`, `ALL_CARD_LAYERS: CardLayer[]`, `DEFAULT_CARD_LAYERS: CardLayer[]`
  - `effectiveCardLayerList(list: readonly CardLayer[] | undefined): CardLayer[]`
  - `cardLayers(list: readonly CardLayer[] | undefined): Layers`
- `zfp-canvas.ts` keeps exporting `Layers` and `DEFAULT_LAYERS` (re-export); `zfp-card.ts` keeps exporting `ALL_CARD_LAYERS`, `DEFAULT_CARD_LAYERS`, `CardLayer` (re-export).
- i18n keys: `layers.devices`, `layers.measurements`.

- [ ] **Step 1: Write the failing test**

Create `frontend/test/layers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  ALL_CARD_LAYERS,
  cardLayers,
  DEFAULT_CARD_LAYERS,
  DEFAULT_LAYERS,
  effectiveCardLayerList,
  normalizeLayers,
} from "../src/layers";

describe("normalizeLayers", () => {
  it("defaults everything, devices and measurements included", () => {
    expect(normalizeLayers(undefined)).toEqual(DEFAULT_LAYERS);
    expect(DEFAULT_LAYERS.devices).toBe(true);
    expect(DEFAULT_LAYERS.measurements).toBe(true);
  });

  it("turns the new layers on for prefs saved before they existed", () => {
    const old = { heatmap: false, links: true, labels: false, background: true, suggestions: false, ghost: true, roof: true };
    expect(normalizeLayers(old)).toEqual({ ...old, devices: true, measurements: true });
  });

  it("drops non-boolean values and unknown keys", () => {
    const out = normalizeLayers({ devices: "no", labels: 0, heatmap: false, measurements: null, extra: true });
    expect(out).toEqual({ ...DEFAULT_LAYERS, heatmap: false });
    expect("extra" in out).toBe(false);
  });

  it("ignores prefs that aren't an object", () => {
    for (const raw of [null, "x", 3, true, [false]]) expect(normalizeLayers(raw)).toEqual(DEFAULT_LAYERS);
  });
});

describe("card layers", () => {
  it("accepts devices and measurements; ghost isn't a card layer", () => {
    expect(ALL_CARD_LAYERS).toContain("devices");
    expect(ALL_CARD_LAYERS).toContain("measurements");
    expect(ALL_CARD_LAYERS).not.toContain("ghost");
  });

  it("defaults add devices but not measurements", () => {
    expect(DEFAULT_CARD_LAYERS).toContain("devices");
    expect(DEFAULT_CARD_LAYERS).not.toContain("measurements");
    const l = cardLayers(undefined);
    expect(l.devices).toBe(true);
    expect(l.measurements).toBe(false);
    expect(l.suggestions).toBe(false);
    expect(l.ghost).toBe(false);
  });

  it("keeps devices on for a list saved before 0.3.0", () => {
    const l = cardLayers(["heatmap", "labels"]);
    expect(l).toMatchObject({ heatmap: true, labels: true, devices: true, measurements: false, links: false });
    expect(cardLayers([]).devices).toBe(true);
    expect(effectiveCardLayerList(["heatmap"])).toEqual(["heatmap", "devices"]);
  });

  it("takes a new-style list literally", () => {
    expect(cardLayers(["measurements"])).toMatchObject({ devices: false, measurements: true });
    expect(cardLayers(["devices"])).toMatchObject({ devices: true, measurements: false });
    expect(effectiveCardLayerList(["labels", "measurements"])).toEqual(["labels", "measurements"]);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/layers.test.ts`
Expected: FAIL — `Failed to resolve import "../src/layers"`.

- [ ] **Step 3: Implement**

Create `frontend/src/layers.ts`:

```ts
/** Which overlays the plan view draws. */
export interface Layers {
  heatmap: boolean;
  /** device markers and their names; off also hides links and suggestions */
  devices: boolean;
  links: boolean;
  /** room names, free text labels, device names, link LQI numbers */
  labels: boolean;
  /** wall lengths/heights, room areas, areas of wall-enclosed regions */
  measurements: boolean;
  background: boolean;
  suggestions: boolean;
  ghost: boolean;
  roof: boolean;
}

export const DEFAULT_LAYERS: Layers = {
  heatmap: true,
  devices: true,
  links: true,
  labels: true,
  measurements: true,
  background: true,
  suggestions: true,
  ghost: true,
  roof: true,
};

/** Saved panel prefs → Layers: known keys must be booleans, anything missing or malformed takes its default. */
export function normalizeLayers(raw: unknown): Layers {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: Layers = { ...DEFAULT_LAYERS };
  for (const key of Object.keys(DEFAULT_LAYERS) as (keyof Layers)[]) {
    if (typeof src[key] === "boolean") out[key] = src[key] as boolean;
  }
  return out;
}

export type CardLayer = keyof Layers;

/** Layers the Lovelace card can show; "ghost" is an editing aid and stays off. */
export const ALL_CARD_LAYERS: CardLayer[] = [
  "heatmap",
  "devices",
  "links",
  "labels",
  "measurements",
  "background",
  "suggestions",
  "roof",
];
export const DEFAULT_CARD_LAYERS: CardLayer[] = ["heatmap", "devices", "links", "labels", "background", "roof"];

/** A card's layer list as it takes effect. Lists written before 0.3.0 name neither "devices"
 * nor "measurements"; devices were always drawn then, so such a list keeps them. */
export function effectiveCardLayerList(list: readonly CardLayer[] | undefined): CardLayer[] {
  const l = list ?? DEFAULT_CARD_LAYERS;
  return l.includes("devices") || l.includes("measurements") ? [...l] : [...l, "devices"];
}

export function cardLayers(list: readonly CardLayer[] | undefined): Layers {
  const on = new Set(effectiveCardLayerList(list));
  const out = { ...DEFAULT_LAYERS };
  for (const key of Object.keys(out) as (keyof Layers)[]) out[key] = key !== "ghost" && on.has(key);
  return out;
}
```

In `frontend/src/canvas/zfp-canvas.ts`:

1. Add next to the other `../` imports (after `import { MATERIALS } from "../materials";` is fine):

```ts
import { DEFAULT_LAYERS, type Layers } from "../layers";
```

2. Delete the whole `export interface Layers { … }` and `export const DEFAULT_LAYERS: Layers = { … };` blocks (today lines 66-84) and put in their place:

```ts
export { DEFAULT_LAYERS, type Layers } from "../layers";
```

In `frontend/src/panel/zfp-panel.ts`:

1. Replace line 3

```ts
import { DEFAULT_LAYERS, type Layers, type SiteView, type ZfpCanvas } from "../canvas/zfp-canvas";
```

with

```ts
import type { SiteView, ZfpCanvas } from "../canvas/zfp-canvas";
import { normalizeLayers, type Layers } from "../layers";
```

2. In the constructor replace `this._layers = { ...DEFAULT_LAYERS, ...prefs.layers };` with:

```ts
    this._layers = normalizeLayers(prefs.layers);
```

In `frontend/src/card/zfp-card.ts`:

1. Replace `import type { Layers, SiteView, ZfpCanvas } from "../canvas/zfp-canvas";` with `import type { SiteView, ZfpCanvas } from "../canvas/zfp-canvas";`.
2. After `import { controls, tokens } from "../ui/styles";` add:

```ts
import { ALL_CARD_LAYERS, cardLayers, DEFAULT_CARD_LAYERS, type CardLayer, type Layers } from "../layers";

export { ALL_CARD_LAYERS, DEFAULT_CARD_LAYERS, type CardLayer } from "../layers";
```

3. Delete `export type CardLayer = keyof Layers;` and the three lines

```ts
/** Layers the card can show; "ghost" is an editing aid and stays off. */
export const ALL_CARD_LAYERS: CardLayer[] = ["heatmap", "links", "labels", "background", "suggestions", "roof"];
export const DEFAULT_CARD_LAYERS: CardLayer[] = ["heatmap", "links", "labels", "background", "roof"];
```

4. Replace the body of `layers()`:

```ts
  private layers(): Layers {
    return cardLayers(this._config?.layers);
  }
```

(`setConfig` keeps validating with `ALL_CARD_LAYERS`, which now accepts `devices` and `measurements`; `getStubConfig` keeps returning `DEFAULT_CARD_LAYERS`, which now includes `devices`.)

In `frontend/src/card/card-editor.ts`:

1. Replace `import { ALL_CARD_LAYERS, DEFAULT_CARD_LAYERS, type CardConfig } from "./zfp-card";` with:

```ts
import { effectiveCardLayerList } from "../layers";
import { ALL_CARD_LAYERS, type CardConfig } from "./zfp-card";
```

2. Replace the `data` object:

```ts
    const data = {
      height: 420,
      links: "tree",
      show_floor_tabs: true,
      ...this._config,
      // pre-0.3.0 lists show "devices" checked, matching what the card draws
      layers: effectiveCardLayerList(this._config.layers),
      floor: this._config.floor ?? "",
      building: this._config.building ?? "",
    };
```

In `frontend/src/i18n.ts`, after `"layers.roof": "Roofs",` in `en` add:

```ts
  "layers.devices": "Devices",
  "layers.measurements": "Measurements",
```

and after `"layers.roof": "Techos",` in `es` add:

```ts
  "layers.devices": "Dispositivos",
  "layers.measurements": "Medidas",
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `cd frontend && npx vitest run test/layers.test.ts` → PASS (8 tests).
Then: `npm run typecheck && npm test` → no errors, all tests pass.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/layers.ts frontend/test/layers.test.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts frontend/src/card/zfp-card.ts frontend/src/card/card-editor.ts frontend/src/i18n.ts
git commit -m "feat: devices and measurements layers in the layer model, prefs and card config

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Devices layer — hide markers, links and suggestions

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`ToolHost` lines 77-96; `marqueeSelect` lines 521-535)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (`host()` ~line 559; `hitTest` lines 613-618; `render()` lines 1036-1040)
- Modify: `frontend/src/panel/zfp-panel.ts` (`locate` line 680; `startPlacing` line 1130; drawer `@zfp-place` line 1162; `renderLayers` lines 1015-1030; styles after `.layer-row:hover` ~line 1603)
- Modify: `frontend/src/card/zfp-card.ts` (`onChange` lines 154-163)
- Test: `frontend/test/select-tool.test.ts`

**Interfaces:**
- Consumes: `Layers.devices` (Task 1).
- Produces: `ToolHost.devicesHidden?: boolean` (optional, so existing fake hosts still type-check); `ZigbeeFloorplanPanel.revealDevices(): void` (private).

- [ ] **Step 1: Write the failing test**

In `frontend/test/select-tool.test.ts` add `placeDevice` to the `"../src/project/ops"` import (keep the names sorted: `…, createProject, placeDevice, setRoomEdgeCurve, setWallCurve`) and append at the end of the file:

```ts
describe("SelectTool marquee with the devices layer off", () => {
  it("leaves hidden devices out of the selection", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
    const q = placeDevice(p1, "0xabc", { floorId, x: 1, y: 1, height: 1 });
    const drag = (host: ToolHost) => {
      const tool = new SelectTool();
      tool.down(ev(p(-1, -1)), host);
      tool.move(ev(p(3, 3)), host);
      tool.up(ev(p(3, 3)), host);
    };
    const shown = fakeHost(q, floorId);
    drag(shown.host);
    expect(shown.state.selection.sort()).toEqual([ids[0], "dev:0xabc"].sort());
    const hidden = fakeHost(q, floorId);
    drag({ ...hidden.host, devicesHidden: true });
    expect(hidden.state.selection).toEqual([ids[0]]);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/select-tool.test.ts`
Expected: FAIL — `expected [ 'dev:0xabc', '<wall id>' ] to deeply equal [ '<wall id>' ]` (the hidden device is still marquee-selected).

- [ ] **Step 3: Implement**

In `frontend/src/canvas/tools.ts`, in `interface ToolHost`, after `readonly gridSize: number;` add:

```ts
  /** devices layer off: hidden devices can't be marquee-selected */
  readonly devicesHidden?: boolean;
```

In `marqueeSelect`, wrap the placements loop:

```ts
  if (!host.devicesHidden) {
    for (const [ieee, pl] of Object.entries(host.project.placements)) {
      if (pl.floorId === host.floor.id && inside(pl)) ids.add(DEVICE_PREFIX + ieee);
    }
  }
```

In `frontend/src/canvas/zfp-canvas.ts`:

1. In `host()`, after the `get gridSize() { … },` getter add:

```ts
      get devicesHidden() {
        return !self.layers.devices;
      },
```

2. In `hitTest`, replace the device loop

```ts
    let best: { ieee: string; d: number } | null = null;
    for (const [ieee, { pt }] of this.viewPositions()) {
      const d = dist(toScreen(this._vp, pt), s);
      if (d <= DEVICE_R + 4 && (!best || d < best.d)) best = { ieee, d };
    }
    if (best) return { kind: "device", ieee: best.ieee };
```

with

```ts
    // hidden devices can't be clicked or dragged
    if (this.layers.devices) {
      let best: { ieee: string; d: number } | null = null;
      for (const [ieee, { pt }] of this.viewPositions()) {
        const d = dist(toScreen(this._vp, pt), s);
        if (d <= DEVICE_R + 4 && (!best || d < best.d)) best = { ieee, d };
      }
      if (best) return { kind: "device", ieee: best.ieee };
    }
```

3. In `render()`, replace the three lines

```ts
              ${this.layers.links ? this.renderLinks(devices) : nothing}
…
              ${this.layers.suggestions ? this.renderSuggestions() : nothing}
              ${this.renderDevices(devices)}
```

with (leave the room-label line and anything plan 04 added between them untouched for now):

```ts
              ${this.layers.devices && this.layers.links ? this.renderLinks(devices) : nothing}
…
              ${this.layers.devices && this.layers.suggestions ? this.renderSuggestions() : nothing}
              ${this.layers.devices ? this.renderDevices(devices) : nothing}
```

`renderGhost` (the device being placed) stays unconditional.

In `frontend/src/panel/zfp-panel.ts`:

1. Add, right above `private locate(ieee: string): void {`:

```ts
  /** Placing or locating a device needs the devices layer visible. */
  private revealDevices(): void {
    if (this._layers.devices) return;
    this._layers = { ...this._layers, devices: true };
    this.persistPrefs();
  }
```

2. In `locate`, after `if (!pl) return;` add `this.revealDevices();`.
3. In `paneContext()`'s `startPlacing`, after `this._placing = ieee;` add `this.revealDevices();`.
4. In `renderDrawer()`, replace `@zfp-place=${(e: CustomEvent<{ ieee: string }>) => (this._placing = e.detail.ieee)}` with:

```ts
      @zfp-place=${(e: CustomEvent<{ ieee: string }>) => {
        this._placing = e.detail.ieee;
        this.revealDevices();
      }}
```

5. In `renderLayers()`, replace the `toggle` helper and the list of toggles up to `background`:

```ts
    // links and suggestions are drawn between devices: no devices, nothing to toggle
    const toggle = (key: keyof Layers, label: I18nKey, disabled = false) =>
      html`<label class="layer-row ${disabled ? "disabled" : ""}"><span>${t(label)}</span>
        <input type="checkbox" .checked=${this._layers[key]} ?disabled=${disabled} @change=${(e: Event) => {
          this._layers = { ...this._layers, [key]: (e.target as HTMLInputElement).checked };
          this.persistPrefs();
        }} /></label>`;
    return html`<div class="popover">
      ${toggle("heatmap", "layers.heatmap")}
      ${toggle("devices", "layers.devices")}
      ${toggle("links", "layers.links", !this._layers.devices)}
      ${toggle("suggestions", "layers.suggestions", !this._layers.devices)}
      ${toggle("labels", "layers.labels")}
      ${toggle("measurements", "layers.measurements")}
      ${toggle("background", "layers.background")}
      ${toggle("ghost", "layers.ghost_floor")}
      ${toggle("roof", "layers.roof")}
```

(the link-mode segmented control and the rest of the popover stay as they are).

6. In the styles, after the `.layer-row:hover { … }` rule add:

```css
      .layer-row.disabled {
        opacity: 0.45;
        cursor: default;
      }
      .layer-row.disabled:hover {
        background: none;
      }
```

In `frontend/src/card/zfp-card.ts` `onChange()`, replace

```ts
    if (floorIds.length && this.rfClient && (layers.heatmap || layers.suggestions)) {
```

with

```ts
    const suggest = layers.devices && layers.suggestions;
    if (floorIds.length && this.rfClient && (layers.heatmap || suggest)) {
```

and `suggest: layers.suggestions,` in the request with `suggest,`.

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `cd frontend && npx vitest run test/select-tool.test.ts` → PASS.
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/zfp-panel.ts frontend/src/card/zfp-card.ts frontend/test/select-tool.test.ts
git commit -m "feat: devices layer hides markers, links and suggestions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Wall faces — regions enclosed by walls

**Files:**
- Create: `frontend/src/wall-faces.ts`
- Test: `frontend/test/wall-faces.test.ts`

**Interfaces:**
- Consumes (from `geometry.ts`, already exported): `bboxOf`, `dist`, `pointInPolygon`, `polygonArea`, `polygonCentroid`, `projectOnSegment`, `roomPolyline`, `segIntersectPoint`, `wallPolyline`.
- Produces:
  - `MIN_FACE_AREA = 0.25`
  - `wallFaces(walls: Wall[]): Pt[][]` — bounded faces, counter-clockwise in math orientation, collinear vertices removed
  - `floorFaces(walls: Wall[]): Pt[][]` — `wallFaces` memoized on the array identity (WeakMap)
  - `interiorPoint(poly: Pt[]): Pt` — middle of the widest horizontal chord (always inside, also for L/U shapes)
  - `facesWithoutRoom(faces: Pt[][], rooms: Room[]): Pt[][]` — returns `faces` itself when `rooms` is empty
  - `faceAt(faces: Pt[][], pt: Pt): Pt[] | null` — smallest face containing `pt`

Algorithm: (1) flatten each wall (`wallPolyline`); (2) a wall end within half-thickness of another wall's body — a wall that doesn't itself end there — is moved onto that wall's centerline and the target segment gets a cut there (T-junction); (3) segments of different walls are intersected (bbox-prefiltered) and both get a cut at each crossing; (4) every segment is split at its sorted cuts and the pieces become graph edges, with points closer than 0.1 mm merged into one node; (5) nodes of degree < 2 are pruned repeatedly (open chains, stubs); (6) faces are traced by turning, at each node, to the neighbour just before the incoming one in angular order — bounded faces come out with positive signed area, each component's outer face with negative; (7) negative faces and faces under 0.25 m² are dropped.

- [ ] **Step 1: Write the failing test**

Create `frontend/test/wall-faces.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pointInPolygon, polygonArea } from "../src/geometry";
import type { Pt, Room, Wall } from "../src/types";
import { faceAt, facesWithoutRoom, floorFaces, interiorPoint, MIN_FACE_AREA, wallFaces } from "../src/wall-faces";

const p = (x: number, y: number): Pt => ({ x, y });
let n = 0;
const w = (a: Pt, b: Pt, extra: Partial<Wall> = {}): Wall => ({ id: `w${n++}`, a, b, thickness: 0.15, material: "brick", ...extra });
/** closed rectangle drawn as four walls */
const rect = (x0: number, y0: number, x1: number, y1: number): Wall[] => [
  w(p(x0, y0), p(x1, y0)),
  w(p(x1, y0), p(x1, y1)),
  w(p(x1, y1), p(x0, y1)),
  w(p(x0, y1), p(x0, y0)),
];
const areas = (faces: Pt[][]) => faces.map((f) => Math.round(polygonArea(f) * 1e6) / 1e6).sort((a, b) => a - b);
const room = (points: Pt[]): Room => ({ id: `r${n++}`, name: "R", points });

describe("wallFaces", () => {
  it("finds the one face of a closed rectangle", () => {
    const faces = wallFaces(rect(0, 0, 4, 3));
    expect(areas(faces)).toEqual([12]);
    expect(faces[0]).toHaveLength(4);
  });

  it("finds two faces for two rooms sharing a wall", () => {
    const walls = [...rect(0, 0, 4, 3), w(p(4, 0), p(8, 0)), w(p(8, 0), p(8, 3)), w(p(8, 3), p(4, 3))];
    expect(areas(wallFaces(walls))).toEqual([12, 12]);
  });

  it("splits a room at a T-junction whose ends lie on the other walls", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0), p(4, 3))];
    const faces = wallFaces(walls);
    expect(areas(faces)).toEqual([12, 12]);
    // the T point sits on a straight edge: no extra collinear vertex
    for (const f of faces) expect(f).toHaveLength(4);
  });

  it("joins a wall end that stops within half the other wall's thickness", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0.05), p(4, 2.95))];
    expect(areas(wallFaces(walls))).toEqual([12, 12]);
  });

  it("ignores a wall end farther than half the other wall's thickness", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0.2), p(4, 2.8))];
    expect(areas(wallFaces(walls))).toEqual([24]);
  });

  it("splits at crossing walls and prunes the stubs past the outline", () => {
    const walls = [...rect(0, 0, 4, 4), w(p(2, -1), p(2, 5)), w(p(-1, 2), p(5, 2))];
    expect(areas(wallFaces(walls))).toEqual([4, 4, 4, 4]);
  });

  it("finds nothing for an open chain", () => {
    expect(wallFaces([w(p(0, 3), p(0, 0)), w(p(0, 0), p(4, 0)), w(p(4, 0), p(4, 3))])).toEqual([]);
    expect(wallFaces([])).toEqual([]);
  });

  it("drops faces under the minimum area", () => {
    expect(MIN_FACE_AREA).toBe(0.25);
    const walls = [...rect(0, 0, 4, 3), ...rect(10, 10, 10.4, 10.4)];
    expect(areas(wallFaces(walls))).toEqual([12]);
  });

  it("keeps separate buildings' rooms and drops each outer face", () => {
    expect(areas(wallFaces([...rect(0, 0, 4, 3), ...rect(10, 0, 13, 2)]))).toEqual([6, 12]);
  });

  it("follows a curved wall's flattened polyline", () => {
    const walls = rect(0, 0, 4, 3);
    walls[0] = { ...walls[0], curve: p(2, -2) };
    const faces = wallFaces(walls);
    expect(faces).toHaveLength(1);
    // 12 m² rectangle + trapezoid-rule area of the 12-step flattened bulge (exact parabola: 8/3)
    expect(polygonArea(faces[0])).toBeCloseTo(12 + 143 / 54, 9);
  });
});

describe("floorFaces", () => {
  it("memoizes on the walls array identity", () => {
    const walls = rect(0, 0, 4, 3);
    const first = floorFaces(walls);
    expect(floorFaces(walls)).toBe(first);
    const copy = [...walls];
    expect(floorFaces(copy)).not.toBe(first);
    expect(areas(floorFaces(copy))).toEqual([12]);
  });
});

describe("interiorPoint", () => {
  it("is the center of a rectangle", () => {
    expect(interiorPoint([p(0, 0), p(4, 0), p(4, 2), p(0, 2)])).toEqual(p(2, 1));
  });

  it("lands inside an L shape", () => {
    const l = [p(0, 0), p(4, 0), p(4, 1), p(1, 1), p(1, 4), p(0, 4)];
    expect(pointInPolygon(interiorPoint(l), l)).toBe(true);
  });

  it("lands inside a U shape whose vertex average is outside", () => {
    const u = [p(0, 0), p(1, 0), p(1, 3), p(3, 3), p(3, 0), p(4, 0), p(4, 4), p(0, 4)];
    expect(pointInPolygon(interiorPoint(u), u)).toBe(true);
  });
});

describe("facesWithoutRoom", () => {
  const faces = wallFaces([...rect(0, 0, 4, 3), w(p(4, 0), p(8, 0)), w(p(8, 0), p(8, 3)), w(p(8, 3), p(4, 3))]);

  it("keeps every face when there are no rooms", () => {
    expect(facesWithoutRoom(faces, [])).toBe(faces);
  });

  it("drops a face a room already covers (area within 5%)", () => {
    const left = room([p(0, 0), p(4, 0), p(4, 3.1), p(0, 3.1)]); // 12.4 m², +3.3%
    const kept = facesWithoutRoom(faces, [left]);
    expect(areas(kept)).toEqual([12]);
    expect(pointInPolygon(p(6, 1.5), kept[0])).toBe(true);
  });

  it("keeps a face when the containing room is much larger", () => {
    const both = room([p(0, 0), p(8, 0), p(8, 3), p(0, 3)]);
    expect(areas(facesWithoutRoom(faces, [both]))).toEqual([12, 12]);
  });

  it("keeps a face when a same-size room is elsewhere", () => {
    const away = room([p(20, 0), p(24, 0), p(24, 3), p(20, 3)]);
    expect(areas(facesWithoutRoom(faces, [away]))).toEqual([12, 12]);
  });
});

describe("faceAt", () => {
  it("returns the smallest face under the point, or null", () => {
    const faces = [...wallFaces(rect(0, 0, 10, 10)), ...wallFaces(rect(2, 2, 4, 4))];
    expect(polygonArea(faceAt(faces, p(3, 3))!)).toBeCloseTo(4);
    expect(polygonArea(faceAt(faces, p(8, 8))!)).toBeCloseTo(100);
    expect(faceAt(faces, p(20, 20))).toBeNull();
  });
});
```

Hand check of the curved case: the bulge is y = −x(4−x)/4 over x∈[0,4] (control (2,−2) puts the Bézier midpoint at (2,−1)); exact area 8/3; the 12-step polyline samples it at Δx = 1/3, and the trapezoid rule's error for f'' = −½ is (4·(1/3)²/12)·½ = 1/54, so the flattened face is 12 + 8/3 − 1/54 = 12 + 143/54.

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/wall-faces.test.ts`
Expected: FAIL — `Failed to resolve import "../src/wall-faces"`.

- [ ] **Step 3: Implement**

Create `frontend/src/wall-faces.ts`:

```ts
import {
  bboxOf,
  dist,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  projectOnSegment,
  roomPolyline,
  segIntersectPoint,
  wallPolyline,
} from "./geometry";
import type { Pt, Room, Wall } from "./types";

/** Enclosed regions smaller than this (m²) are slivers between nearly-touching walls, not rooms. */
export const MIN_FACE_AREA = 0.25;
/** Points closer than this (m) become one graph node. */
const MERGE = 1e-4;
/** A room "already represents" a face when their areas differ by at most this fraction. */
const ROOM_MATCH = 0.05;

interface Seg {
  a: Pt;
  b: Pt;
  wall: number;
  /** points to split this segment at (crossings, T-junctions); a and b are implicit */
  cuts: Pt[];
}

interface EndSnap {
  pt: Pt;
  wall: number;
  seg: number;
}

/** A wall end lying on another wall's body (within that wall's half-thickness) is pulled onto its centerline. */
function snapEnd(p: Pt, walls: Wall[], polys: Pt[][]): EndSnap | null {
  let best: EndSnap | null = null;
  let bestD = Infinity;
  for (let i = 0; i < walls.length; i++) {
    const poly = polys[i];
    // walls that already end here are joined at a corner, not a T
    if (dist(poly[0], p) <= MERGE || dist(poly[poly.length - 1], p) <= MERGE) continue;
    const tol = walls[i].thickness / 2 + 1e-9;
    for (let k = 0; k < poly.length - 1; k++) {
      const q = projectOnSegment(p, poly[k], poly[k + 1]);
      const d = dist(p, q);
      if (d <= tol && d < bestD) {
        bestD = d;
        best = { pt: { x: q.x, y: q.y }, wall: i, seg: k };
      }
    }
  }
  return best;
}

/** Spatial hash that merges points closer than MERGE into one node id. */
class NodeIndex {
  readonly pts: Pt[] = [];
  private readonly grid = new Map<string, number[]>();

  id(p: Pt): number {
    const gx = Math.round(p.x / MERGE);
    const gy = Math.round(p.y / MERGE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const i of this.grid.get(`${gx + dx},${gy + dy}`) ?? []) {
          if (dist(this.pts[i], p) <= MERGE) return i;
        }
      }
    }
    const i = this.pts.length;
    this.pts.push({ x: p.x, y: p.y });
    const key = `${gx},${gy}`;
    const cell = this.grid.get(key);
    if (cell) cell.push(i);
    else this.grid.set(key, [i]);
    return i;
  }
}

const signedArea = (poly: Pt[]): number => {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += poly[j].x * poly[i].y - poly[i].x * poly[j].y;
  return s / 2;
};

/** Drop vertices that sit on a straight run between their neighbours (T and crossing points on a straight edge). */
function dropCollinear(poly: Pt[]): Pt[] {
  const out = poly.slice();
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length && out.length > 3; i++) {
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const vx = c.x - b.x;
      const vy = c.y - b.y;
      const lu = Math.hypot(ux, uy);
      const lv = Math.hypot(vx, vy);
      if (lu < 1e-12 || lv < 1e-12) continue;
      const sin = (ux * vy - uy * vx) / (lu * lv);
      if (Math.abs(sin) < 1e-6 && ux * vx + uy * vy > 0) {
        out.splice(i, 1);
        changed = true;
        i--;
      }
    }
  }
  return out;
}

/**
 * Regions enclosed by wall centerlines. Walls (curves flattened) are split at
 * crossings and T-junctions, dangling chains are pruned, and every bounded face
 * of the resulting planar graph is returned as a polygon (counter-clockwise in
 * math orientation). The outer face and faces under MIN_FACE_AREA are dropped.
 */
export function wallFaces(walls: Wall[]): Pt[][] {
  const polys = walls.map((w) => wallPolyline(w).map((p) => ({ x: p.x, y: p.y })));
  const snaps = walls.map((_, i) => ({
    a: snapEnd(polys[i][0], walls, polys),
    b: snapEnd(polys[i][polys[i].length - 1], walls, polys),
  }));
  // segments with snapped ends
  const segs: Seg[] = [];
  const firstSeg: number[] = [];
  polys.forEach((poly, i) => {
    const pts = poly.slice();
    if (snaps[i].a) pts[0] = snaps[i].a!.pt;
    if (snaps[i].b) pts[pts.length - 1] = snaps[i].b!.pt;
    firstSeg.push(segs.length);
    for (let k = 0; k < pts.length - 1; k++) segs.push({ a: pts[k], b: pts[k + 1], wall: i, cuts: [] });
  });
  // T-junctions: split the target wall where the end landed
  snaps.forEach((s) => {
    for (const end of [s.a, s.b]) if (end) segs[firstSeg[end.wall] + end.seg].cuts.push(end.pt);
  });
  // crossings between different walls
  const boxes = segs.map((s) => bboxOf([s.a, s.b])!);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      if (segs[i].wall === segs[j].wall) continue;
      const bi = boxes[i];
      const bj = boxes[j];
      if (bi.maxX < bj.minX - MERGE || bj.maxX < bi.minX - MERGE || bi.maxY < bj.minY - MERGE || bj.maxY < bi.minY - MERGE) continue;
      const x = segIntersectPoint(segs[i].a, segs[i].b, segs[j].a, segs[j].b);
      if (!x) continue;
      const pt = { x: x.x, y: x.y };
      segs[i].cuts.push(pt);
      segs[j].cuts.push(pt);
    }
  }
  // planar graph
  const nodes = new NodeIndex();
  const adj = new Map<number, Set<number>>();
  const link = (u: number, v: number) => {
    if (u === v) return;
    if (!adj.has(u)) adj.set(u, new Set());
    if (!adj.has(v)) adj.set(v, new Set());
    adj.get(u)!.add(v);
    adj.get(v)!.add(u);
  };
  for (const s of segs) {
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-18) continue;
    const pts = [s.a, ...s.cuts, s.b]
      .map((p) => ({ p, t: ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / len2 }))
      .sort((m, n) => m.t - n.t);
    for (let k = 0; k < pts.length - 1; k++) link(nodes.id(pts[k].p), nodes.id(pts[k + 1].p));
  }
  // prune dangling chains (open walls, stubs)
  const queue = [...adj.keys()].filter((n) => adj.get(n)!.size < 2);
  while (queue.length) {
    const n = queue.pop()!;
    const nb = adj.get(n);
    if (!nb) continue;
    adj.delete(n);
    for (const m of nb) {
      const mn = adj.get(m);
      if (!mn) continue;
      mn.delete(n);
      if (mn.size < 2) queue.push(m);
    }
  }
  // neighbours sorted by angle around each node
  const P = nodes.pts;
  const order = new Map<number, number[]>();
  for (const [n, nb] of adj) {
    order.set(
      n,
      [...nb].sort((u, v) => Math.atan2(P[u].y - P[n].y, P[u].x - P[n].x) - Math.atan2(P[v].y - P[n].y, P[v].x - P[n].x)),
    );
  }
  // trace faces: after u→v, turn to the neighbour of v just before u in angular order
  const N = P.length;
  const seen = new Set<number>();
  const faces: Pt[][] = [];
  for (const [u0, nb] of order) {
    for (const v0 of nb) {
      if (seen.has(u0 * N + v0)) continue;
      const cycle: number[] = [];
      let u = u0;
      let v = v0;
      while (!seen.has(u * N + v)) {
        seen.add(u * N + v);
        cycle.push(u);
        const around = order.get(v)!;
        const i = around.indexOf(u);
        const w = around[(i - 1 + around.length) % around.length];
        u = v;
        v = w;
      }
      const poly = cycle.map((n) => ({ x: P[n].x, y: P[n].y }));
      if (signedArea(poly) <= 0) continue; // the outer face of each connected group
      if (polygonArea(poly) < MIN_FACE_AREA) continue;
      faces.push(dropCollinear(poly));
    }
  }
  return faces;
}

const memo = new WeakMap<Wall[], Pt[][]>();

/** `wallFaces` memoized on the walls array identity (ops replace the array whenever a wall changes). */
export function floorFaces(walls: Wall[]): Pt[][] {
  let faces = memo.get(walls);
  if (!faces) {
    faces = wallFaces(walls);
    memo.set(walls, faces);
  }
  return faces;
}

/** A point well inside the polygon: the middle of the widest horizontal chord. */
export function interiorPoint(poly: Pt[]): Pt {
  const box = bboxOf(poly);
  if (!box) return { x: 0, y: 0 };
  let best: Pt | null = null;
  let bestW = -1;
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const y = box.minY + (box.maxY - box.minY) * f;
    const xs: number[] = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[j];
      const b = poly[i];
      if (a.y > y !== b.y > y) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const w = xs[k + 1] - xs[k];
      if (w > bestW) {
        bestW = w;
        best = { x: (xs[k] + xs[k + 1]) / 2, y };
      }
    }
  }
  return best ?? polygonCentroid(poly);
}

/** Faces no room already covers (a room containing the face's interior point with an area within 5%). */
export function facesWithoutRoom(faces: Pt[][], rooms: Room[]): Pt[][] {
  if (!rooms.length) return faces;
  const polys = rooms.map((r) => {
    const poly = roomPolyline(r);
    return { poly, area: polygonArea(poly) };
  });
  return faces.filter((face) => {
    const area = polygonArea(face);
    const inner = interiorPoint(face);
    return !polys.some((r) => Math.abs(r.area - area) <= ROOM_MATCH * area && pointInPolygon(inner, r.poly));
  });
}

/** The smallest face containing `pt`, or null. */
export function faceAt(faces: Pt[][], pt: Pt): Pt[] | null {
  let best: Pt[] | null = null;
  let bestArea = Infinity;
  for (const f of faces) {
    if (!pointInPolygon(pt, f)) continue;
    const a = polygonArea(f);
    if (a < bestArea) {
      bestArea = a;
      best = f;
    }
  }
  return best;
}
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `cd frontend && npx vitest run test/wall-faces.test.ts` → PASS (19 tests).
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/wall-faces.ts frontend/test/wall-faces.test.ts
git commit -m "feat: detect regions enclosed by walls (wall faces)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Measurements layer — wall length labels and room areas

**Files:**
- Create: `frontend/src/measurements.ts`
- Test: `frontend/test/measurements.test.ts`
- Modify: `frontend/src/canvas/zfp-canvas.ts` (imports; `render()` room-label line ~1037; `renderRoomLabels` lines 1213-1222; styles after `.room-label .area` ~line 1700)

**Interfaces:**
- Consumes: `Layers.labels`, `Layers.measurements` (Task 1); `wallHeightLabel(wall: Wall, floor: Floor): string | null` from `geometry.ts` (plan 03 — verify with `grep -n "export function wallHeightLabel" src/geometry.ts` before starting).
- Produces (in `frontend/src/measurements.ts`):
  - `formatLength(m: number): string` — `"3.25 m"`, two decimals, trailing zeros trimmed
  - `dimLabelWidth(text: string): number` — estimated px width at the 10.5 px label font
  - `interface WallDimension { at: Pt; angle: number; normal: Pt; text: string }`
  - `wallDimension(wall: Wall, scale: number, heightText: string | null): WallDimension | null`
- `ZfpCanvas.renderMeasurements(f: Floor, dx: number, dy: number)` (private) and `renderRoomLabels(f, dx, dy, showName, showArea)` (private, new signature).

- [ ] **Step 1: Write the failing test**

Create `frontend/test/measurements.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { polylineLength, wallPolyline } from "../src/geometry";
import { dimLabelWidth, formatLength, wallDimension } from "../src/measurements";
import type { Pt, Wall } from "../src/types";

const p = (x: number, y: number): Pt => ({ x, y });
const wall = (a: Pt, b: Pt, extra: Partial<Wall> = {}): Wall => ({ id: "w", a, b, thickness: 0.15, material: "brick", ...extra });

describe("formatLength", () => {
  it("shows two decimals with trailing zeros trimmed", () => {
    expect(formatLength(3.25)).toBe("3.25 m");
    expect(formatLength(3.1)).toBe("3.1 m");
    expect(formatLength(3)).toBe("3 m");
    expect(formatLength(2.999)).toBe("3 m");
    expect(formatLength(12.3456)).toBe("12.35 m");
    expect(formatLength(0.004)).toBe("0 m");
    expect(formatLength(-0.001)).toBe("0 m");
  });
});

describe("wallDimension", () => {
  it("centers the label on a straight wall, upright, offset upward", () => {
    const d = wallDimension(wall(p(0, 0), p(3.25, 0)), 50, null)!;
    expect(d.text).toBe("3.25 m");
    expect(d.at).toEqual(p(1.625, 0));
    expect(d.angle).toBe(0);
    expect(d.normal.x).toBeCloseTo(0);
    expect(d.normal.y).toBeCloseTo(-1);
  });

  it("flips a wall drawn right-to-left so the text stays upright", () => {
    const d = wallDimension(wall(p(3, 0), p(0, 0)), 50, null)!;
    expect(d.angle).toBeCloseTo(0);
    expect(d.normal.y).toBeCloseTo(-1);
  });

  it("reads vertical walls the same way whichever end was drawn first", () => {
    const down = wallDimension(wall(p(0, 0), p(0, 3)), 50, null)!;
    const up = wallDimension(wall(p(0, 3), p(0, 0)), 50, null)!;
    expect(down.angle).toBeCloseTo(90);
    expect(up.angle).toBeCloseTo(90);
    expect(up.normal.x).toBeCloseTo(1);
    expect(up.normal.y).toBeCloseTo(0);
  });

  it("keeps a diagonal angle inside (-90, 90]", () => {
    const d = wallDimension(wall(p(4, 4), p(0, 0)), 50, null)!;
    expect(d.angle).toBeCloseTo(45);
  });

  it("uses the arc length and the curve midpoint for a curved wall", () => {
    const w = wall(p(0, 0), p(4, 0), { curve: p(2, -2) });
    const d = wallDimension(w, 50, null)!;
    const arc = polylineLength(wallPolyline(w));
    expect(arc).toBeGreaterThan(4);
    expect(d.text).toBe(formatLength(arc));
    expect(d.at).toEqual(p(2, -1));
    expect(d.angle).toBe(0);
  });

  it("appends the half-wall height label", () => {
    expect(wallDimension(wall(p(0, 0), p(3, 0)), 50, "h 1.0 m")!.text).toBe("3 m · h 1.0 m");
  });

  it("hides the label when it doesn't fit along the wall on screen", () => {
    expect(dimLabelWidth("0.5 m")).toBeGreaterThan(0.5 * 20);
    expect(wallDimension(wall(p(0, 0), p(0.5, 0)), 20, null)).toBeNull();
    expect(wallDimension(wall(p(0, 0), p(0.5, 0)), 200, null)).not.toBeNull();
  });

  it("returns null for a zero-length wall", () => {
    expect(wallDimension(wall(p(1, 1), p(1, 1)), 50, null)).toBeNull();
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/measurements.test.ts`
Expected: FAIL — `Failed to resolve import "../src/measurements"`.

- [ ] **Step 3: Implement**

Create `frontend/src/measurements.ts`:

```ts
import { curveMidpoint, dist, lerp, polylineLength, wallPolyline } from "./geometry";
import type { Pt, Wall } from "./types";

/** "3.25 m": meters with at most two decimals, trailing zeros trimmed. */
export function formatLength(m: number): string {
  return `${Number(m.toFixed(2))} m`;
}

/** Estimated on-screen width (px) of a dimension label at the 10.5 px font used on the canvas. */
export const dimLabelWidth = (text: string): number => text.length * 6.2 + 6;

/** Where and how a wall's length label is drawn. */
export interface WallDimension {
  /** world point on the wall the label is centered on (straight: midpoint; curve: Bézier t=½) */
  at: Pt;
  /** degrees, in (-90, 90] so the text never reads upside down */
  angle: number;
  /** unit vector toward the label's side (the text's own "up") */
  normal: Pt;
  text: string;
}

/** Length label for a wall, or null when the wall is degenerate or the label wouldn't fit along it at `scale` (px/m). */
export function wallDimension(wall: Wall, scale: number, heightText: string | null): WallDimension | null {
  if (dist(wall.a, wall.b) < 1e-6) return null;
  const length = wall.curve ? polylineLength(wallPolyline(wall)) : dist(wall.a, wall.b);
  const text = heightText ? `${formatLength(length)} · ${heightText}` : formatLength(length);
  if (dimLabelWidth(text) > length * scale) return null;
  // a quadratic Bézier's tangent at t=½ is parallel to its chord
  let angle = (Math.atan2(wall.b.y - wall.a.y, wall.b.x - wall.a.x) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  else if (angle <= -90) angle += 180;
  const rad = (angle * Math.PI) / 180;
  return {
    at: wall.curve ? curveMidpoint(wall.a, wall.b, wall.curve) : lerp(wall.a, wall.b, 0.5),
    angle,
    normal: { x: Math.sin(rad), y: -Math.cos(rad) },
    text,
  };
}
```

In `frontend/src/canvas/zfp-canvas.ts`:

1. Add `add,` as the first name of the `"../geometry"` import and `wallHeightLabel,` right before `wallSegmentsExcludingOpenings,` in it. Add after the `"../materials"` import:

```ts
import { wallDimension } from "../measurements";
```

2. In `render()`, replace the room-label line

```ts
              ${this.layers.labels ? layers.map((l) => this.renderRoomLabels(l.floor, l.dx, l.dy)) : nothing}
```

with

```ts
              ${this.layers.labels || this.layers.measurements
                ? layers.map((l) => this.renderRoomLabels(l.floor, l.dx, l.dy, this.layers.labels, this.layers.measurements))
                : nothing}
              ${this.layers.measurements ? layers.map((l) => this.renderMeasurements(l.floor, l.dx, l.dy)) : nothing}
```

(If plan 04 folded its text-label rendering into the same `this.layers.labels ? …` expression, split it out so text labels keep exactly `this.layers.labels` as their condition.)

3. Replace `renderRoomLabels` with:

```ts
  /** Room name (labels layer) and area (measurements layer); the area moves up to the anchor when shown alone. */
  private renderRoomLabels(f: Floor, dx: number, dy: number, showName: boolean, showArea: boolean) {
    if (this._vp.scale < 14 || (!showName && !showArea)) return nothing;
    return repeat(f.rooms, (r) => r.id, (r) => {
      const anchor = toScreen(this._vp, roomLabelAnchor(r, this._vp.scale, { x: dx, y: dy }));
      return svg`<g class="room-label" transform="translate(${anchor.x} ${anchor.y})">
        ${showName ? svg`<text>${r.name}</text>` : nothing}
        ${showArea
          ? svg`<text class="area" dy=${showName ? 14 : 0}>${polygonArea(roomPolyline(r)).toFixed(1)} m²</text>`
          : nothing}
      </g>`;
    });
  }

  /** Wall lengths, with the height of half walls. */
  private renderMeasurements(f: Floor, dx: number, dy: number) {
    const scale = this._vp.scale;
    const off = { x: dx, y: dy };
    const dims = f.walls.map((w) => {
      const d = wallDimension(w, scale, wallHeightLabel(w, f));
      if (!d) return nothing;
      const gap = (w.thickness * scale) / 2 + 8;
      const s = toScreen(this._vp, add(d.at, off));
      return svg`<g class="wall-dim" transform="translate(${s.x + d.normal.x * gap} ${s.y + d.normal.y * gap}) rotate(${d.angle})">
        <text text-anchor="middle" dy="0.35em">${d.text}</text></g>`;
    });
    return svg`<g class="measurements">${dims}</g>`;
  }
```

4. In the styles, after the `.room-label .area { … }` rule add:

```css
      .measurements {
        pointer-events: none;
      }
      .wall-dim text {
        font-size: 10.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text-2);
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
        stroke-linejoin: round;
      }
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `cd frontend && npx vitest run test/measurements.test.ts` → PASS (9 tests).
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/measurements.ts frontend/test/measurements.test.ts frontend/src/canvas/zfp-canvas.ts
git commit -m "feat: measurements layer with wall lengths, half-wall heights and room areas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Wall-face areas and Room-tool double-click to create a room

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (import; `RoomTool` class, lines 623-710)
- Modify: `frontend/src/canvas/zfp-canvas.ts` (import; `renderMeasurements` from Task 4; styles)
- Modify: `frontend/src/i18n.ts` (`hint.room` in `en` and `es`)
- Test: `frontend/test/room-tool.test.ts` (new)

**Interfaces:**
- Consumes: `floorFaces`, `facesWithoutRoom`, `faceAt`, `interiorPoint` (Task 3); `addRoom(p, floorId, name, points): { project; id }` (existing op — one commit, one undo step).
- Produces: `RoomTool.hoveredFace: Pt[] | null` (getter); CSS classes `face-area`, `face-hover`.

- [ ] **Step 1: Write the failing test**

Create `frontend/test/room-tool.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { RoomTool, type ToolHost } from "../src/canvas/tools";
import { polygonArea } from "../src/geometry";
import { addBuilding, addFloor, addRoom, addWalls, createProject } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number): Pt => ({ x, y });
const SCALE = 50;

function fakeHost(project: Project, floorId: string) {
  const state = { project, selection: [] as string[], commits: 0 };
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
    gridSize: 0.25,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    hitTest: () => null,
    commit: (fn) => {
      state.project = fn(state.project);
      state.commits++;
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

/** Two 4×3 rooms' worth of walls side by side (x 0..8, y 0..3, divider at x=4), no rooms yet. */
function walledFloor() {
  const b = addBuilding(createProject(), "House");
  const f = addFloor(b.project, "Ground", b.buildingId);
  const segs: [Pt, Pt][] = [
    [p(0, 0), p(8, 0)],
    [p(8, 0), p(8, 3)],
    [p(8, 3), p(0, 3)],
    [p(0, 3), p(0, 0)],
    [p(4, 0), p(4, 3)],
  ];
  const { project } = addWalls(f.project, f.floorId, segs.map(([a, bb]) => ({ a, b: bb, thickness: 0.15, material: "brick" as const })));
  return { project, floorId: f.floorId };
}

/** What the canvas sends for a double-click: two presses, then dblclick. */
function doubleClick(tool: RoomTool, host: ToolHost, at: Pt) {
  tool.down(ev(at), host);
  tool.down(ev(at), host);
  tool.dblclick(ev(at) as unknown as MouseEvent, host);
}

describe("RoomTool on wall-enclosed regions", () => {
  it("highlights the region under the cursor while not drawing", () => {
    const { project, floorId } = walledFloor();
    const { host } = fakeHost(project, floorId);
    const tool = new RoomTool();
    tool.move(ev(p(6, 1.5)), host);
    expect(polygonArea(tool.hoveredFace!)).toBeCloseTo(12);
    tool.move(ev(p(20, 20)), host);
    expect(tool.hoveredFace).toBeNull();
  });

  it("doesn't highlight while an outline is being drawn", () => {
    const { project, floorId } = walledFloor();
    const { host } = fakeHost(project, floorId);
    const tool = new RoomTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(ev(p(2, 1)), host);
    expect(tool.hoveredFace).toBeNull();
  });

  it("double-click creates a named room from the region and selects it", () => {
    const { project, floorId } = walledFloor();
    const { host, state } = fakeHost(project, floorId);
    const tool = new RoomTool();
    doubleClick(tool, host, p(6, 1.5));
    const rooms = state.project.floors[0].rooms;
    expect(rooms).toHaveLength(1);
    expect(rooms[0].name).toBe("inspector.room 1");
    expect(polygonArea(rooms[0].points)).toBeCloseTo(12);
    expect(Math.min(...rooms[0].points.map((q) => q.x))).toBeCloseTo(4);
    expect(state.selection).toEqual([rooms[0].id]);
    expect(state.commits).toBe(1);
    // the double-click's own presses don't leave a stray outline behind
    tool.move(ev(p(1, 1)), host);
    expect(polygonArea(tool.hoveredFace!)).toBeCloseTo(12);
  });

  it("skips regions a room already covers", () => {
    const { project: base, floorId } = walledFloor();
    const { project } = addRoom(base, floorId, "Left", [p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const { host, state } = fakeHost(project, floorId);
    const tool = new RoomTool();
    tool.move(ev(p(2, 1.5)), host);
    expect(tool.hoveredFace).toBeNull();
    doubleClick(tool, host, p(2, 1.5));
    expect(state.project.floors[0].rooms).toHaveLength(1);
    expect(state.commits).toBe(0);
  });

  it("does nothing outside any region", () => {
    const { project, floorId } = walledFloor();
    const { host, state } = fakeHost(project, floorId);
    doubleClick(new RoomTool(), host, p(20, 20));
    expect(state.commits).toBe(0);
  });

  it("mid-drawing, double-click still closes the drawn outline", () => {
    const { project, floorId } = walledFloor();
    const { host, state } = fakeHost(project, floorId);
    const tool = new RoomTool();
    tool.down(ev(p(1, 1)), host);
    tool.down(ev(p(2, 1)), host);
    doubleClick(tool, host, p(2, 2));
    const rooms = state.project.floors[0].rooms;
    expect(rooms).toHaveLength(1);
    expect(rooms[0].points).toEqual([p(1, 1), p(2, 1), p(2, 2)]);
  });
});
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/room-tool.test.ts`
Expected: FAIL — `polygonArea` of `undefined` throws (`Cannot read properties of undefined (reading 'length')`) in the hover tests, and the double-click test finds `rooms` of length 0.

- [ ] **Step 3: Implement**

In `frontend/src/canvas/tools.ts`, after `import { rectFitsOutline } from "../roof";` add:

```ts
import { faceAt, facesWithoutRoom, floorFaces } from "../wall-faces";
```

Replace the whole `RoomTool` class (from `export class RoomTool implements Tool {` to its closing brace before `// ---------- doors ----------`) with:

```ts
export class RoomTool implements Tool {
  readonly id = "room" as const;
  private pts: Pt[] = [];
  private hover: SnapResult | null = null;
  /** wall-enclosed region (without a room yet) under the cursor while no outline is being drawn */
  private face: Pt[] | null = null;
  /** `pts.length` before each of the last two presses; a double-click that began on an empty outline has 0 first */
  private before: number[] = [];

  get hoveredFace(): Pt[] | null {
    return this.face;
  }

  cursor(): string {
    return "crosshair";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    this.before = [...this.before.slice(-1), this.pts.length];
    this.face = null;
    const pt = host.snap(host.world(ev), { anchor: this.pts[this.pts.length - 1] ?? null, free: ev.shiftKey }).pt;
    const tol = 10 / host.vp.scale;
    if (this.pts.length >= 3 && dist(pt, this.pts[0]) <= tol) {
      this.close(host);
      return;
    }
    if (this.pts.length && dist(pt, this.pts[this.pts.length - 1]) < 1e-6) return;
    this.pts.push(pt);
    host.redraw();
  }

  private faceUnder(host: ToolHost, world: Pt): Pt[] | null {
    return faceAt(facesWithoutRoom(floorFaces(host.floor.walls), host.floor.rooms), world);
  }

  private close(host: ToolHost): void {
    if (this.pts.length < 3) return;
    this.create(host, this.pts);
  }

  /** Adds a room with the next default name ("Room N") and selects it. */
  private create(host: ToolHost, pts: Pt[]): void {
    const name = `${host.t("inspector.room")} ${host.floor.rooms.length + 1}`;
    let id = "";
    host.commit((p) => {
      const res = addRoom(p, host.floor.id, name, pts);
      id = res.id;
      return res.project;
    });
    this.pts = [];
    if (id) host.select([id]);
    host.redraw();
  }

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snap(host.world(ev), { anchor: this.pts[this.pts.length - 1] ?? null, free: ev.shiftKey });
    this.face = this.pts.length ? null : this.faceUnder(host, host.world(ev));
    host.redraw();
  }

  up(): void {}

  dblclick(ev: MouseEvent, host: ToolHost): void {
    // both presses of this double-click started from an empty outline: fill the region under the cursor
    if (this.before.length === 2 && this.before[0] === 0) {
      const face = this.faceUnder(host, host.world(ev));
      if (face) {
        this.face = null;
        this.before = [];
        this.create(host, face);
        return;
      }
    }
    this.close(host);
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Enter" && this.pts.length >= 3) {
      this.close(host);
      return true;
    }
    if (ev.key === "Escape" && this.pts.length) {
      this.pts = [];
      host.redraw();
      return true;
    }
    if (ev.key === "Backspace" && this.pts.length) {
      this.pts.pop();
      host.redraw();
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.pts = [];
    this.hover = null;
    this.face = null;
    this.before = [];
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.pts.length) {
      const face = this.face
        ? svg`<polygon class="face-hover" points=${this.face.map((pt) => {
            const s = host.toScreen(pt);
            return `${s.x},${s.y}`;
          }).join(" ")}></polygon>`
        : nothing;
      return svg`${face}${snapMarker(host, this.hover)}`;
    }
    const all = this.hover ? [...this.pts, this.hover.pt] : this.pts;
    const pts = all.map((p) => host.toScreen(p));
    const area = all.length >= 3 ? polygonArea(all) : 0;
    const first = pts[0];
    const edges: SVGTemplateResult[] = [];
    for (let i = 0; i < all.length - 1; i++) edges.push(dimLabel(host, all[i], all[i + 1]));
    if (all.length >= 3) edges.push(dimLabel(host, all[all.length - 1], all[0]));
    return svg`
      <polygon class="room-preview" points=${pts.map((p) => `${p.x},${p.y}`).join(" ")}></polygon>
      ${this.pts.length >= 3 ? svg`<circle class="close-target" cx=${first.x} cy=${first.y} r="9"></circle>` : nothing}
      ${edges}
      ${area > 0 ? dimLabel(host, all[0], all[Math.floor(all.length / 2)], `${area.toFixed(1)} m²`) : nothing}
      ${snapMarker(host, this.hover)}`;
  }
}
```

(If plan 01 changed the `host.snap(...)` options in `down`/`move`, keep plan 01's arguments — only the `before`/`face` lines, `faceUnder`, `create`, `dblclick`, `cancel` and the empty-outline branch of `overlay` are new.)

In `frontend/src/canvas/zfp-canvas.ts`:

1. Add after the `"../measurements"` import:

```ts
import { facesWithoutRoom, floorFaces, interiorPoint } from "../wall-faces";
```

2. Replace `renderMeasurements` (from Task 4) with:

```ts
  /** Wall lengths (plus half-wall heights) and the areas of wall-enclosed regions no room covers. */
  private renderMeasurements(f: Floor, dx: number, dy: number) {
    const scale = this._vp.scale;
    const off = { x: dx, y: dy };
    const dims = f.walls.map((w) => {
      const d = wallDimension(w, scale, wallHeightLabel(w, f));
      if (!d) return nothing;
      const gap = (w.thickness * scale) / 2 + 8;
      const s = toScreen(this._vp, add(d.at, off));
      return svg`<g class="wall-dim" transform="translate(${s.x + d.normal.x * gap} ${s.y + d.normal.y * gap}) rotate(${d.angle})">
        <text text-anchor="middle" dy="0.35em">${d.text}</text></g>`;
    });
    const faces = scale >= 14 ? facesWithoutRoom(floorFaces(f.walls), f.rooms) : [];
    const areas = faces.map((face) => {
      const s = toScreen(this._vp, add(interiorPoint(face), off));
      return svg`<text class="face-area" x=${s.x} y=${s.y} text-anchor="middle" dy="0.35em">${polygonArea(face).toFixed(1)} m²</text>`;
    });
    return svg`<g class="measurements">${dims}${areas}</g>`;
  }
```

3. In the styles, after the `.wall-dim text { … }` rule add:

```css
      .face-area {
        font-size: 10.5px;
        font-weight: 500;
        font-style: italic;
        font-variant-numeric: tabular-nums;
        fill: var(--zfp-text-3);
        opacity: 0.75;
        paint-order: stroke;
        stroke: var(--zfp-surface);
        stroke-width: 3px;
        stroke-linejoin: round;
      }
      .face-hover {
        fill: var(--zfp-accent-soft);
        stroke: var(--zfp-accent);
        stroke-width: 2px;
        stroke-dasharray: 6 4;
        pointer-events: none;
      }
```

In `frontend/src/i18n.ts` replace the `hint.room` values (if an earlier plan already changed them, append the new sentence to its text instead):

```ts
  "hint.room": "Click each corner · click the first point (or Enter) to close the room · double-click inside walls to make a room from them",
```

```ts
  "hint.room": "Clic en cada esquina · clic en el primer punto (o Enter) para cerrar · doble clic dentro de un espacio cerrado por paredes para crear la habitación",
```

- [ ] **Step 4: Run, expect PASS; then the full suite**

Run: `cd frontend && npx vitest run test/room-tool.test.ts` → PASS (6 tests).
Then: `npm run typecheck && npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/i18n.ts frontend/test/room-tool.test.ts
git commit -m "feat: show areas of wall-enclosed regions; double-click one to create a room

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Manual verification

No code. Run `cd frontend && npm run dev` (or load the built panel in Home Assistant) and check, in English and Spanish:

- [ ] **Layers popover:** shows Cobertura, Dispositivos, Enlaces, Sugerencias, Etiquetas, Medidas, Imagen, Superposición de alineación, Techos. Unchecking Dispositivos hides device markers, names, links, LQI tags and suggestions; Enlaces and Sugerencias rows go dim and can't be toggled. Devices can't be clicked or hovered while hidden; a marquee over them selects only geometry.
- [ ] **Re-reveal:** with devices hidden, click "place" on an unplaced device in the drawer (or "locate" on a placed one) → the Dispositivos layer turns back on.
- [ ] **Prefs:** reload → layer choices persist. In devtools set `localStorage["zigbee-floorplan:prefs"]` to an older value without `devices`/`measurements` (or with `"devices": "x"`) → panel loads with both on, no error.
- [ ] **Labels vs measurements:** labels on + measurements on → room name with area below. Labels off + measurements on → area alone at the label anchor. Labels on + measurements off → name only. Free text labels (plan 04) follow Etiquetas only.
- [ ] **Wall lengths:** each straight wall shows "3.25 m"-style text centered, parallel, upright (also for walls drawn right-to-left and bottom-to-top), offset off the wall; a curved wall shows its arc length at the curve's midpoint; zooming out hides labels that no longer fit. A half wall (plan 03) shows "… · h 1.0 m".
- [ ] **Wall faces:** draw four walls forming a closed rectangle with no room → its area appears in lighter italic at the middle. Add a dividing wall ending on the long walls (or 5 cm short) → two areas. Crossing walls split regions; an open U shows nothing; a tiny closed loop (< 0.25 m²) shows nothing. Create a matching room → the lighter area disappears (the room's own area shows).
- [ ] **Room tool:** with nothing drawn, hovering inside a wall-enclosed region without a room highlights it (dashed accent); double-click → a room "Habitación N" is created with that outline and selected; Ctrl+Z removes it in one step. Hovering a region that already has a room highlights nothing. While drawing an outline, no highlight and double-click closes the outline as before.
- [ ] **Lovelace card:** an existing card whose YAML has `layers: [heatmap, links, labels, background, roof]` still shows devices. `layers: [measurements]` shows measurements and no devices. A newly added card (stub config) shows devices, not measurements. The card editor lists Dispositivos and Medidas, and shows Dispositivos checked for an old list.
- [ ] Commit any fixups (`fix: address manual QA findings for layers and wall faces`), or skip.
