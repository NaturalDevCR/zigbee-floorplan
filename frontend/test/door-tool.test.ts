import { describe, expect, it } from "vitest";
import { DoorTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addOpening, addWalls, createProject } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

/** Minimal host: pointer events carry world coordinates in clientX/clientY. */
function fakeHost(project: Project, floorId: string, hit: Hit | null = null) {
  const state = { project, selection: [] as string[], preview: null as Project | null, commits: 0 };
  const host: ToolHost = {
    get project() {
      return state.project;
    },
    get floor() {
      return state.project.floors.find((f) => f.id === floorId)!;
    },
    vp: { scale: 50, tx: 0, ty: 0 },
    get selection() {
      return state.selection;
    },
    wallMaterial: "drywall",
    wallThickness: 0.15,
    gridSize: 0.1,
    world: (ev) => p(ev.clientX, ev.clientY),
    toScreen: (pt) => pt,
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    hitTest: () => hit,
    commit: (fn) => {
      const next = fn(state.project);
      if (next !== state.project) state.commits++;
      state.project = next;
    },
    select: (ids) => {
      state.selection = ids;
    },
    setPreview: (pr) => {
      state.preview = pr;
    },
    redraw: () => {},
    emit: () => {},
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt, button = 0) => ({ clientX: pt.x, clientY: pt.y, button, shiftKey: false }) as PointerEvent;

function withWall() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(5, 0), thickness: 0.15, material: "drywall" }]);
  return { project: p1, floorId, wallId: ids[0] };
}

describe("DoorTool", () => {
  it("adds a door where the wall is clicked and selects the wall", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId);
    new DoorTool().down(ev(p(2.5, 0.05)), host);
    const wall = state.project.floors[0].walls[0];
    expect(wall.openings).toHaveLength(1);
    expect(wall.openings![0].offset).toBeCloseTo(0.5);
    expect(state.selection).toEqual([wallId]);
  });

  it("keeps a door clicked near a wall end inside the wall", () => {
    const { project, floorId } = withWall();
    const { host, state } = fakeHost(project, floorId);
    new DoorTool().down(ev(p(0.1, 0)), host);
    const o = state.project.floors[0].walls[0].openings![0];
    expect(o.offset).toBeCloseTo(0.45 / 5);
  });

  it("ignores clicks away from any wall", () => {
    const { project, floorId } = withWall();
    const { host, state } = fakeHost(project, floorId);
    new DoorTool().down(ev(p(2.5, 2)), host);
    expect(state.commits).toBe(0);
    expect(state.selection).toEqual([]);
  });

  it("does not add a door overlapping an existing one", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1 } = addOpening(project, floorId, wallId, 0.5);
    const { host, state } = fakeHost(p1, floorId);
    const tool = new DoorTool();
    tool.move(ev(p(2.7, 0)), host);
    expect(tool.cursor()).toBe("not-allowed");
    tool.down(ev(p(2.7, 0)), host);
    expect(state.project.floors[0].walls[0].openings).toHaveLength(1);
    expect(state.selection).toEqual([]);
  });
});
