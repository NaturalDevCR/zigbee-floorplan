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
    snapGrid: (pt) => pt,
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

  it("double-click on empty ground leaves no stray outline", () => {
    const { project, floorId } = walledFloor();
    const { host } = fakeHost(project, floorId);
    const tool = new RoomTool();
    doubleClick(tool, host, p(20, 20));
    tool.move(ev(p(6, 1.5)), host);
    expect(tool.hoveredFace).not.toBeNull();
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
