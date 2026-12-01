import { describe, expect, it } from "vitest";
import { SelectTool, shapeEditTarget, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addRoom, addWalls, createProject, DEVICE_PREFIX, placeDevice } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;
const half = (pt: Pt) => p(Math.round(pt.x * 2) / 2, Math.round(pt.y * 2) / 2);
const dev = (ieee: string) => DEVICE_PREFIX + ieee;

/** screen = world * SCALE; the grid is 0.5 m. */
function fakeHost(project: Project, floorId: string, selection: string[], hit: Hit | null) {
  const state = {
    project,
    selection,
    hit,
    preview: null as Project | null,
    commits: 0,
    emitted: [] as { name: string; detail: unknown }[],
  };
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
    snap: (raw, opts) => ({ pt: opts?.gridOnly && !opts.free ? half(raw) : raw, kind: "grid" }),
    snapGrid: (pt, free) => (free ? pt : half(pt)), // plan 01
    hitTest: () => state.hit,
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
    emit: (name, detail) => {
      state.emitted.push({ name, detail });
    },
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt, shiftKey = false) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey }) as PointerEvent;
const arrow = (key: string) => ({ key, shiftKey: false, ctrlKey: false, metaKey: false }) as KeyboardEvent;

/** wall (0,0)→(2,0), chair at (1,2), room (0,0)-(1,1), device 0x1 at (3,3). */
function fixture() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const w = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
  const it = addItem(w.project, floorId, "chair", p(1, 2), "Chair");
  const r = addRoom(it.project, floorId, "R", [p(0, 0), p(1, 0), p(1, 1), p(0, 1)]);
  const q = placeDevice(r.project, "0x1", { floorId, x: 3, y: 3, height: 1 });
  return { project: q, floorId, wallId: w.ids[0], itemId: it.id, roomId: r.id };
}

const fl = (s: { project: Project }) => s.project.floors[0];

describe("group move", () => {
  it("pressing a wall of a multi-selection moves walls, items and devices together in one commit", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, itemId, dev("0x1")], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0)), host);
    tool.move(ev(p(2, 1)), host);
    expect(state.preview!.placements["0x1"]).toMatchObject({ x: 4, y: 4 });
    tool.up(ev(p(2, 1)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 1), b: p(3, 1) });
    expect(fl(state).items![0]).toMatchObject({ x: 2, y: 3 });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 4, y: 4 });
    expect(state.commits).toBe(1);
    expect(state.preview).toBeNull();
    expect(state.selection).toEqual([wallId, itemId, dev("0x1")]);
  });

  it("pressing a selected device of a multi-selection moves the whole selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3)), host);
    tool.move(ev(p(3.5, 3)), host);
    tool.up(ev(p(3.5, 3)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(0.5, 0), b: p(2.5, 0) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 3.5, y: 3 });
    expect(state.commits).toBe(1);
    expect(state.emitted).toEqual([]);
  });

  it("a tap on a selected device of a multi-selection opens it and moves nothing", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3)), host);
    tool.up(ev(p(3, 3)), host);
    expect(state.emitted).toEqual([{ name: "zfp-device-click", detail: { ieee: "0x1" } }]);
    expect(state.commits).toBe(0);
  });

  it("snaps the group delta to the grid, free with Shift", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const a = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(0.1, 0)), a.host);
    tool.move(ev(p(1.3, 0.2)), a.host);
    tool.up(ev(p(1.3, 0.2)), a.host);
    expect(fl(a.state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });

    const b = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    tool.down(ev(p(0.1, 0)), b.host);
    tool.move(ev(p(1.3, 0.2), true), b.host);
    tool.up(ev(p(1.3, 0.2), true), b.host);
    const wall = fl(b.state).walls[0];
    expect(wall.a.x).toBeCloseTo(1.2);
    expect(wall.a.y).toBeCloseTo(0.2);
  });

  it("Shift-press on an unselected device adds it and moves the whole selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3), true), host);
    expect(state.selection).toEqual([wallId, dev("0x1")]);
    tool.move(ev(p(4, 3), true), host);
    tool.up(ev(p(4, 3), true), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 4, y: 3 });
    expect(state.emitted).toEqual([]);
  });

  it("a Shift-tap that adds a device keeps the multi-selection", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(3, 3), true), host);
    tool.up(ev(p(3, 3), true), host);
    expect(state.selection).toEqual([wallId, dev("0x1")]);
    expect(state.emitted).toEqual([]);
  });

  it("Shift-press on a selected member removes it without moving anything", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, itemId], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0), true), host);
    expect(state.selection).toEqual([itemId]);
    tool.move(ev(p(2, 1), true), host);
    tool.up(ev(p(2, 1), true), host);
    expect(state.commits).toBe(0);
  });

  it("pressing an unselected wall selects only it and moves it", () => {
    const { project, floorId, wallId, itemId } = fixture();
    const { host, state } = fakeHost(project, floorId, [itemId, dev("0x1")], { kind: "wall", id: wallId });
    const tool = new SelectTool();
    tool.down(ev(p(1, 0)), host);
    expect(state.selection).toEqual([wallId]);
    tool.move(ev(p(1, 1)), host);
    tool.up(ev(p(1, 1)), host);
    expect(fl(state).walls[0]).toMatchObject({ a: p(0, 1), b: p(2, 1) });
    expect(fl(state).items![0]).toMatchObject({ x: 1, y: 2 });
    expect(state.project.placements["0x1"]).toMatchObject({ x: 3, y: 3 });
  });

  it("pressing a selected room's name label in a multi-selection moves the group", () => {
    const { project, floorId, wallId, roomId } = fixture();
    const { host, state } = fakeHost(project, floorId, [roomId, wallId], { kind: "label", roomId });
    const tool = new SelectTool();
    tool.down(ev(p(0.5, 0.5)), host);
    tool.move(ev(p(1.5, 0.5)), host);
    tool.up(ev(p(1.5, 0.5)), host);
    expect(fl(state).rooms[0].points).toEqual([p(1, 0), p(2, 0), p(2, 1), p(1, 1)]);
    expect(fl(state).rooms[0].labelPos).toBeUndefined();
    expect(fl(state).walls[0]).toMatchObject({ a: p(1, 0), b: p(3, 0) });
  });

  it("arrow keys nudge geometry and devices in one commit", () => {
    const { project, floorId, wallId } = fixture();
    const { host, state } = fakeHost(project, floorId, [wallId, dev("0x1")], null);
    expect(new SelectTool().key(arrow("ArrowDown"), host)).toBe(true);
    expect(fl(state).walls[0].a.y).toBeCloseTo(0.1);
    expect(state.project.placements["0x1"].y).toBeCloseTo(3.1);
    expect(state.commits).toBe(1);
  });
});

describe("shapeEditTarget", () => {
  it("is the selected wall or room only when it is the whole selection", () => {
    const { project, wallId, itemId, roomId } = fixture();
    const floor = project.floors[0];
    expect(shapeEditTarget(floor, [wallId])).toMatchObject({ kind: "wall", wall: { id: wallId } });
    expect(shapeEditTarget(floor, [roomId])).toMatchObject({ kind: "room", room: { id: roomId } });
    expect(shapeEditTarget(floor, [wallId, roomId])).toBeNull();
    expect(shapeEditTarget(floor, [wallId, dev("0x1")])).toBeNull();
    expect(shapeEditTarget(floor, [itemId])).toBeNull();
    expect(shapeEditTarget(floor, [])).toBeNull();
  });
});
