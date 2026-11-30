import { describe, expect, it } from "vitest";
import { WallTool, type ToolHost } from "../src/canvas/tools";
import { translator } from "../src/i18n";
import { addBuilding, addFloor, createProject } from "../src/project/ops";
import type { Project, Pt } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const SCALE = 50;

function fakeHost(project: Project, floorId: string, wallHeight?: number) {
  const state = { project, selection: [] as string[] };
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
    wallMaterial: "brick",
    wallThickness: 0.15,
    wallHeight,
    itemType: "sofa",
    gridSize: 0.1,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    snapGrid: (pt) => pt,
    hitTest: () => null,
    commit: (fn) => {
      state.project = fn(state.project);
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

function drawOne(wallHeight?: number) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const { host, state } = fakeHost(project, floorId, wallHeight);
  const tool = new WallTool();
  tool.down(ev(p(0, 0)), host);
  tool.down(ev(p(3, 0)), host);
  return state.project.floors[0].walls;
}

describe("WallTool height option", () => {
  it("draws full-height walls by default", () => {
    const walls = drawOne();
    expect(walls).toHaveLength(1);
    expect("height" in walls[0]).toBe(false);
  });

  it("gives new walls the chosen height", () => {
    expect(drawOne(1.1)[0].height).toBe(1.1);
  });

  it("clamps the height and treats floor-tall walls as full", () => {
    expect(drawOne(0.02)[0].height).toBe(0.1);
    // the default floor is 2.7 m tall
    expect("height" in drawOne(2.7)[0]).toBe(false);
    expect("height" in drawOne(4)[0]).toBe(false);
  });

  it("has the option's strings in English and Spanish", () => {
    expect(translator("en")("inspector.wall_height")).toBe("Height (m)");
    expect(translator("es")("inspector.wall_height")).toBe("Altura (m)");
    expect(translator("en")("inspector.wall_full")).toBe("full");
    expect(translator("es")("inspector.wall_full")).toBe("completa");
  });
});
