# Background Image Crop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user non-destructively crop a floor's background image to a rectangle, without re-uploading or mutating the source file.

**Architecture:** Add an optional `crop` rect (image-pixel space) to `FloorBackground`. A new `CropTool` edits it with corner/edge handles over the full image. Rendering keeps the `<image>` at its full natural size but clips it to the crop rect and shifts it so `bg.x/bg.y` keep meaning "top-left of what's visible" — so the existing `ImageTool` (move) and `contentBox()` fitting need no changes beyond reading the crop's size instead of the full image size.

**Tech Stack:** TypeScript, Lit (`svg`), Vitest.

## Global Constraints

- All new fields optional; absent = full image, current behavior (spec: "Migration / backward compatibility").
- `normalizeProject`'s `normBackground` must validate the new field (reject non-finite/out-of-range values rather than trusting raw JSON).
- Crop is **not** applied to the uploaded file server-side — purely a client-side render/placement transform (spec: "non-destructive", confirmed with user).
- Reuses the existing `ImageTool`/handle-rendering style already in `canvas/tools.ts` (see `renderSelectionHandles` for the `<rect class="handle">` look).

---

### Task 1: `FloorBackground.crop` field, normalization, and `setBackgroundCrop` op

**Files:**
- Modify: `frontend/src/types.ts` (`FloorBackground`)
- Modify: `frontend/src/project/ops.ts` (`normBackground`, new `setBackgroundCrop`)
- Test: `frontend/test/ops.test.ts`

**Interfaces:**
- Produces: `setBackgroundCrop(p: Project, floorId: string, crop: { x: number; y: number; w: number; h: number } | undefined): Project`

- [ ] **Step 1: Write the failing test**

Add to `frontend/test/ops.test.ts` (add `setBackground`, `setBackgroundCrop` to the existing import):

```ts
describe("background crop", () => {
  function withBackground() {
    const { project, floorId } = withFloor();
    const next = setBackground(project, floorId, {
      imageId: "a".repeat(32),
      width: 1000,
      height: 800,
      x: 0,
      y: 0,
      scale: 0.01,
      rotation: 0,
      opacity: 0.5,
      visible: true,
    });
    return { project: next, floorId };
  }

  it("sets and clears a crop rect", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
    expect(cropped.floors[0].background?.crop).toEqual({ x: 10, y: 20, w: 300, h: 200 });
    const cleared = setBackgroundCrop(cropped, floorId, undefined);
    expect(cleared.floors[0].background?.crop).toBeUndefined();
  });

  it("round-trips crop through normalizeProject", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
    const normalized = normalizeProject(JSON.parse(JSON.stringify(cropped)));
    expect(normalized.floors[0].background?.crop).toEqual({ x: 10, y: 20, w: 300, h: 200 });
  });

  it("normalizeProject drops a crop with a non-positive size", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 0, h: 200 });
    const raw = JSON.parse(JSON.stringify(cropped));
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].background?.crop).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "background crop"`
Expected: FAIL — `setBackgroundCrop is not a function`

- [ ] **Step 3: Add the field and normalization**

In `frontend/src/types.ts`, update `FloorBackground`:

```ts
export interface FloorBackground {
  imageId: string;
  /** natural size in pixels */
  width: number;
  height: number;
  x: number;
  y: number;
  /** meters per image pixel */
  scale: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  /** image-pixel-space crop rect; absent = full image */
  crop?: { x: number; y: number; w: number; h: number };
}
```

In `frontend/src/project/ops.ts`, update `normBackground`:

```ts
function normCrop(raw: unknown, width: number, height: number): FloorBackground["crop"] | undefined {
  const c = obj(raw);
  const x = num(c.x, NaN);
  const y = num(c.y, NaN);
  const w = num(c.w, NaN);
  const h = num(c.h, NaN);
  if (![x, y, w, h].every(Number.isFinite)) return undefined;
  if (w <= 0 || h <= 0) return undefined;
  if (x < 0 || y < 0 || x + w > width + 1e-6 || y + h > height + 1e-6) return undefined;
  return { x, y, w, h };
}

function normBackground(raw: unknown): FloorBackground | undefined {
  const b = obj(raw);
  if (typeof b.imageId !== "string" || !/^[0-9a-f]{32}$/.test(b.imageId)) return undefined;
  if (!(num(b.width, 0) > 0) || !(num(b.height, 0) > 0)) return undefined;
  const width = num(b.width, 0);
  const height = num(b.height, 0);
  const bg: FloorBackground = {
    imageId: b.imageId,
    width,
    height,
    x: num(b.x, 0),
    y: num(b.y, 0),
    scale: num(b.scale, 0.01) > 0 ? num(b.scale, 0.01) : 0.01,
    rotation: num(b.rotation, 0),
    opacity: Math.min(1, Math.max(0, num(b.opacity, 0.5))),
    visible: b.visible !== false,
  };
  const crop = normCrop(b.crop, width, height);
  if (crop) bg.crop = crop;
  return bg;
}
```

- [ ] **Step 4: Add `setBackgroundCrop`**

In `frontend/src/project/ops.ts`, right after `setBackground`:

```ts
export function setBackgroundCrop(p: Project, floorId: string, crop: FloorBackground["crop"] | undefined): Project {
  return mapFloor(p, floorId, (f) => {
    if (!f.background) return f;
    const background = { ...f.background };
    if (crop) background.crop = { ...crop };
    else delete background.crop;
    return { ...f, background };
  });
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd frontend && npx vitest run test/ops.test.ts -t "background crop"`
Expected: PASS (3 tests)

- [ ] **Step 6: Commit**

```bash
git add frontend/src/types.ts frontend/src/project/ops.ts frontend/test/ops.test.ts
git commit -m "feat: add FloorBackground.crop field and setBackgroundCrop op"
```

---

### Task 2: Render the cropped image

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts:919-929` (`renderBackground`)
- Modify: `frontend/src/canvas/zfp-canvas.ts:306-319` (`contentBox`, so fit-to-view uses the visible crop size)

**Interfaces:**
- Consumes: `FloorBackground.crop` (Task 1)

- [ ] **Step 1: Update `renderBackground`**

Replace the body of `renderBackground` in `frontend/src/canvas/zfp-canvas.ts`:

```ts
  private renderBackground(f: Floor) {
    const bg = f.background;
    const url = bg && this.imageUrls[bg.imageId];
    if (!bg || !this.layers.background || !bg.visible || !url) return nothing;
    const w = bg.width * bg.scale;
    const h = bg.height * bg.scale;
    const crop = bg.crop;
    const visW = (crop?.w ?? bg.width) * bg.scale;
    const visH = (crop?.h ?? bg.height) * bg.scale;
    const clipId = `bg-clip-${f.id}`;
    const imgX = bg.x - (crop ? crop.x * bg.scale : 0);
    const imgY = bg.y - (crop ? crop.y * bg.scale : 0);
    const image = svg`<image href=${url} x=${imgX} y=${imgY} width=${w} height=${h}
      opacity=${bg.opacity} preserveAspectRatio="none"
      class=${this.tool === "image" && this.editable ? "bg editing" : "bg"}></image>`;
    const rotated = bg.rotation
      ? svg`<g transform=${`rotate(${bg.rotation} ${bg.x + visW / 2} ${bg.y + visH / 2})`}>${image}</g>`
      : image;
    if (!crop) return rotated;
    return svg`<defs><clipPath id=${clipId}><rect x=${bg.x} y=${bg.y} width=${visW} height=${visH}></rect></clipPath></defs>
      <g clip-path=${`url(#${clipId})`}>${rotated}</g>`;
  }
```

(This moves the `rotation` transform from the `<image>` element itself to a wrapping `<g>`, so it composes correctly with the new clip wrapper — rotating a clipped group rotates the visible window along with the image, same visual result as before when no crop is set.)

- [ ] **Step 2: Update `contentBox` to use the visible (cropped) size**

In `frontend/src/canvas/zfp-canvas.ts`, inside `contentBox()` (around line 311-314):

```ts
      if (f.background && this.layers.background && f.background.visible) {
        const bg = f.background;
        const visW = (bg.crop?.w ?? bg.width) * bg.scale;
        const visH = (bg.crop?.h ?? bg.height) * bg.scale;
        pts.push({ x: bg.x, y: bg.y }, { x: bg.x + visW, y: bg.y + visH });
      }
```

- [ ] **Step 3: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts
git commit -m "feat: render background image crop via a clipPath"
```

---

### Task 3: `CropTool`

**Files:**
- Modify: `frontend/src/canvas/tools.ts` (`ToolId`, new `CropTool`, `createTool`)
- Modify: `frontend/src/panel/panes.ts` (Background section: add a "Crop" button next to the existing "Move" (`image` tool) button)
- Modify: `frontend/src/panel/zfp-panel.ts` (wire `"crop"` into `setTool`'s accepted values, matching how `"image"`/`"calibrate"` are already wired)
- Modify: `frontend/src/i18n.ts` (two new keys)

**Interfaces:**
- Consumes: `setBackgroundCrop` (Task 1), `ToolHost` (existing)
- Produces: `ToolId` gains `"crop"`

- [ ] **Step 1: Add the `ToolId` and `CropTool`**

In `frontend/src/canvas/tools.ts`, extend `ToolId`:

```ts
export type ToolId = "select" | "wall" | "room" | "calibrate" | "measure" | "pan" | "image" | "crop";
```

Add `CropTool` right after `ImageTool` (reuses the same `drag`/`target`/`withBg`-style pattern, but drags one of 8 handles instead of the whole image):

```ts
type CropHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "move";

export class CropTool implements Tool {
  readonly id = "crop" as const;
  private rect: { x: number; y: number; w: number; h: number } | null = null;
  private drag: { handle: CropHandle; start: Pt; origin: { x: number; y: number; w: number; h: number } } | null = null;

  private seed(host: ToolHost): { x: number; y: number; w: number; h: number } | null {
    const bg = host.floor.background;
    if (!bg) return null;
    return bg.crop ? { ...bg.crop } : { x: 0, y: 0, w: bg.width, h: bg.height };
  }

  cursor(): string {
    return this.drag ? "grabbing" : "crosshair";
  }

  /** Pointer position in image-pixel space (world meters / bg.scale, relative to bg.x/y). */
  private toImagePx(host: ToolHost, world: Pt): Pt {
    const bg = host.floor.background!;
    return { x: (world.x - host.floor.background!.x) / bg.scale, y: (world.y - bg.y) / bg.scale };
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const bg = host.floor.background;
    if (!bg) return;
    if (!this.rect) this.rect = this.seed(host);
    if (!this.rect) return;
    const px = this.toImagePx(host, host.world(ev));
    const tol = 10 / (host.vp.scale * bg.scale);
    const r = this.rect;
    const near = (a: number, b: number) => Math.abs(a - b) <= tol;
    let handle: CropHandle = "move";
    const onLeft = near(px.x, r.x);
    const onRight = near(px.x, r.x + r.w);
    const onTop = near(px.y, r.y);
    const onBottom = near(px.y, r.y + r.h);
    if (onLeft && onTop) handle = "nw";
    else if (onRight && onTop) handle = "ne";
    else if (onLeft && onBottom) handle = "sw";
    else if (onRight && onBottom) handle = "se";
    else if (onTop) handle = "n";
    else if (onBottom) handle = "s";
    else if (onLeft) handle = "w";
    else if (onRight) handle = "e";
    this.drag = { handle, start: px, origin: { ...r } };
  }

  private resized(px: Pt): { x: number; y: number; w: number; h: number } | null {
    if (!this.drag || !this.rect) return null;
    const { handle, origin } = this.drag;
    let { x, y, w, h } = origin;
    const dx = px.x - this.drag.start.x;
    const dy = px.y - this.drag.start.y;
    if (handle === "move") return { x: origin.x + dx, y: origin.y + dy, w, h };
    if (handle.includes("w")) {
      x = origin.x + dx;
      w = origin.w - dx;
    }
    if (handle.includes("e")) w = origin.w + dx;
    if (handle.includes("n")) {
      y = origin.y + dy;
      h = origin.h - dy;
    }
    if (handle.includes("s")) h = origin.h + dy;
    return { x, y, w, h };
  }

  move(ev: PointerEvent, host: ToolHost): void {
    if (!this.drag) return;
    const next = this.resized(this.toImagePx(host, host.world(ev)));
    if (next && next.w > 1 && next.h > 1) this.rect = next;
    host.redraw();
  }

  up(): void {
    this.drag = null;
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Enter" && this.rect) {
      this.commit(host);
      return true;
    }
    if (ev.key === "Escape") {
      this.rect = null;
      host.redraw();
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.drag = null;
    this.rect = null;
    host.redraw();
  }

  private commit(host: ToolHost): void {
    const bg = host.floor.background;
    if (!bg || !this.rect) return;
    const clamped = {
      x: Math.max(0, this.rect.x),
      y: Math.max(0, this.rect.y),
      w: Math.min(bg.width - Math.max(0, this.rect.x), this.rect.w),
      h: Math.min(bg.height - Math.max(0, this.rect.y), this.rect.h),
    };
    if (clamped.w <= 0 || clamped.h <= 0) return;
    const full = clamped.x <= 0.5 && clamped.y <= 0.5 && clamped.w >= bg.width - 0.5 && clamped.h >= bg.height - 0.5;
    host.commit((p) => setBackgroundCrop(p, host.floor.id, full ? undefined : clamped));
  }

  overlay(host: ToolHost) {
    const bg = host.floor.background;
    if (!bg) return nothing;
    const r = this.rect ?? this.seed(host);
    if (!r) return nothing;
    const topLeft = host.toScreen({ x: bg.x + r.x * bg.scale, y: bg.y + r.y * bg.scale });
    const w = r.w * bg.scale * host.vp.scale;
    const h = r.h * bg.scale * host.vp.scale;
    const handles: [CropHandle, number, number][] = [
      ["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0],
      ["w", 0, 0.5], ["e", 1, 0.5],
      ["sw", 0, 1], ["s", 0.5, 1], ["se", 1, 1],
    ];
    return svg`
      <rect class="crop-dim" x="0" y="0" width="100%" height="100%" mask="url(#crop-mask)"></rect>
      <mask id="crop-mask"><rect x="0" y="0" width="100%" height="100%" fill="white"></rect>
        <rect x=${topLeft.x} y=${topLeft.y} width=${w} height=${h} fill="black"></rect></mask>
      <rect class="crop-rect" x=${topLeft.x} y=${topLeft.y} width=${w} height=${h}></rect>
      ${handles.map(([_, fx, fy]) => svg`<rect class="crop-handle"
        x=${topLeft.x + w * fx - 5} y=${topLeft.y + h * fy - 5} width="10" height="10" rx="2"></rect>`)}
    `;
  }
}
```

Add `setBackgroundCrop` to the existing `import { ... } from "../project/ops"` block at the top of `tools.ts`, and `CropTool`'s `handles` array first element is intentionally unused (`_`) to keep the tuple's 3-element shape readable — this is fine, not a lint violation in this codebase's existing style (check `tsconfig.json`'s `noUnusedParameters`/`noUnusedLocals`; if either is on, change `[_, fx, fy]` to `([, fx, fy])` instead, which discards the first element without binding a name).

In `createTool`'s `switch`, add:

```ts
    case "crop":
      return new CropTool();
```

- [ ] **Step 2: Add CSS for the new overlay classes**

In `frontend/src/canvas/zfp-canvas.ts`'s `static styles` (search for the existing `.handle {` rule used by `renderSelectionHandles`, and the `.bg.editing` rule used by `ImageTool`'s overlay — add these alongside them):

```css
      .crop-dim {
        fill: rgba(0, 0, 0, 0.45);
        pointer-events: none;
      }
      .crop-rect {
        fill: none;
        stroke: var(--zfp-accent, #fff);
        stroke-width: 1.5;
        pointer-events: none;
      }
      .crop-handle {
        fill: var(--zfp-accent, #fff);
        stroke: #000;
        stroke-width: 1;
        pointer-events: none;
      }
```

(Match whichever accent CSS variable the existing `.handle` rule already uses — `grep -n "\.handle {" -A3 frontend/src/canvas/zfp-canvas.ts` and copy its `fill`/`stroke` values instead of guessing, so the crop UI matches the existing selection-handle look exactly.)

- [ ] **Step 3: Add a "Crop" button in the Background pane**

In `frontend/src/panel/panes.ts`, inside `renderFloorPane`'s background section (the `<div class="btn-row">` that already has the "Move image" and "Calibrate" buttons), add:

```ts
                  <button class="btn small ${ctx.activeTool === "crop" ? "primary" : ""}"
                    @click=${() => ctx.setTool(ctx.activeTool === "crop" ? "select" : "crop")}>
                    ${icon(mdiCrop, 16)} ${t("action.crop_image")}</button>
```

Add `mdiCrop` to the re-exported icon list in `frontend/src/ui/icons.ts` (alphabetical among the existing `mdi...` exports from `@mdi/js`), and import it alongside the other `mdi...` icons already imported at the top of `panes.ts`.

Update the `PaneContext.setTool` signature in `panes.ts` from `setTool(tool: "calibrate" | "image" | "select"): void;` to:

```ts
  setTool(tool: "calibrate" | "image" | "crop" | "select"): void;
```

- [ ] **Step 4: Add i18n keys**

In `frontend/src/i18n.ts`, add to the `en` object near the existing `"action.calibrate_image"`-style keys:

```ts
  "action.crop_image": "Crop image",
```

Run `grep -n "action.calibrate_image\|action.replace_image" frontend/src/i18n.ts` to find every locale block the file defines (it has an `en` object and at least an `es` translation elsewhere in the same file — confirmed by `README.es.md` existing for this project) and add the matching Spanish string (`"action.crop_image": "Recortar imagen",`) to that block too, in the same position relative to its neighbors.

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/canvas/tools.ts frontend/src/canvas/zfp-canvas.ts frontend/src/panel/panes.ts frontend/src/panel/zfp-panel.ts frontend/src/ui/icons.ts frontend/src/i18n.ts
git commit -m "feat: add CropTool for non-destructive background image cropping"
```

---

### Task 4: Manual verification

**Files:** none

- [ ] **Step 1: Verify in the dev server**

Run: `cd frontend && npm run dev`

Upload a background image, click "Crop image", drag a corner handle to shrink the rect, press Enter — confirm only the cropped region renders and `fit to view` now frames the cropped area, not the full image. Re-open the crop tool — confirm it seeds from the current crop. Press Escape mid-drag — confirm no change is committed. Shrink the crop back out to the full image and confirm `crop` is cleared (not stored as a no-op rect) by exporting the plan (JSON) and checking `background.crop` is absent.

- [ ] **Step 2: Commit (if any fixups were needed)**

```bash
git add -A
git commit -m "fix: address manual QA findings for background image crop"
```

(Skip if nothing needed fixing.)
