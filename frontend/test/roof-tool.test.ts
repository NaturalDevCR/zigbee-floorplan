import { describe, expect, it } from "vitest";
import { ridgeHandle, SelectTool, SkylightTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addRoom, createProject, setRoomRoof } from "../src/project/ops";
import type { Project, Pt, Roof } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const SCALE = 50;

function fakeHost(project: Project, floorId: string, selection: string[], hit: Hit | null = null) {
  const state = { project, selection, preview: null as Project | null };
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
      state.project = fn(state.project);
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
const gable: Roof = { shape: "gable", lowHeight: 2.4, highHeight: 4, ridgeAngleDeg: 0 };

function withRoom(roof: Roof | null = gable) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const { project: p1, id } = addRoom(project, floorId, "Attic", [p(0, 0), p(4, 0), p(4, 4), p(0, 4)]);
  return { project: setRoomRoof(p1, floorId, id, roof ?? undefined), floorId, roomId: id };
}

function drag(tool: { down(e: PointerEvent, h: ToolHost): void; move(e: PointerEvent, h: ToolHost): void; up(e: PointerEvent, h: ToolHost): void }, host: ToolHost, from: Pt, to: Pt, shift = false) {
  tool.down(ev(from, shift), host);
  tool.move(ev(to, shift), host);
  tool.up(ev(to, shift), host);
}

describe("SkylightTool", () => {
  it("adds a rectangle dragged inside the selected roofed room", () => {
    const { project, floorId, roomId } = withRoom();
    const { host, state } = fakeHost(project, floorId, [roomId]);
    drag(new SkylightTool(), host, p(2, 2), p(1, 1));
    expect(state.project.floors[0].rooms[0].roof?.openings?.[0].points).toEqual([p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
  });

  it("ignores rectangles poking outside the room, tiny ones, and rooms without a roof", () => {
    const { project, floorId, roomId } = withRoom();
    const { host, state } = fakeHost(project, floorId, [roomId]);
    drag(new SkylightTool(), host, p(3, 3), p(5, 5));
    drag(new SkylightTool(), host, p(1, 1), p(1.05, 1.05));
    expect(state.project.floors[0].rooms[0].roof?.openings).toBeUndefined();
    const bare = withRoom(null);
    const h2 = fakeHost(bare.project, bare.floorId, [bare.roomId]);
    const tool = new SkylightTool();
    expect(tool.cursor(h2.host)).toBe("not-allowed");
    drag(tool, h2.host, p(1, 1), p(2, 2));
    expect(h2.state.project).toBe(bare.project);
  });

  it("accepts grid-snapped rectangles flush against each wall", () => {
    const { project, floorId, roomId } = withRoom();
    const { host, state } = fakeHost(project, floorId, [roomId]);
    drag(new SkylightTool(), host, p(1, 0), p(2, 1));
    drag(new SkylightTool(), host, p(3, 1), p(4, 2));
    drag(new SkylightTool(), host, p(2, 3), p(3, 4));
    drag(new SkylightTool(), host, p(0, 2), p(1, 3));
    expect(state.project.floors[0].rooms[0].roof?.openings).toHaveLength(4);
  });

  it("rejects a rectangle spanning both arms of a U-shaped room", () => {
    const b = addBuilding(createProject(), "House");
    const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
    const u = [p(0, 0), p(6, 0), p(6, 4), p(4, 4), p(4, 1), p(2, 1), p(2, 4), p(0, 4)];
    const { project: p1, id } = addRoom(project, floorId, "U", u);
    const { host, state } = fakeHost(setRoomRoof(p1, floorId, id, gable), floorId, [id]);
    drag(new SkylightTool(), host, p(1, 2), p(5, 3));
    expect(state.project.floors[0].rooms[0].roof?.openings).toBeUndefined();
  });

  it("Escape cancels an in-progress rectangle", () => {
    const { project, floorId, roomId } = withRoom();
    const { host, state } = fakeHost(project, floorId, [roomId]);
    const tool = new SkylightTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(ev(p(2, 2)), host);
    expect(tool.key({ key: "Escape" } as KeyboardEvent, host)).toBe(true);
    tool.up(ev(p(2, 2)), host);
    expect(state.project.floors[0].rooms[0].roof?.openings).toBeUndefined();
  });
});

describe("ridge handle", () => {
  it("only exists for sloped roofs and sits beyond the room along the ridge", () => {
    expect(ridgeHandle(withRoom(null).project.floors[0].rooms[0], SCALE)).toBeNull();
    expect(ridgeHandle(withRoom({ ...gable, shape: "flat" }).project.floors[0].rooms[0], SCALE)).toBeNull();
    const h = ridgeHandle(withRoom().project.floors[0].rooms[0], SCALE)!;
    expect(h.y).toBeCloseTo(2);
    expect(h.x).toBeGreaterThan(4);
  });

  it("dragging it rotates the ridge in 15° steps, free with Shift", () => {
    const { project, floorId, roomId } = withRoom();
    const { host, state } = fakeHost(project, floorId, [roomId], { kind: "ridge", roomId });
    drag(new SelectTool(), host, p(4.4, 2), p(2 + 2 * Math.cos(0.7), 2 + 2 * Math.sin(0.7)));
    expect(state.project.floors[0].rooms[0].roof?.ridgeAngleDeg).toBe(45);
    drag(new SelectTool(), host, p(4.4, 2), p(2 + 2 * Math.cos(0.7), 2 + 2 * Math.sin(0.7)), true);
    expect(state.project.floors[0].rooms[0].roof?.ridgeAngleDeg).toBeCloseTo((0.7 * 180) / Math.PI);
  });
});
