# Drag-and-Drop Placement Keeps the Device List Open Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dropping a device from the device list onto the plan must not switch the side panel to the inspector, so the user can keep dragging devices one after another.

**Architecture:** `zfp-canvas.ts` `onDrop` emits `zfp-select` right after placing; `zfp-panel.ts` reacts to any non-empty `zfp-select` by switching `_tab` to `"inspector"`. Remove the emit — the click-to-place path already places without selecting.

**Tech Stack:** TypeScript, Lit.

## Global Constraints

- Only the drag-and-drop path changes. Clicking a placed device still opens its inspector (`zfp-device-click` → `openDevice`), unchanged.

---

### Task 1: Stop selecting on drop

**Files:**
- Modify: `frontend/src/canvas/zfp-canvas.ts:842-850` (`onDrop`)

- [ ] **Step 1: Remove the emit**

```ts
  private onDrop = (ev: DragEvent): void => {
    const ieee = ev.dataTransfer?.getData(DEVICE_DRAG_TYPE);
    this._ghost = null;
    if (!ieee || !this.editable) return;
    ev.preventDefault();
    if (!this.placeAtView(ieee, this.eventWorld(ev))) return;
    this.emit("zfp-placed", { ieee });
  };
```

- [ ] **Step 2: Typecheck and test**

Run: `cd frontend && npm run typecheck && npm test`
Expected: clean (no test covers canvas drag events; nothing else references this emit).

- [ ] **Step 3: Manual check**

Run `cd frontend && npm run dev`, switch to Edit, drag two devices from the Devices tab onto the plan in a row — the drawer stays on Devices both times and both devices appear on the plan. Click one placed device → its inspector opens (unchanged behavior).

- [ ] **Step 4: Commit**

```bash
git add frontend/src/canvas/zfp-canvas.ts
git commit -m "fix: keep the device list open after drag-and-drop placement"
```
