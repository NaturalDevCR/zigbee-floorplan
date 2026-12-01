import { describe, expect, it } from "vitest";
import { SelectTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { addBuilding, addFloor, addWalls, createProject, setWallCurve } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const SCALE = 50;

function fakeHost(project: Project, floorId: string, hit: Hit | null) {
  const state = { project, preview: null as Project | null };
  const host: ToolHost = {
    get project() {
      return state.project;
    },
    get floor() {
      return state.project.floors.find((f) => f.id === floorId)!;
    },
    vp: { scale: SCALE, tx: 0, ty: 0 },
    selection: [],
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
    select: () => {},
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

describe("SelectTool curve handle", () => {
  it("keeps the grab offset so the bow does not jump to the pointer", () => {
    const b = addBuilding(createProject(), "House");
    const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const q = setWallCurve(p1, floorId, ids[0], p(2, 2));
    const { host, state } = fakeHost(q, floorId, { kind: "curve", ref: { kind: "wall", id: ids[0] } });
    const tool = new SelectTool();
    // handle sits at the curve midpoint (2, 1); grab it slightly off-centre
    tool.down(ev(p(2.2, 1.2)), host);
    tool.move(ev(p(2.2, 2.2)), host);
    const previewed = state.preview!.floors[0].walls[0].curve!;
    expect(previewed.x).toBeCloseTo(2);
    expect(previewed.y).toBeCloseTo(4);
    tool.up(ev(p(2.2, 2.2)), host);
    const curve = state.project.floors[0].walls[0].curve!;
    expect(curve.x).toBeCloseTo(2);
    expect(curve.y).toBeCloseTo(4);
  });
});
