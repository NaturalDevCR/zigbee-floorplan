import { describe, expect, it } from "vitest";
import { DoorTool, ItemTool, SelectTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addOpening, addRoom, addWalls, createProject, setWallCurve } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const SCALE = 50;

/** Minimal host: screen = world * SCALE, no pan. */
function fakeHost(project: Project, floorId: string, hit: Hit | null = null) {
  const state = { project, selection: [] as string[], preview: null as Project | null, commits: 0 };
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
    snapGrid: (pt) => pt,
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

const ev = (pt: Pt, button = 0) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button, shiftKey: false }) as PointerEvent;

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

  it("skips curved walls", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(setWallCurve(project, floorId, wallId, p(2.5, 2)), floorId);
    new DoorTool().down(ev(p(2.5, 0.05)), host);
    expect(state.project.floors[0].walls[0].openings).toBeUndefined();
    expect(state.commits).toBe(0);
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

describe("SelectTool door drag", () => {
  function withDoor() {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    return { project: p1, floorId, wallId, openingId: id! };
  }

  it("drags a door along its wall without selecting anything", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const { host, state } = fakeHost(project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 0)), host);
    tool.move(ev(p(3.5, 0.4)), host);
    expect(state.preview?.floors[0].walls[0].openings![0].offset).toBeCloseTo(0.7);
    tool.up(ev(p(3.5, 0.4)), host);
    expect(state.project.floors[0].walls[0].openings![0].offset).toBeCloseTo(0.7);
    expect(state.preview).toBeNull();
    expect(state.selection).toEqual([]);
  });

  it("clamps the door between the wall's ends", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const { host, state } = fakeHost(project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 0)), host);
    tool.move(ev(p(9, 0)), host);
    tool.up(ev(p(9, 0)), host);
    expect(state.project.floors[0].walls[0].openings![0].offset).toBeCloseTo(1 - 0.45 / 5);
  });

  it("stops the door against a neighbouring door", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const other = addOpening(project, floorId, wallId, 0.85);
    const { host, state } = fakeHost(other.project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 0)), host);
    tool.move(ev(p(4.5, 0)), host);
    tool.up(ev(p(4.5, 0)), host);
    const [moved, fixed] = state.project.floors[0].walls[0].openings!;
    expect(moved.offset).toBeCloseTo(0.85 - 0.9 / 5);
    expect(fixed.offset).toBe(0.85);
  });

  it("a tap on a door selects its wall", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const { host, state } = fakeHost(project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 0)), host);
    tool.up(ev(p(2.5, 0)), host);
    expect(state.commits).toBe(0);
    expect(state.selection).toEqual([wallId]);
  });
});

describe("furniture items", () => {
  it("ItemTool places the chosen type at the click and selects it", () => {
    const { project, floorId } = withWall();
    const { host, state } = fakeHost(project, floorId);
    new ItemTool().down(ev(p(2, 3)), host);
    const items = state.project.floors[0].items!;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ type: "sofa", name: "item.sofa", x: 2, y: 3, rotation: 0 });
    expect(state.selection).toEqual([items[0].id]);
  });

  it("SelectTool drags an item to move it", () => {
    const { project, floorId } = withWall();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2, 2), "Chair");
    const { host, state } = fakeHost(p1, floorId, { kind: "item", id });
    const tool = new SelectTool();
    tool.down(ev(p(2, 2)), host);
    expect(state.selection).toEqual([id]);
    tool.move(ev(p(3, 3)), host);
    tool.up(ev(p(3, 3)), host);
    expect(state.project.floors[0].items![0]).toMatchObject({ x: 3, y: 3 });
  });

  it("SelectTool rotate grip snaps to 15 degrees", () => {
    const { project, floorId } = withWall();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2, 2), "Chair");
    const { host, state } = fakeHost(p1, floorId, { kind: "rotate", id });
    const tool = new SelectTool();
    tool.down(ev(p(2, 1)), host);
    tool.move(ev(p(3, 2.1)), host);
    expect(state.preview?.floors[0].items![0].rotation).toBe(90);
    tool.up(ev(p(3, 2.1)), host);
    expect(state.project.floors[0].items![0].rotation).toBe(90);
    expect(state.preview).toBeNull();
  });
});

describe("SelectTool curve handle", () => {
  it("drags a wall's midpoint handle to bow it, previewing on the way", () => {
    const { project, floorId, wallId } = withWall();
    const { host, state } = fakeHost(project, floorId, { kind: "curve", ref: { kind: "wall", id: wallId } });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 0)), host);
    tool.move(ev(p(2.5, 1)), host);
    expect(state.preview?.floors[0].walls[0].curve).toEqual(p(2.5, 2));
    tool.up(ev(p(2.5, 1)), host);
    expect(state.project.floors[0].walls[0].curve).toEqual(p(2.5, 2));
    expect(state.preview).toBeNull();
    expect(state.commits).toBe(1);
  });

  it("bows a room edge and straightens it when dropped back on the chord", () => {
    const { project, floorId } = withWall();
    const { project: p1, id } = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    const ref = { kind: "room" as const, id, edge: 1 };
    const { host, state } = fakeHost(p1, floorId, { kind: "curve", ref });
    const tool = new SelectTool();
    tool.down(ev(p(2, 1)), host);
    tool.move(ev(p(3, 1)), host);
    tool.up(ev(p(3, 1)), host);
    expect(state.project.floors[0].rooms[0].curves).toEqual([null, p(4, 1), null, null]);
    tool.down(ev(p(3, 1)), host);
    tool.move(ev(p(2.05, 1)), host);
    tool.up(ev(p(2.05, 1)), host);
    expect(state.project.floors[0].rooms[0].curves).toBeUndefined();
  });
});

describe("SelectTool door flip", () => {
  function withDoor(swing: "left" | "right" | "none" = "right") {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5, { swing });
    return { project: p1, floorId, wallId, openingId: id! };
  }
  const dbl = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: false }) as MouseEvent;

  it("double-clicking a door handle flips its side in one undo step", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const { host, state } = fakeHost(project, floorId, { kind: "opening", wallId, openingId });
    const tool = new SelectTool();
    // the browser sends down/up twice, then dblclick
    for (let i = 0; i < 2; i++) {
      tool.down(ev(p(2.5, 0)), host);
      tool.up(ev(p(2.5, 0)), host);
    }
    tool.dblclick(dbl(p(2.5, 0)), host);
    expect(state.commits).toBe(1);
    expect(state.project.floors[0].walls[0].openings![0].flip).toBe(true);
    tool.dblclick(dbl(p(2.5, 0)), host);
    expect(state.commits).toBe(2);
    expect("flip" in state.project.floors[0].walls[0].openings![0]).toBe(false);
  });

  it("does nothing for a plain opening or when no door handle is hit", () => {
    const plain = withDoor("none");
    const a = fakeHost(plain.project, plain.floorId, { kind: "opening", wallId: plain.wallId, openingId: plain.openingId });
    new SelectTool().dblclick(dbl(p(2.5, 0)), a.host);
    expect(a.state.commits).toBe(0);
    const { project, floorId, wallId } = withDoor();
    const b = fakeHost(project, floorId, { kind: "wall", id: wallId });
    new SelectTool().dblclick(dbl(p(1, 0)), b.host);
    expect(b.state.commits).toBe(0);
  });
});
