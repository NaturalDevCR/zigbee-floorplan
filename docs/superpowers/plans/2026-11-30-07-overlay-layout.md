# Overlay Layout (Messages Without Overlap) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything that floats over the plan (layers/tool options, notices, drawer toggle, toasts, tool hint, zoom) is laid out by one CSS grid, so banners, toasts and the hint can never cover each other or the controls, and the "no link data" banner can be closed for the session.

**Architecture:** A new pure module `frontend/src/panel/notices.ts` decides which notices show (moved out of `renderOverlays()`, plus the stale-bundle notice and the session dismissal flag) and is unit-tested. `zfp-panel.ts` renders one `.overlay` (absolute, `inset: 0`, `pointer-events: none`, an inline-size container) holding a `.overlay-grid` with cells `left | notices | right` on top and `scale | messages | zoom` at the bottom; `<zfp-toast>` moves into the `messages` cell above the hint and stops positioning itself. A container query (overlay < 760 px) and the HA `narrow` flag collapse the grid; the medium-width floating drawer and the narrow rail/sheet shift the overlay so nothing sits under them.

**Tech Stack:** TypeScript, Lit, Vitest

## Global Constraints

- Every new user-facing string has keys in both `en` and `es` blocks of `frontend/src/i18n.ts` (Spanish: neutral/rioplatense, never Portuguese).
- Lit + TypeScript; follow existing file patterns (tools in `canvas/tools.ts`, rendering in `canvas/zfp-canvas.ts`, inspector in `panel/panes.ts`).
- The canvas overlay becomes a CSS grid: top row = [left controls | notices | right controls], bottom row = [— | hint + toasts | zoom]. Banners live in the top-center cell, stack vertically, wrap their text (no fixed `max-content`) and never sit under the layers/tool-options column or the drawer toggle.
- Toasts and the tool hint share one bottom-center stack (toasts above the hint), so they can't cover each other. `zfp-toast` stops positioning itself absolutely; the panel places it.
- The "N devices have no link data" banner gets a close button (hidden for the rest of the session).
- Narrow layout keeps the same cells collapsed into one column.

## Audit of absolutely positioned overlays (today's `zfp-panel.ts` / `toast.ts` / `zfp-canvas.ts`)

| Element | Today | After this plan |
|---|---|---|
| `.top-left` (layers fab, `.popover`, `.tool-options`) | absolute top-left, z 4 | `.ov-left` cell; popover absolute inside the cell (wide) or in flow (collapsed) |
| `.banners` | absolute top center, `width: max-content`, `max-width: calc(100% - 280px)`; `.narrow` top 58 px | `.ov-notices` cell, banners wrap |
| `.update-bar` | absolute in `.app`, `top: header + 12px` — sits exactly on top of `.banners` | becomes the first notice (`"update"`) in `.ov-notices` |
| `.drawer-toggle` | absolute top right | `.ov-right` cell |
| `.zoom` | absolute bottom right; `.narrow` bottom 84 px | `.ov-zoom` cell; rail clearance via grid padding only when the rail exists |
| `.hint-pill` | absolute bottom 16 px center | `.ov-messages` cell, under the toasts |
| `zfp-toast .stack` | absolute bottom 24 px center (covers the hint) | static; host placed in `.ov-messages` |
| `zfp-canvas .scale-bar` (shadow DOM) | absolute bottom-left | unchanged; `.ov-scale` reserves the bottom-left cell for it |
| `.narrow .rail` | absolute bottom center, z 6 | unchanged; `.narrow .body.editing .overlay-grid` pads 84 px at the bottom |
| `.narrow .drawer` (bottom sheet, z 8) | — | overlay raised to z 9 while the sheet is open so toasts stay visible; zoom hidden |
| floating `.drawer` (≤ 1100 px, z 8) | covers zoom/right side of the plan | overlay's `right` inset moves left of the drawer |
| `.menu`, `.scrim`, `.empty`, `zfp-canvas` | header menus / full-stage layers | unchanged |

---

### Task 1: Notices model and session dismissal

**Files:**
- Create: `frontend/src/panel/notices.ts`
- Modify: `frontend/src/i18n.ts` (en block after `"banner.unlinked_one"` ~line 189; es block after `"banner.unlinked_one"` ~line 455)
- Test: `frontend/test/notices.test.ts`

**Interfaces:**
- Consumes: `getTopology(network: NetworkState | null): Topology` from `frontend/src/topology.ts`; `NetworkState` from `frontend/src/types.ts`.
- Produces:
  - `type OverlayNoticeId = "update" | "no_data" | "bridge_offline" | "scan_hint" | "unlinked"`
  - `interface OverlayNotice { id: OverlayNoticeId; count?: number }`
  - `interface OverlayNoticeInput { network: NetworkState | null; isAdmin: boolean; staleBundle: boolean; unlinkedDismissed: boolean; planVisible: boolean }`
  - `overlayNotices(input: OverlayNoticeInput): OverlayNotice[]`
  - `UNLINKED_DISMISSED_KEY = "zigbee-floorplan:unlinked-dismissed"`
  - `type FlagStore = Pick<Storage, "getItem" | "setItem">`
  - `loadUnlinkedDismissed(store?: FlagStore | null): boolean`
  - `saveUnlinkedDismissed(store?: FlagStore | null): void`
  - i18n key `banner.dismiss`

- [ ] **Step 1: Write the failing test** — create `frontend/test/notices.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { translator } from "../src/i18n";
import {
  loadUnlinkedDismissed,
  overlayNotices,
  saveUnlinkedDismissed,
  UNLINKED_DISMISSED_KEY,
  type FlagStore,
  type OverlayNoticeInput,
} from "../src/panel/notices";
import type { DeviceType, NetworkState, ZDevice, ZLink } from "../src/types";

const dev = (ieee: string, type: DeviceType): ZDevice => ({
  ieee, name: ieee, type, model: null, vendor: null, description: null, power_source: null,
  network_address: null, interview_completed: true, supported: true, available: true,
  lqi: null, battery: null, last_seen: null, ha_device_id: null,
});

const link = (a: string, b: string, lqi = 200): ZLink => ({
  a: a < b ? a : b, b: a < b ? b : a, lqi, lqi_ab: lqi, lqi_ba: lqi, relationship: "sibling", parent: null, depth: null,
});

const net = (devices: ZDevice[], links: ZLink[], extra: Partial<NetworkState> = {}): NetworkState => ({
  bridge_online: true, devices, links, scan: { status: "idle", last_scan: null, error: null }, ...extra,
});

const input = (network: NetworkState | null, over: Partial<OverlayNoticeInput> = {}): OverlayNoticeInput => ({
  network, isAdmin: true, staleBundle: false, unlinkedDismissed: false, planVisible: true, ...over,
});

// C–R–S are linked; Y and Z have no link data. A fresh object each call (getTopology caches per object).
const mesh = () =>
  net(
    [dev("C", "Coordinator"), dev("R", "Router"), dev("S", "EndDevice"), dev("Y", "EndDevice"), dev("Z", "Router")],
    [link("C", "R", 220), link("R", "S", 180)],
  );

const memory = (): FlagStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe("overlayNotices", () => {
  it("reports missing data when there is no network state", () => {
    expect(overlayNotices(input(null))).toEqual([{ id: "no_data" }]);
  });

  it("reports missing data when the bridge state is unknown and there are no devices", () => {
    expect(overlayNotices(input(net([], [], { bridge_online: null })))).toEqual([{ id: "no_data" }]);
  });

  it("reports an offline bridge", () => {
    expect(overlayNotices(input(net([dev("C", "Coordinator")], [], { bridge_online: false })))).toEqual([{ id: "bridge_offline" }]);
  });

  it("suggests a scan to admins only when there are devices but no links", () => {
    const n = () => net([dev("C", "Coordinator"), dev("R", "Router")], []);
    expect(overlayNotices(input(n()))).toEqual([{ id: "scan_hint" }]);
    expect(overlayNotices(input(n(), { isAdmin: false }))).toEqual([]);
  });

  it("shows no link notice while a scan is running", () => {
    const scanning = { status: "scanning" as const, last_scan: null, error: null };
    expect(overlayNotices(input(net([dev("C", "Coordinator"), dev("R", "Router")], [], { scan: scanning })))).toEqual([]);
    expect(overlayNotices(input({ ...mesh(), scan: scanning }))).toEqual([]);
  });

  it("counts devices without link data, ignoring the coordinator", () => {
    expect(overlayNotices(input(mesh()))).toEqual([{ id: "unlinked", count: 2 }]);
  });

  it("shows nothing when every device has an uplink", () => {
    expect(overlayNotices(input(net([dev("C", "Coordinator"), dev("R", "Router")], [link("C", "R")])))).toEqual([]);
  });

  it("dismissal hides only the unlinked notice", () => {
    expect(overlayNotices(input(mesh(), { unlinkedDismissed: true }))).toEqual([]);
    expect(overlayNotices(input(null, { unlinkedDismissed: true }))).toEqual([{ id: "no_data" }]);
    expect(overlayNotices(input(net([dev("C", "Coordinator")], [], { bridge_online: false }), { unlinkedDismissed: true }))).toEqual([
      { id: "bridge_offline" },
    ]);
  });

  it("puts the update notice first and stacks it with a network notice", () => {
    expect(overlayNotices(input(mesh(), { staleBundle: true })).map((n) => n.id)).toEqual(["update", "unlinked"]);
  });

  it("without a plan on screen shows only the update notice", () => {
    expect(overlayNotices(input(null, { planVisible: false }))).toEqual([]);
    expect(overlayNotices(input(mesh(), { planVisible: false, staleBundle: true }))).toEqual([{ id: "update" }]);
  });
});

describe("unlinked dismissal flag", () => {
  it("round-trips through the store", () => {
    const store = memory();
    expect(loadUnlinkedDismissed(store)).toBe(false);
    saveUnlinkedDismissed(store);
    expect(store.data.get(UNLINKED_DISMISSED_KEY)).toBe("1");
    expect(loadUnlinkedDismissed(store)).toBe(true);
  });

  it("ignores foreign values", () => {
    const store = memory();
    store.data.set(UNLINKED_DISMISSED_KEY, "true");
    expect(loadUnlinkedDismissed(store)).toBe(false);
  });

  it("tolerates missing or throwing storage", () => {
    const broken: FlagStore = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadUnlinkedDismissed(null)).toBe(false);
    expect(() => saveUnlinkedDismissed(null)).not.toThrow();
    expect(loadUnlinkedDismissed(broken)).toBe(false);
    expect(() => saveUnlinkedDismissed(broken)).not.toThrow();
  });
});

describe("banner.dismiss label", () => {
  it("exists in English and Spanish", () => {
    expect(translator("en")("banner.dismiss")).toBe("Hide for this session");
    expect(translator("es")("banner.dismiss")).toBe("Ocultar durante esta sesión");
  });
});
```

Note on the fixture: `Z` is a Router with no links (Dijkstra never reaches it → uplink `null`), `Y` is an end device with no links (no candidates → uplink stays `null`), `S` attaches to `R`. So the unlinked count is 2.

- [ ] **Step 2: Run it, expect FAIL**

Run: `cd frontend && npx vitest run test/notices.test.ts`
Expected: FAIL — `Failed to resolve import "../src/panel/notices" from "test/notices.test.ts"`.

- [ ] **Step 3: Implement** — create `frontend/src/panel/notices.ts`:

```ts
import { getTopology } from "../topology";
import type { NetworkState } from "../types";

/** Notices shown in the plan overlay's top-center cell. */
export type OverlayNoticeId = "update" | "no_data" | "bridge_offline" | "scan_hint" | "unlinked";

export interface OverlayNotice {
  id: OverlayNoticeId;
  /** devices without link data; only set for "unlinked" */
  count?: number;
}

export interface OverlayNoticeInput {
  network: NetworkState | null;
  isAdmin: boolean;
  /** a newer frontend bundle is installed than the one running */
  staleBundle: boolean;
  /** the user closed the "no link data" notice this session */
  unlinkedDismissed: boolean;
  /** a floor or the site view is on screen; network notices only make sense over a plan */
  planVisible: boolean;
}

/** Notices to show, in display order: the update notice first, then at most one network notice. */
export function overlayNotices(input: OverlayNoticeInput): OverlayNotice[] {
  const out: OverlayNotice[] = [];
  if (input.staleBundle) out.push({ id: "update" });
  if (!input.planVisible) return out;
  const net = input.network;
  if (net === null || (!net.devices.length && net.bridge_online === null)) {
    out.push({ id: "no_data" });
  } else if (net.bridge_online === false) {
    out.push({ id: "bridge_offline" });
  } else if (net.scan.status !== "scanning") {
    if (!net.links.length) {
      if (input.isAdmin && net.devices.length) out.push({ id: "scan_hint" });
    } else if (!input.unlinkedDismissed) {
      const topo = getTopology(net);
      const count = net.devices.filter((d) => d.type !== "Coordinator" && topo.uplink.get(d.ieee) === null).length;
      if (count) out.push({ id: "unlinked", count });
    }
  }
  return out;
}

export const UNLINKED_DISMISSED_KEY = "zigbee-floorplan:unlinked-dismissed";

/** The slice of Web Storage the dismissal flag needs (sessionStorage in the panel). */
export type FlagStore = Pick<Storage, "getItem" | "setItem">;

function sessionStore(): FlagStore | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null; // accessing storage throws when site data is blocked
  }
}

/** True when the "no link data" notice was closed earlier in this browser tab's session. */
export function loadUnlinkedDismissed(store: FlagStore | null = sessionStore()): boolean {
  try {
    return store?.getItem(UNLINKED_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveUnlinkedDismissed(store: FlagStore | null = sessionStore()): void {
  try {
    store?.setItem(UNLINKED_DISMISSED_KEY, "1");
  } catch {
    /* storage unavailable: the panel's in-memory flag still hides it until reload */
  }
}
```

In `frontend/src/i18n.ts`, en block, right after `"banner.unlinked_one": "1 device has no link data — scan the network to map how it connects.",` add:

```ts
  "banner.dismiss": "Hide for this session",
```

es block, right after `"banner.unlinked_one": "1 dispositivo no tiene datos de enlace — escanea la red para mapear cómo se conecta.",` add:

```ts
  "banner.dismiss": "Ocultar durante esta sesión",
```

- [ ] **Step 4: Run, expect PASS**

Run: `cd frontend && npx vitest run test/notices.test.ts` → all pass.
Then: `cd frontend && npm run typecheck && npm test` → clean.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/notices.ts frontend/test/notices.test.ts frontend/src/i18n.ts
git commit -m "feat: overlay notices model with a session-dismissable unlinked notice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: One overlay grid in the panel; toasts stacked above the hint

**Files:**
- Modify: `frontend/src/panel/zfp-panel.ts` — imports (lines 1, 47–82, 84–90), `static properties` (~line 156), declarations (~line 184), constructor (~line 223), delete `renderUpdateBar()` (lines 373–379), `render()` (lines 751–766), replace `renderOverlays()` (lines 962–1013), new `renderNotice()`/`dismissUnlinked()`, styles (`.top-left` ~1548, `.popover` ~1578, `.banners`…`.hint-pill` ~1642–1714, `.update-bar` ~1833–1854)
- Modify: `frontend/src/ui/toast.ts` (render + styles)

**Interfaces:**
- Consumes: `overlayNotices`, `loadUnlinkedDismissed`, `saveUnlinkedDismissed`, `OverlayNotice` (Task 1); `isStaleBundle` (`frontend/src/version.ts`); `repeat` (`lit/directives/repeat.js`); `mdiClose` (`frontend/src/ui/icons.ts`).
- Produces: `ZigbeeFloorplanPanel.renderOverlays(hasView: boolean): TemplateResult`, `renderNotice(n: OverlayNotice): TemplateResult`, `dismissUnlinked(): void`, state `_unlinkedDismissed: boolean`; CSS cells `.overlay`, `.overlay-grid`, `.ov-left`, `.ov-controls`, `.ov-notices`, `.ov-right`, `.ov-scale`, `.ov-messages`, `.ov-zoom` (container name `zfp-overlay`), used by Task 3.

No unit test: this task is markup and CSS only (Vitest runs in `node` without a DOM); the notice logic it renders is covered by Task 1. Verification is typecheck, the full suite, and the dev-server check in Step 6.

- [ ] **Step 1: Imports and state**

Line 1 stays; add after it:

```ts
import { repeat } from "lit/directives/repeat.js";
```

In the `../ui/icons` import list add `mdiClose,` (e.g. after `mdiSync,`).

Delete the line `import { getTopology } from "../topology";` (its only use moves to `notices.ts`; `noUnusedLocals` would fail otherwise). Keep `import { isStaleBundle } from "../version";`.

After `import { paneStyles } from "./pane-styles";` add:

```ts
import { loadUnlinkedDismissed, overlayNotices, saveUnlinkedDismissed, type OverlayNotice } from "./notices";
```

In `static properties`, after `_layersOpen: { state: true },` add:

```ts
    _unlinkedDismissed: { state: true },
```

After `declare _layersOpen: boolean;` add:

```ts
  /** "no link data" notice closed this session (sessionStorage) */
  declare _unlinkedDismissed: boolean;
```

In the constructor, after `this._layersOpen = false;` add:

```ts
    this._unlinkedDismissed = loadUnlinkedDismissed();
```

- [ ] **Step 2: `render()` and the update bar**

Delete the whole `renderUpdateBar()` method (it becomes the `"update"` notice). Replace the returned template of `render()` with:

```ts
    return html`
      <div class="app ${this.narrow ? "narrow" : ""}">
        ${this.renderHeader()}
        <div class="body ${showDrawer ? "with-drawer" : ""} ${railed ? "editing" : ""}">
          ${railed ? this.renderRail() : nothing}
          <main class="stage">
            ${hasView ? this.renderCanvas() : this.renderEmpty()}
            ${this.renderOverlays(hasView)}
          </main>
          ${showDrawer ? this.renderDrawer() : nothing}
        </div>
        <zfp-dialog></zfp-dialog>
      </div>
    `;
```

(`<zfp-toast>` now lives inside the overlay, which is rendered in every ready state — also over the empty state — so `this.toast` keeps finding it and toasts from `onNotice`, uploads and imports still show.)

- [ ] **Step 3: Replace `renderOverlays()` and add the notice helpers**

Replace the whole `renderOverlays()` method with the following three methods. If plans 01/03/04 changed the tool list in the tool-options condition (`this._tool === "wall" || …`), copy that condition verbatim into `toolOptions` below instead of today's list.

```ts
  private renderOverlays(hasView: boolean): TemplateResult {
    const t = this.t;
    const ctrl = this.ctrl!;
    const net = ctrl.network;
    const notices = overlayNotices({
      network: net,
      isAdmin: !!ctrl.info?.is_admin,
      staleBundle: isStaleBundle(ctrl.info?.frontend_hash),
      unlinkedDismissed: this._unlinkedDismissed,
      planVisible: hasView,
    });
    const hint = !hasView
      ? null
      : this._placing
        ? t("hint.place", { name: net?.devices.find((d) => d.ieee === this._placing)?.name ?? "" })
        : this.canEdit
          ? this._site
            ? t("hint.site")
            : t(`hint.${this._tool === "image" ? "pan" : this._tool}` as I18nKey)
          : null;
    const toolOptions =
      hasView &&
      this.canEdit &&
      !this._site &&
      (this._tool === "wall" || this._tool === "room" || this._tool === "select" || this._tool === "item");
    const layersOpen = hasView && this._layersOpen;
    // One grid over the plan, so nothing floating can overlap:
    // top [left controls | notices | right controls], bottom [scale bar | toasts + hint | zoom].
    return html`<div class="overlay">
      <div class="overlay-grid">
        <div class="ov-left ${layersOpen ? "layers-open" : ""}">
          ${hasView
            ? html`<div class="ov-controls">
                  <button class="fab ${this._layersOpen ? "active" : ""}" aria-expanded=${this._layersOpen}
                    @click=${() => (this._layersOpen = !this._layersOpen)}>
                    ${icon(mdiLayersOutline, 18)}<span>${t("layers.title")}</span></button>
                  ${toolOptions ? this.renderToolOptions() : nothing}
                </div>
                ${layersOpen ? this.renderLayers() : nothing}`
            : nothing}
        </div>
        <div class="ov-notices" role="status">
          ${repeat(notices, (n) => n.id, (n) => this.renderNotice(n))}
        </div>
        <div class="ov-right">
          ${hasView && !this._drawer
            ? html`<button class="fab drawer-toggle" @click=${() => (this._drawer = true)}>
                ${icon(mdiDevices, 18)}<span>${t("tab.devices")}</span></button>`
            : nothing}
        </div>
        <div class="ov-scale" aria-hidden="true"></div>
        <div class="ov-messages">
          <zfp-toast></zfp-toast>
          ${hint && !this.narrow ? html`<div class="hint-pill">${hint}</div>` : nothing}
        </div>
        <div class="ov-zoom">
          ${hasView
            ? html`<div class="zoom">
                <button class="icon-btn" title=${t("action.zoom_in")} @click=${() => this.canvas?.zoomBy(1.3)}>${icon(mdiPlus)}</button>
                <button class="icon-btn" title=${t("action.zoom_out")} @click=${() => this.canvas?.zoomBy(1 / 1.3)}>${icon(mdiMinus)}</button>
                <button class="icon-btn" title="${t("action.fit")} (F)" @click=${() => this.canvas?.fit()}>${icon(mdiFitToScreenOutline)}</button>
              </div>`
            : nothing}
        </div>
      </div>
    </div>`;
  }

  private renderNotice(n: OverlayNotice): TemplateResult {
    const t = this.t;
    const ctrl = this.ctrl!;
    const scan = ctrl.info?.is_admin
      ? html`<button class="btn small primary" @click=${() => this.scan()}>${t("action.scan")}</button>`
      : nothing;
    switch (n.id) {
      case "update":
        return html`<div class="banner accent">${icon(mdiSync, 18)}<span class="text">${t("banner.update")}</span>
          <button class="btn small primary" @click=${() => location.reload()}>${t("action.reload")}</button></div>`;
      case "no_data":
        return html`<div class="banner warn">${icon(mdiAlertOutline, 18)}
          <span class="text">${t("banner.no_data", { topic: ctrl.info?.base_topic ?? "zigbee2mqtt" })}</span></div>`;
      case "bridge_offline":
        return html`<div class="banner bad">${icon(mdiAlertOutline, 18)}<span class="text">${t("banner.bridge_offline")}</span></div>`;
      case "scan_hint":
        return html`<div class="banner">${icon(mdiRadar, 18)}<span class="text">${t("banner.scan_hint")}</span>${scan}</div>`;
      case "unlinked":
        return html`<div class="banner warn">${icon(mdiAlertOutline, 18)}
          <span class="text">${n.count === 1 ? t("banner.unlinked_one") : t("banner.unlinked", { n: n.count ?? 0 })}</span>
          ${scan}
          <button class="icon-btn dismiss" title=${t("banner.dismiss")} aria-label=${t("banner.dismiss")}
            @click=${() => this.dismissUnlinked()}>${icon(mdiClose, 16)}</button></div>`;
    }
  }

  private dismissUnlinked(): void {
    this._unlinkedDismissed = true;
    saveUnlinkedDismissed();
  }
```

- [ ] **Step 4: Panel styles**

(a) Replace the `.top-left { … }` block (today lines 1548–1558) with:

```css
      /* Everything floating over the plan lives in one grid so nothing can overlap:
         top [left controls | notices | right controls], bottom [scale bar | toasts + hint | zoom].
         The grid lets clicks through to the plan; only the controls themselves take them. */
      .overlay {
        position: absolute;
        inset: 0;
        z-index: 3;
        pointer-events: none;
        container: zfp-overlay / inline-size;
      }
      .overlay-grid {
        box-sizing: border-box;
        height: 100%;
        display: grid;
        grid-template-columns: auto minmax(240px, 1fr) auto;
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-areas:
          "left notices right"
          ". . ."
          "scale messages zoom";
        gap: 8px 12px;
        padding: 12px 12px 16px;
      }
      .ov-left {
        grid-area: left;
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        min-width: 0;
      }
      /* the layers menu (230px + 2×8px padding) drops below the button: keep it inside this column */
      .ov-left.layers-open {
        min-width: 246px;
      }
      .ov-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 8px;
        max-width: 100%;
      }
      .ov-notices {
        grid-area: notices;
        display: grid;
        justify-items: center;
        align-content: start;
        gap: 8px;
        min-width: 0;
      }
      .ov-right {
        grid-area: right;
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
      }
      /* keeps the canvas's own scale bar (bottom-left, drawn by zfp-canvas) clear of the messages */
      .ov-scale {
        grid-area: scale;
        width: 120px;
      }
      .ov-messages {
        grid-area: messages;
        display: grid;
        justify-items: center;
        align-content: end;
        min-width: 0;
      }
      .ov-messages zfp-toast {
        justify-self: stretch;
        min-width: 0;
      }
      .ov-zoom {
        grid-area: zoom;
        display: flex;
        justify-content: flex-end;
        align-items: flex-end;
      }
      .ov-controls > *,
      .ov-right > *,
      .popover,
      .banner,
      .zoom {
        pointer-events: auto;
      }
```

(b) Replace the `.popover { … }` block with:

```css
      .popover {
        position: absolute;
        top: 44px;
        left: 0;
        width: 230px;
        max-height: min(60vh, 480px);
        overflow-y: auto;
        padding: 8px;
        border-radius: 14px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow-lg);
        display: grid;
        gap: 2px;
        animation: drop 0.15s var(--zfp-ease);
      }
```

(c) Replace everything from `.banners {` through the end of the `.hint-pill { … }` block (today lines 1642–1714: `.banners`, `.narrow .banners`, `.banner`, `.banner.warn`, `.banner.bad`, `.zoom`, `.narrow .zoom`, `.drawer-toggle`, `.hint-pill`) with:

```css
      .banner {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 6px 8px 6px 14px;
        min-height: 36px;
        border-radius: 18px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        font-size: 13px;
        line-height: 1.35;
        animation: drop 0.2s var(--zfp-ease);
      }
      .banner > .icon,
      .banner > .btn,
      .banner > .icon-btn {
        flex: none;
      }
      /* long (Spanish) notices wrap inside their pill instead of growing past the cell */
      .banner .text {
        flex: 1 1 auto;
        min-width: 0;
        padding: 3px 0;
        overflow-wrap: break-word;
      }
      .banner.warn {
        color: var(--zfp-warning);
      }
      .banner.bad {
        color: var(--zfp-error);
      }
      .banner.accent {
        background: var(--zfp-accent);
        color: var(--zfp-on-accent);
        box-shadow: var(--zfp-shadow-lg);
      }
      .banner.accent .btn.primary {
        background: var(--zfp-on-accent);
        color: var(--zfp-accent);
      }
      .banner .dismiss {
        width: 28px;
        height: 28px;
        color: inherit;
      }
      .zoom {
        display: grid;
        border-radius: 14px;
        background: var(--zfp-surface);
        box-shadow: var(--zfp-shadow);
        padding: 2px;
      }
      .hint-pill {
        max-width: 100%;
        box-sizing: border-box;
        padding: 8px 16px;
        border-radius: 18px;
        background: color-mix(in srgb, var(--zfp-surface) 92%, transparent);
        backdrop-filter: blur(6px);
        box-shadow: var(--zfp-shadow);
        font-size: 12.5px;
        color: var(--zfp-text-2);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        pointer-events: none;
      }
```

(d) Delete the `.update-bar { … }` and `.update-bar .btn.primary { … }` blocks (today lines 1833–1854).

- [ ] **Step 5: `zfp-toast` stops positioning itself** — in `frontend/src/ui/toast.ts`:

Add a doc comment above the class:

```ts
/**
 * Stack of short-lived messages. It does not position itself: the host page places the element
 * (the panel puts it in the overlay's bottom-center cell, above the tool hint).
 */
export class ZfpToast extends LitElement {
```

In `render()`, change the opening tag of the stack to:

```ts
    return html`<div class="stack ${this._items.length ? "has-items" : ""}" role="status" aria-live="polite">
```

Replace the `.stack { … }` block and the `.toast { … }` block with:

```css
      :host {
        display: block;
        /* empty space around the toasts lets clicks through to whatever is below */
        pointer-events: none;
      }
      .stack {
        display: grid;
        justify-items: center;
        gap: 8px;
      }
      /* room above whatever the host stacks below the toasts (the tool hint) */
      .stack.has-items {
        margin-bottom: 8px;
      }
      .toast {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 6px 6px 6px 14px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--zfp-text) 92%, var(--zfp-surface));
        color: var(--zfp-surface);
        font-size: 14px;
        box-shadow: var(--zfp-shadow-lg);
        animation: rise 0.22s var(--zfp-ease);
        pointer-events: auto;
      }
      .toast > .icon,
      .toast > .icon-btn {
        flex: none;
      }
      .toast span {
        min-width: 0;
        overflow-wrap: break-word;
      }
```

(keep `.toast.error .icon`, `.toast .icon-btn` and `@keyframes rise` as they are.)

- [ ] **Step 6: Verify**

Run: `cd frontend && npm run typecheck && npm test` → clean, all tests pass.
Smoke: `cd frontend && npm run dev`, open `http://localhost:5173/?demo=unscanned` in a ≥ 1300 px window, switch to Editar → the unlinked banner sits top-center between the tool options and the right edge, wraps if needed, has a ×; the hint pill is bottom-center; zoom bottom-right; drawing on the plan near the top center (beside the banner) still works.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/panel/zfp-panel.ts frontend/src/ui/toast.ts
git commit -m "feat: lay out plan overlays in one grid so notices, toasts and the hint never overlap

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Collapsed overlay (narrow / slim plan), floating drawer, rail and bottom sheet

**Files:**
- Modify: `frontend/src/panel/zfp-panel.ts` styles — inside the existing `@container zfp-app (max-width: 1100px) { … }` block (~line 1206), and new rules right after the `.ov-controls > *, … { pointer-events: auto; }` block added in Task 2.

**Interfaces:**
- Consumes: Task 2's `.overlay`, `.overlay-grid`, `.ov-*` cells and the `zfp-overlay` container; existing `.app.narrow`, `.body.editing` (set exactly when the tool rail renders), `.body.with-drawer` (set when the drawer shows).
- Produces: CSS only.

No unit test (CSS only; logic-free). Verified in Step 3 and Task 4.

- [ ] **Step 1: Shift the overlay left of the floating drawer** — inside `@container zfp-app (max-width: 1100px) { … }`, after the `.app:not(.narrow) .drawer { … }` rule, add:

```css
        /* the drawer floats over the plan's right side: keep the overlay (zoom, toggle, messages) beside it */
        .app:not(.narrow) .body.with-drawer .overlay {
          right: min(348px, calc(100% - 160px));
        }
```

(348 px = drawer width 340 + its 8 px inset. The overlay then measures narrower, so the collapse below kicks in automatically when it drops under 760 px.)

- [ ] **Step 2: Collapse, rail and sheet rules** — right after the `.ov-controls > *, .ov-right > *, .popover, .banner, .zoom { pointer-events: auto; }` block, add:

```css
      /* Collapsed overlay (HA narrow layout, or a plan too slim for three columns): one column —
         controls share the first row, notices and messages take the full width, zoom stays at the
         bottom-right so it doesn't move when a toast appears. */
      .narrow .overlay-grid {
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: auto auto minmax(0, 1fr) auto auto;
        grid-template-areas:
          "left right"
          "notices notices"
          ". ."
          "messages messages"
          "scale zoom";
      }
      .narrow .ov-scale {
        width: auto;
      }
      .narrow .ov-left.layers-open {
        min-width: 0;
      }
      /* in one column the layers menu pushes the notices down instead of covering them */
      .narrow .popover {
        position: static;
        max-height: 50vh;
      }
      @container zfp-overlay (max-width: 759px) {
        .overlay-grid {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-rows: auto auto minmax(0, 1fr) auto auto;
          grid-template-areas:
            "left right"
            "notices notices"
            ". ."
            "messages messages"
            "scale zoom";
        }
        .ov-scale {
          width: auto;
        }
        .ov-left.layers-open {
          min-width: 0;
        }
        .popover {
          position: static;
          max-height: 50vh;
        }
      }
      /* the narrow tool rail floats at the bottom center: keep messages and zoom above it */
      .narrow .body.editing .overlay-grid {
        padding-bottom: 84px;
      }
      /* the narrow drawer is a bottom sheet (z 8): toasts stay visible over it, zoom hides behind it */
      .narrow .body.with-drawer .overlay {
        z-index: 9;
      }
      .narrow .body.with-drawer .ov-zoom {
        visibility: hidden;
      }
```

- [ ] **Step 3: Verify**

Run: `cd frontend && npm run typecheck && npm test` → clean.
Smoke: `npm run dev`, `?demo=unscanned`, window at ~1000 px with the drawer open → zoom and banner sit left of the floating drawer; DevTools device mode 375 px → Capas and Dispositivos share the first row, the banner spans the width below, zoom is bottom-right; in Editar the zoom sits above the bottom tool rail.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/panel/zfp-panel.ts
git commit -m "feat: collapse the overlay grid on narrow layouts and keep it clear of the drawer and rail

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Manual verification

No code. Run `cd frontend && npm run dev` and open the printed URL (default `http://localhost:5173/`; the dev harness defaults to Spanish, `?lang=en` for English, `?dark` for dark mode). The panel switches to narrow at ≤ 870 px window width. To fire a toast on demand, run in the DevTools console:

```js
document.querySelector("zigbee-floorplan-panel").shadowRoot.querySelector("zfp-toast")
  .show("Mensaje de prueba bastante largo para comprobar que el aviso se ajusta y no tapa la pista de la herramienta", "error", 20000)
```

- [ ] **Wide (≥ 1300 px), `?demo=unscanned`, Editar, tool Paredes:** layers fab + material/thickness/grid options top-left; the unlinked banner is centered in the remaining space, wraps onto 2 lines if needed, never touches the tool options; drawer open → nothing at top-right; close the drawer → "Dispositivos" fab top-right, banner stays clear of it.
- [ ] **Long Spanish banner, `?nodata`:** "No hay datos de Zigbee2MQTT en el topic …" wraps inside its pill (no `max-content` overflow), centered, not under the top-left column or the toggle; no × on this banner.
- [ ] **Toast + hint at once (wide, Editar, Selección):** fire the console toast → it appears directly above the hint pill, both fully readable; fire it 3× with different texts → the stack grows upward, the hint stays put; the toast × closes it; clicking/dragging on the plan beside the toast and in the empty top-center area still selects/draws (overlay lets clicks through).
- [ ] **Layers menu open with a banner:** at 1400 px and at ~1000 px (drawer closed), open Capas → the menu drops below the fab, the banner shifts right (left column ≥ 246 px), they never overlap; every layer checkbox clickable; with the menu open at a slim width (< 760 px plan width) the menu pushes the banner down instead of covering it.
- [ ] **Dismiss:** click × on the unlinked banner → gone; switch floors, toggle Ver/Editar, reload the tab → still hidden (sessionStorage); open the same URL in a new tab → shown again. Tooltip reads "Ocultar durante esta sesión" (es) / "Hide for this session" (`?lang=en`).
- [ ] **Medium width (~1000 px, drawer open → floats):** banner, hint, toasts and zoom stay left of the drawer, nothing hidden under it; close the drawer → zoom returns to the right edge.
- [ ] **Narrow (DevTools device mode, 375 × 812), Ver:** Capas top-left and Dispositivos top-right on one row; banner full-width below; no hint pill; zoom bottom-right; console toast appears full-width above the zoom.
- [ ] **Narrow, Editar:** tool rail at the bottom center; zoom and toasts sit above it, no overlap; tool options wrap under the Capas fab and scroll horizontally; open Capas → menu in flow, banner pushed down.
- [ ] **Narrow, device sheet open (tap Dispositivos):** the console toast is visible over the sheet; zoom is hidden; top controls still usable.
- [ ] **Empty state, `?empty`:** no overlay controls; "Crear el primer piso" clickable; console toast appears bottom-center.
- [ ] **Scale bar:** at 1400 px and 375 px the canvas scale bar (bottom-left) is not covered by the hint pill.
- [ ] **Site view** (if the fixture has several buildings, pick "Todos los edificios"): hint "Arrastra un edificio…" bottom-center, overlay intact.
- [ ] **Dark mode `?dark`:** banners, toasts and hint readable.
- [ ] **Update notice:** not reproducible in dev (`LOADED_BUNDLE_HASH` is null without `?v=`); covered by `test/notices.test.ts` ("puts the update notice first…"). Optionally verify in a real HA install after upgrading the integration without reloading: the accent "Hay una nueva versión…" notice appears as the first banner, above any network notice, with Recargar working.
