import { describe, expect, it } from "vitest";
import {
  pointerAngle,
  ROTATE_HANDLE_PX,
  SelectTool,
  selectionRotateHandle,
  turnAngle,
  type Hit,
  type ToolHost,
} from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addWalls, createProject, DEVICE_PREFIX, placeDevice } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;

function fakeHost(project: Project, floorId: string, selection: string[], hit: Hit | null) {
  const state = { project, selection, preview: null as Project | null, commits: 0 };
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
    gridSize: 0.1,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    snapGrid: (pt) => pt, // plan 01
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

const ev = (pt: Pt, shiftKey = false) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey }) as PointerEvent;
const ROT: Hit = { kind: "selrotate" };

function withWall() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const w = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
  return { project: w.project, floorId, wallId: w.ids[0] };
}

describe("selection rotate handle geometry", () => {
  it("puts the knob ROTATE_HANDLE_PX above the top-center of the box", () => {
    const h = selectionRotateHandle({ minX: 0, minY: 0, maxX: 2, maxY: 1 }, (pt) => p(pt.x * SCALE, pt.y * SCALE));
    expect(h.base).toEqual(p(50, 0));
    expect(h.knob).toEqual(p(50, -ROTATE_HANDLE_PX));
    expect(ROTATE_HANDLE_PX).toBe(28);
  });

  it("measures turns clockwise on screen, wrapped and snapped to 15°", () => {
    const c = p(0, 0);
    expect(pointerAngle(c, p(0, 1))).toBeCloseTo(90);
    expect(turnAngle(c, 0, p(0, 1), false)).toBe(90);
    expect(turnAngle(c, 0, p(0, -1), false)).toBe(-90);
    expect(turnAngle(c, 90, p(1, 0), false)).toBe(-90);
    expect(turnAngle(c, -90, p(-1, 0.01), false)).toBe(-90);
    expect(turnAngle(c, 0, p(1, 0.12), false)).toBe(0);
    expect(turnAngle(c, 0, p(1, 0.12), true)).toBeCloseTo((Math.atan2(0.12, 1) * 180) / Math.PI);
  });
});

describe("SelectTool rotate handle", () => {
  it("turns the selection about its box center in 15° steps, previewing, one commit", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1)), host);
    tool.move(ev(p(2, 0.1)), host);
    expect(state.preview!.floors[0].walls[0]).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    tool.up(ev(p(2, 0.1)), host);
    expect(state.project.floors[0].walls[0]).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    expect(state.preview).toBeNull();
    expect(state.commits).toBe(1);
    expect(state.selection).toEqual([wallId]);
  });

  it("turns freely with Shift", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1), true), host);
    tool.move(ev(p(2, 0.1), true), host);
    tool.up(ev(p(2, 0.1), true), host);
    const deg = 90 + (Math.atan2(0.1, 1) * 180) / Math.PI;
    const r = (deg * Math.PI) / 180;
    const a = state.project.floors[0].walls[0].a;
    expect(a.x).toBeCloseTo(1 - Math.cos(r));
    expect(a.y).toBeCloseTo(-Math.sin(r));
  });

  it("commits nothing for a tap on the handle", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, [wallId], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -1)), host);
    tool.up(ev(p(1, -1)), host);
    expect(state.commits).toBe(0);
  });

  it("turns a lone item about its own center", () => {
    const { project, floorId } = withWall();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2, 2), "Chair");
    const { host, state } = fakeHost(p1, floorId, [id], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(2, 1)), host);
    tool.move(ev(p(3, 2.1)), host);
    tool.up(ev(p(3, 2.1)), host);
    expect(state.project.floors[0].items![0]).toMatchObject({ x: 2, y: 2, rotation: 90 });
  });

  it("carries selected devices with the geometry", () => {
    const { project, floorId, wallId } = withWall();
    const q = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(q, floorId, [wallId, DEVICE_PREFIX + "0x1"], ROT);
    const tool = new SelectTool();
    tool.down(ev(p(1, -0.5)), host);
    tool.move(ev(p(2.5, 0.5)), host);
    tool.up(ev(p(2.5, 0.5)), host);
    expect(state.project.floors[0].walls[0]).toMatchObject({ a: p(1.5, -0.5), b: p(1.5, 1.5) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 0.5, y: 0.5 });
    expect(state.commits).toBe(1);
  });
});
