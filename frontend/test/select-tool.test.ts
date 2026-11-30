import { describe, expect, it } from "vitest";
import { fmtCoord, ItemTool, MeasureTool, placeAt, SelectTool, snapMarker, WallTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addItem, addRoom, addWalls, createProject, placeDevice, setRoomEdgeCurve, setWallCurve } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const SCALE = 50;

/** Minimal host: screen = world * SCALE, no pan. */
function fakeHost(project: Project, floorId: string, selection: string[] = [], hit: Hit | null = null) {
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
    snapGrid: (pt, free) => (free ? pt : { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 }),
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

const ev = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: false }) as PointerEvent;
const evShift = (pt: Pt) => ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: true }) as PointerEvent;
const ctrlD = { key: "d", ctrlKey: true, metaKey: false, shiftKey: false } as KeyboardEvent;

function withFloor() {
  const b = addBuilding(createProject(), "House");
  return addFloor(b.project, "Ground", b.buildingId);
}

describe("SelectTool duplicate (Ctrl/Cmd+D)", () => {
  it("shifts a curved wall's control point along with its endpoints", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const q = setWallCurve(p1, floorId, ids[0], p(2, 2));
    const { host, state } = fakeHost(q, floorId, [ids[0]]);
    expect(new SelectTool().key(ctrlD, host)).toBe(true);
    const walls = state.project.floors[0].walls;
    expect(walls).toHaveLength(2);
    const copy = walls.find((w) => w.id === state.selection[0])!;
    const off = host.gridSize * 2;
    expect(copy.a).toEqual(p(off, off));
    expect(copy.b).toEqual(p(4 + off, off));
    expect(copy.curve!.x).toBeCloseTo(2 + off);
    expect(copy.curve!.y).toBeCloseTo(2 + off);
    expect(walls.find((w) => w.id === ids[0])!.curve).toEqual(p(2, 2));
  });

  it("keeps straight walls straight", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { host, state } = fakeHost(p1, floorId, [ids[0]]);
    new SelectTool().key(ctrlD, host);
    const copy = state.project.floors[0].walls.find((w) => w.id === state.selection[0])!;
    expect("curve" in copy).toBe(false);
  });
});

describe("SelectTool marquee", () => {
  function drag(host: ToolHost, from: Pt, to: Pt) {
    const tool = new SelectTool();
    tool.down(ev(from), host);
    tool.move(ev(to), host);
    tool.up(ev(to), host);
  }

  it("selects a bowed wall only when the box encloses its bulge", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const q = setWallCurve(p1, floorId, ids[0], p(2, 4));
    const a = fakeHost(q, floorId);
    drag(a.host, p(-1, -1), p(5, 1));
    expect(a.state.selection).toEqual([]);
    const b = fakeHost(q, floorId);
    drag(b.host, p(-1, -1), p(5, 3));
    expect(b.state.selection).toEqual([ids[0]]);
  });

  it("selects a room with a bowed edge only when the box encloses its bulge", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Room", [p(0, 0), p(4, 0), p(4, 4), p(0, 4)]);
    const q = setRoomEdgeCurve(p1, floorId, id, 0, p(2, -4));
    const a = fakeHost(q, floorId);
    drag(a.host, p(-1, -1), p(5, 5));
    expect(a.state.selection).toEqual([]);
    const b = fakeHost(q, floorId);
    drag(b.host, p(-1, -3), p(5, 5));
    expect(b.state.selection).toEqual([id]);
  });
});

describe("grid snapping of centers", () => {
  it("drags a device so its center lands on the grid", () => {
    const { project, floorId } = withFloor();
    const placed = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(placed, floorId, [], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(ev(p(2.04, 3.17)), host);
    expect(state.preview!.placements["0x1"]).toMatchObject({ x: 2, y: 3.2 });
    tool.up(ev(p(2.04, 3.17)), host);
    expect(state.project.placements["0x1"]).toMatchObject({ x: 2, y: 3.2, floorId });
  });

  it("Shift drags a device freely", () => {
    const { project, floorId } = withFloor();
    const placed = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const { host, state } = fakeHost(placed, floorId, [], { kind: "device", ieee: "0x1" });
    const tool = new SelectTool();
    tool.down(ev(p(1, 1)), host);
    tool.move(evShift(p(2.04, 3.17)), host);
    tool.up(evShift(p(2.04, 3.17)), host);
    expect(state.project.placements["0x1"].x).toBeCloseTo(2.04, 9);
    expect(state.project.placements["0x1"].y).toBeCloseTo(3.17, 9);
  });

  it("drags a lone item by its center so an off-grid item lands on the grid", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "chair", p(2.03, 1.97), "Chair");
    const { host, state } = fakeHost(p1, floorId, [], { kind: "item", id });
    const tool = new SelectTool();
    tool.down(ev(p(2.5, 2)), host);
    tool.move(ev(p(3.5, 3)), host);
    tool.up(ev(p(3.5, 3)), host);
    const it = state.project.floors[0].items![0];
    expect(it.x).toBeCloseTo(3, 9);
    expect(it.y).toBeCloseTo(3, 9);
  });

  it("ItemTool places on the grid, or freely with Shift", () => {
    const { project, floorId } = withFloor();
    const { host, state } = fakeHost(project, floorId);
    new ItemTool().down(ev(p(2.04, 3.17)), host);
    new ItemTool().down(evShift(p(5.04, 1.17)), host);
    const [a, b] = state.project.floors[0].items!;
    expect(a).toMatchObject({ x: 2, y: 3.2 });
    expect(b.x).toBeCloseTo(5.04, 9);
    expect(b.y).toBeCloseTo(1.17, 9);
  });

  it("placeAt stores the given point exactly (callers snap)", () => {
    const { project, floorId } = withFloor();
    const placed = placeAt(project, "0x1", floorId, p(1.234, 5.678));
    expect(placed.placements["0x1"]).toEqual({ floorId, x: 1.234, y: 5.678, height: 1 });
  });
});

/** Text of a Lit template tree (static strings + interpolated strings/numbers). */
function flat(t: unknown): string {
  if (Array.isArray(t)) return t.map(flat).join("");
  if (t && typeof t === "object" && "strings" in t && "values" in t) {
    const r = t as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof t === "string" || typeof t === "number" ? String(t) : "";
}

describe("coordinate readout", () => {
  it("formats meters with at most two decimals", () => {
    expect(fmtCoord(p(3.25, 1.5))).toBe("3.25, 1.5");
    expect(fmtCoord(p(2.0000001, -0.004))).toBe("2, 0");
    expect(fmtCoord(p(-1.237, 10))).toBe("-1.24, 10");
  });

  it("shows x, y next to the cursor while drawing walls and measuring", () => {
    const { project, floorId } = withFloor();
    const { host } = fakeHost(project, floorId);
    const wall = new WallTool();
    wall.move(ev(p(3.25, 1.5)), host);
    expect(flat(wall.overlay(host))).toContain("3.25, 1.5");
    wall.down(ev(p(3.25, 1.5)), host);
    wall.move(ev(p(6, 1.5)), host);
    expect(flat(wall.overlay(host))).toContain("6, 1.5");
    const measure = new MeasureTool();
    measure.move(ev(p(0.5, 2)), host);
    expect(flat(measure.overlay(host))).toContain("0.5, 2");
  });

  it("marks axis-locked points and leaves the readout off unless asked", () => {
    const { project, floorId } = withFloor();
    const { host } = fakeHost(project, floorId);
    const axis = flat(snapMarker(host, { pt: p(1, 2), kind: "axis" }));
    expect(axis).toContain("snap axis");
    expect(axis).not.toContain("1, 2");
    expect(flat(snapMarker(host, { pt: p(1, 2), kind: "grid" }, true))).toContain("1, 2");
  });
});

describe("SelectTool marquee with the devices layer off", () => {
  it("leaves hidden devices out of the selection", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" }]);
    const q = placeDevice(p1, "0xabc", { floorId, x: 1, y: 1, height: 1 });
    const drag = (host: ToolHost) => {
      const tool = new SelectTool();
      tool.down(ev(p(-1, -1)), host);
      tool.move(ev(p(3, 3)), host);
      tool.up(ev(p(3, 3)), host);
    };
    const shown = fakeHost(q, floorId);
    drag(shown.host);
    expect(shown.state.selection.sort()).toEqual([ids[0], "dev:0xabc"].sort());
    const hidden = fakeHost(q, floorId);
    drag({ ...hidden.host, devicesHidden: true });
    expect(hidden.state.selection).toEqual([ids[0]]);
  });
});
