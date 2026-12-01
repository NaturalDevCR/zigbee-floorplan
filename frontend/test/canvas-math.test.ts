import { describe, expect, it } from "vitest";
import { gridPoint, gridSteps, readSnapPrefs, snapContextFor, snapPoint, type SnapContext } from "../src/canvas/snapping";
import { fitViewport, toScreen, toWorld, zoomAt } from "../src/canvas/viewport";
import { addBuilding, addFloor, addRoom, addWalls, createProject, setWallCurve } from "../src/project/ops";
import type { Pt, Wall } from "../src/types";

describe("viewport", () => {
  const v = { scale: 50, tx: 100, ty: 20 };

  it("round-trips world and screen", () => {
    const w = toWorld(v, toScreen(v, { x: 3, y: -2 }));
    expect(w.x).toBeCloseTo(3);
    expect(w.y).toBeCloseTo(-2);
  });

  it("zoomAt keeps the world point under the cursor fixed", () => {
    const cursor = { x: 240, y: 180 };
    const before = toWorld(v, cursor);
    const z = zoomAt(v, cursor, 1.7);
    expect(z.scale).toBeCloseTo(85);
    const after = toWorld(z, cursor);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("zoom is clamped", () => {
    expect(zoomAt(v, { x: 0, y: 0 }, 1000).scale).toBe(800);
    expect(zoomAt(v, { x: 0, y: 0 }, 0.0001).scale).toBe(4);
  });

  it("fit centers the bounds", () => {
    const f = fitViewport({ minX: 0, minY: 0, maxX: 10, maxY: 5 }, 600, 400, 50);
    const c = toScreen(f, { x: 5, y: 2.5 });
    expect(c.x).toBeCloseTo(300);
    expect(c.y).toBeCloseTo(200);
    expect(f.scale).toBeCloseTo(50);
  });

  it("fit without bounds shows a default area", () => {
    const f = fitViewport(null, 600, 400);
    expect(toScreen(f, { x: 0, y: 0 })).toEqual({ x: 300, y: 200 });
  });
});

describe("snapPoint", () => {
  const wall = (id: string, a: Pt, b: Pt): Wall => ({ id, a, b, thickness: 0.1, material: "brick" });
  const walls = [wall("w", { x: 0, y: 0 }, { x: 10, y: 0 })];
  const base: SnapContext = {
    grid: 0.5,
    vertices: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
    walls,
    tolerance: 0.3,
    gridOn: true,
    objectsOn: true,
  };

  it("prefers vertices", () => {
    expect(snapPoint({ x: 9.85, y: 0.1 }, base)).toEqual({ kind: "vertex", pt: { x: 10, y: 0 } });
  });

  it("snaps onto a wall where it crosses the nearest grid line, never an arbitrary projection", () => {
    expect(snapPoint({ x: 4.33, y: 0.2 }, base)).toEqual({ kind: "wall", pt: { x: 4.5, y: 0 } });
  });

  it("keeps an off-grid wall's own line when snapping onto it", () => {
    const off = [wall("o", { x: 0, y: 1.03 }, { x: 10, y: 1.03 })];
    expect(snapPoint({ x: 2.2, y: 1.1 }, { ...base, vertices: [], walls: off })).toEqual({ kind: "wall", pt: { x: 2, y: 1.03 } });
  });

  it("snaps onto a diagonal wall at its nearest grid-line crossing", () => {
    const diag = [wall("d", { x: 0, y: 0 }, { x: 4, y: 2 })];
    expect(snapPoint({ x: 2.1, y: 1.15 }, { ...base, vertices: [], walls: diag })).toEqual({ kind: "wall", pt: { x: 2, y: 1 } });
  });

  it("prefers the crossing with the anchor's axis when snapping onto a wall", () => {
    const vert = [wall("v", { x: 5.03, y: -5 }, { x: 5.03, y: 5 })];
    const res = snapPoint({ x: 5.1, y: 1.1 }, { ...base, vertices: [], walls: vert, anchor: { x: 0, y: 1.03 } });
    expect(res).toEqual({ kind: "wall", pt: { x: 5.03, y: 1.03 } });
  });

  it("ignores walls ending at an excluded vertex", () => {
    const res = snapPoint({ x: 4.33, y: 0.2 }, { ...base, vertices: [], exclude: [{ x: 10, y: 0 }] });
    expect(res).toEqual({ kind: "grid", pt: { x: 4.5, y: 0 } });
  });

  it("locks to the horizontal through the anchor and grid-snaps x", () => {
    const res = snapPoint({ x: 3.4, y: 1.2 }, { ...base, vertices: [], walls: [], anchor: { x: 0, y: 1.03 } });
    expect(res).toEqual({ kind: "axis", pt: { x: 3.5, y: 1.03 } });
  });

  it("locks to the vertical through the anchor and grid-snaps y", () => {
    const res = snapPoint({ x: 0.1, y: 2.7 }, { ...base, vertices: [], walls: [], anchor: { x: 0.07, y: 0 } });
    expect(res).toEqual({ kind: "axis", pt: { x: 0.07, y: 2.5 } });
  });

  it("has no angle snap: diagonal moves land on grid points", () => {
    const res = snapPoint({ x: 5.1, y: 5.13 }, { ...base, vertices: [], walls: [], anchor: { x: 2, y: 2 } });
    expect(res).toEqual({ kind: "grid", pt: { x: 5, y: 5 } });
  });

  it("falls back to grid", () => {
    expect(snapPoint({ x: 3.2, y: 4.8 }, base)).toEqual({ kind: "grid", pt: { x: 3, y: 5 } });
  });

  it("lands exactly on fine grid steps", () => {
    expect(snapPoint({ x: 3.27, y: 0.93 }, { ...base, grid: 0.05, vertices: [], walls: [] }).pt).toEqual({ x: 3.25, y: 0.95 });
  });

  it("with Objetos off skips vertices and walls", () => {
    expect(snapPoint({ x: 9.85, y: 0.1 }, { ...base, objectsOn: false }).kind).toBe("grid");
    expect(snapPoint({ x: 4.33, y: 0.2 }, { ...base, objectsOn: false }).kind).toBe("grid");
  });

  it("with Grilla off leaves points free except vertex and wall snaps", () => {
    const ctx = { ...base, gridOn: false };
    expect(snapPoint({ x: 3.21, y: 4.79 }, ctx)).toEqual({ kind: "none", pt: { x: 3.21, y: 4.79 } });
    expect(snapPoint({ x: 9.85, y: 0.1 }, ctx)).toEqual({ kind: "vertex", pt: { x: 10, y: 0 } });
    expect(snapPoint({ x: 4.33, y: 0.2 }, ctx)).toEqual({ kind: "wall", pt: { x: 4.33, y: 0 } });
    expect(snapPoint({ x: 3.4, y: 1.2 }, { ...ctx, walls: [], anchor: { x: 0, y: 1.03 } }).kind).toBe("none");
  });

  it("can be disabled", () => {
    expect(snapPoint({ x: 9.9, y: 0.1 }, { ...base, disabled: true })).toEqual({ kind: "none", pt: { x: 9.9, y: 0.1 } });
  });

  it("excludes given vertices", () => {
    const res = snapPoint({ x: 0.05, y: 0.05 }, { ...base, walls: [], exclude: [{ x: 0, y: 0 }] });
    expect(res).toEqual({ kind: "grid", pt: { x: 0, y: 0 } });
  });
});

describe("gridPoint", () => {
  it("rounds to the step without float noise", () => {
    expect(gridPoint({ x: 0.31, y: 0.29 }, 0.1)).toEqual({ x: 0.3, y: 0.3 });
  });

  it("returns the point unchanged for a non-positive or non-finite step", () => {
    expect(gridPoint({ x: 1.23, y: 4.56 }, 0)).toEqual({ x: 1.23, y: 4.56 });
    expect(gridPoint({ x: 1.23, y: 4.56 }, Number.NaN)).toEqual({ x: 1.23, y: 4.56 });
  });
});

describe("snapContextFor", () => {
  function floorWithShapes() {
    const b = addBuilding(createProject(), "H");
    const f = addFloor(b.project, "G", b.buildingId);
    const w = addWalls(f.project, f.floorId, [
      { a: { x: 0, y: 0 }, b: { x: 4, y: 0 }, thickness: 0.1, material: "brick" },
      { a: { x: 0, y: 2 }, b: { x: 4, y: 2 }, thickness: 0.1, material: "brick" },
    ]);
    const curved = setWallCurve(w.project, f.floorId, w.ids[1], { x: 2, y: 3 });
    return addRoom(curved, f.floorId, "R", [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }]).project.floors[0];
  }
  const base = { grid: 0.25, tolerance: 0.2, gridOn: true, objectsOn: true };

  it("offers wall ends, room corners and only straight walls", () => {
    const floor = floorWithShapes();
    const ctx = snapContextFor(floor, base, { anchor: { x: 1, y: 1 }, exclude: [{ x: 0, y: 0 }] });
    expect(ctx.vertices).toEqual([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 2 }, { x: 4, y: 2 },
      { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 },
    ]);
    expect(ctx.walls.map((w) => w.id)).toEqual([floor.walls[0].id]);
    expect(ctx).toMatchObject({ grid: 0.25, tolerance: 0.2, gridOn: true, objectsOn: true, anchor: { x: 1, y: 1 }, exclude: [{ x: 0, y: 0 }] });
    expect(ctx.disabled).toBeFalsy();
  });

  it("drops objects for grid-only snaps and when Objetos is off", () => {
    const floor = floorWithShapes();
    for (const ctx of [snapContextFor(floor, base, { gridOnly: true }), snapContextFor(floor, { ...base, objectsOn: false })]) {
      expect(ctx.vertices).toEqual([]);
      expect(ctx.walls).toEqual([]);
      expect(ctx.objectsOn).toBe(false);
    }
  });

  it("Shift (free) disables snapping", () => {
    expect(snapContextFor(floorWithShapes(), base, { free: true }).disabled).toBe(true);
  });

  it("works without a floor", () => {
    const ctx = snapContextFor(undefined, base);
    expect(ctx.vertices).toEqual([]);
    expect(ctx.walls).toEqual([]);
    expect(ctx.anchor).toBeNull();
  });
});

describe("readSnapPrefs", () => {
  it("defaults both toggles on for old prefs", () => {
    expect(readSnapPrefs({})).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs({ gridSize: 0.25, layers: {} })).toEqual({ snapGrid: true, snapObjects: true });
  });

  it("keeps explicit booleans", () => {
    expect(readSnapPrefs({ snapGrid: false, snapObjects: true })).toEqual({ snapGrid: false, snapObjects: true });
    expect(readSnapPrefs({ snapGrid: true, snapObjects: false })).toEqual({ snapGrid: true, snapObjects: false });
  });

  it("treats hostile values as on", () => {
    expect(readSnapPrefs({ snapGrid: "no", snapObjects: 0 })).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs(null)).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs("x")).toEqual({ snapGrid: true, snapObjects: true });
    expect(readSnapPrefs([false, false])).toEqual({ snapGrid: true, snapObjects: true });
  });
});

describe("gridSteps", () => {
  it("draws minor lines at the snap step when it is at least 6 px", () => {
    expect(gridSteps(0.25, 40)).toEqual({ minor: 0.25, major: 1 });
    expect(gridSteps(0.05, 120)).toEqual({ minor: 0.05, major: 1 });
  });

  it("falls back to the next legible multiple of the snap step", () => {
    expect(gridSteps(0.25, 20)).toEqual({ minor: 0.5, major: 1 });
    expect(gridSteps(0.1, 40)).toEqual({ minor: 0.2, major: 1 });
    expect(gridSteps(0.1, 25)).toEqual({ minor: 0.5, major: 1 });
    expect(gridSteps(0.05, 100)).toEqual({ minor: 0.1, major: 1 });
    expect(gridSteps(0.25, 4)).toEqual({ minor: 2, major: 10 });
  });

  it("always uses whole multiples of the snap step", () => {
    for (const snap of [0.05, 0.1, 0.25, 0.5]) {
      for (const scale of [4, 6, 9, 13, 20, 33, 50, 80, 150, 400, 800]) {
        const { minor, major } = gridSteps(snap, scale);
        expect(Math.abs(minor / snap - Math.round(minor / snap))).toBeLessThan(1e-6);
        expect(Math.abs(major / minor - Math.round(major / minor))).toBeLessThan(1e-6);
        expect(minor >= snap).toBe(true);
      }
    }
  });

  it("survives an invalid snap step", () => {
    expect(gridSteps(0, 40).minor).toBeGreaterThan(0);
    expect(gridSteps(Number.NaN, 40).minor).toBeGreaterThan(0);
  });
});
