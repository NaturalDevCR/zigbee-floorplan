import { describe, expect, it } from "vitest";
import { applyCurveHandle } from "../src/canvas/tools";
import { History } from "../src/project/history";
import {
  addBuilding,
  addFloor,
  addOpening,
  addRoofOpening,
  buildingExtent,
  DEFAULT_BUILDING_ID,
  floorsOf,
  removeBuilding,
  updateBuilding,
  addRoom,
  addWalls,
  createProject,
  duplicateFloor,
  flipOpening,
  moveItems,
  moveRoomLabel,
  moveVertex,
  newId,
  normalizeProject,
  placeDevice,
  refitOpenings,
  removeFloor,
  removeItems,
  removeOpening,
  removeRoofOpening,
  setBackground,
  setBackgroundCrop,
  setGhostFloor,
  setRoomEdgeCurve,
  setRoomRoof,
  setWallCurve,
  setWallHeight,
  setWallLength,
  unplaceDevice,
  updateFloor,
  updateOpening,
  updateRoom,
  updateWalls,
  MIN_OPENING_WIDTH,
  rfProject,
  addItem,
  backgroundOrigin,
} from "../src/project/ops";
import type { Project } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

function withFloor() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  return { project, floorId, buildingId: b.buildingId };
}

describe("ids", () => {
  it("are unique hex strings", () => {
    const ids = new Set(Array.from({ length: 500 }, newId));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{12}$/);
  });
});

describe("floors", () => {
  it("stacks new floors above existing ones", () => {
    let { project, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    project = second.project;
    expect(project.floors.map((f) => [f.name, f.level, f.elevation])).toEqual([
      ["Ground", 0, 0],
      ["First", 1, 2.7],
    ]);
  });

  it("keeps floors sorted by level after update", () => {
    let { project, floorId, buildingId } = withFloor();
    project = addFloor(project, "First", buildingId).project;
    project = updateFloor(project, floorId, { level: 5 });
    expect(project.floors.map((f) => f.name)).toEqual(["First", "Ground"]);
  });

  it("removing a floor removes its placements", () => {
    let { project, floorId } = withFloor();
    project = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    project = removeFloor(project, floorId);
    expect(project.floors).toEqual([]);
    expect(project.placements).toEqual({});
  });

  it("duplicates geometry with fresh ids", () => {
    let { project, floorId } = withFloor();
    project = addWalls(project, floorId, [{ a: p(0, 0), b: p(1, 0), thickness: 0.1, material: "brick" }]).project;
    const dup = duplicateFloor(project, floorId);
    const [a, b] = dup.project.floors;
    expect(b.walls).toHaveLength(1);
    expect(b.walls[0].id).not.toBe(a.walls[0].id);
    expect(b.level).toBe(1);
    expect(dup.floorId).toBe(b.id);
  });
});

describe("walls and rooms", () => {
  it("adds, updates and removes", () => {
    let { project, floorId } = withFloor();
    const res = addWalls(project, floorId, [
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" },
      { a: p(4, 0), b: p(4, 3), thickness: 0.1, material: "brick" },
    ]);
    project = updateWalls(res.project, floorId, [res.ids[0]], { material: "concrete" });
    expect(project.floors[0].walls.map((w) => w.material)).toEqual(["concrete", "brick"]);
    const room = addRoom(project, floorId, "Kitchen", [p(0, 0), p(4, 0), p(4, 3)]);
    project = removeItems(room.project, floorId, [res.ids[1], room.id]);
    expect(project.floors[0].walls).toHaveLength(1);
    expect(project.floors[0].rooms).toHaveLength(0);
  });

  it("moving a wall drags connected wall endpoints along", () => {
    let { project, floorId } = withFloor();
    const res = addWalls(project, floorId, [
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" },
      { a: p(4, 0), b: p(4, 3), thickness: 0.1, material: "brick" },
      { a: p(10, 10), b: p(11, 10), thickness: 0.1, material: "brick" },
    ]);
    project = moveItems(res.project, floorId, [res.ids[0]], p(0, 1));
    const [w0, w1, w2] = project.floors[0].walls;
    expect(w0.a).toEqual(p(0, 1));
    expect(w0.b).toEqual(p(4, 1));
    expect(w1.a).toEqual(p(4, 1));
    expect(w1.b).toEqual(p(4, 3));
    expect(w2.a).toEqual(p(10, 10));
  });

  it("moves rooms and placements on the floor", () => {
    let { project, floorId } = withFloor();
    const room = addRoom(project, floorId, "R", [p(0, 0), p(1, 0), p(1, 1)]);
    project = moveItems(room.project, floorId, [room.id], p(2, 2));
    expect(project.floors[0].rooms[0].points[0]).toEqual(p(2, 2));
  });
});

describe("placements", () => {
  it("places and unplaces", () => {
    let { project, floorId } = withFloor();
    project = placeDevice(project, "0x1", { floorId, x: 1, y: 2, height: 1 });
    expect(project.placements["0x1"].x).toBe(1);
    project = unplaceDevice(project, "0x1");
    expect(project.placements).toEqual({});
  });
});

describe("normalizeProject", () => {
  it("fills defaults and drops invalid data", () => {
    const project = normalizeProject({
      version: 1,
      floors: [
        {
          id: "f",
          name: "Up",
          level: 1,
          walls: [
            { id: "ok", a: p(0, 0), b: p(1, 0), material: "unobtanium" },
            { id: "zero", a: p(1, 1), b: p(1, 1) },
            { id: "nan", a: { x: "1", y: 0 }, b: p(2, 2) },
          ],
          rooms: [{ id: "r", points: [p(0, 0), p(1, 1)] }],
        },
        { id: "g", name: "Ground", level: 0 },
      ],
      placements: { a: { floorId: "f", x: 1, y: 1 }, b: { floorId: "gone", x: 0, y: 0 } },
      settings: { pathLossExponent: 3 },
    });
    expect(project.floors.map((f) => f.id)).toEqual(["g", "f"]);
    const up = project.floors[1];
    expect(up.walls.map((w) => w.id)).toEqual(["ok"]);
    expect(up.walls[0].material).toBe("drywall");
    expect(up.walls[0].thickness).toBeGreaterThan(0);
    expect(up.rooms).toEqual([]);
    expect(up.height).toBe(2.7);
    expect(up.slab).toBe("slab_concrete");
    expect(Object.keys(project.placements)).toEqual(["a"]);
    expect(project.placements.a.height).toBe(1);
    expect(project.settings.pathLossExponent).toBe(3);
    expect(project.settings.refLoss1m).toBe(40);
  });

  it("returns an empty project for garbage", () => {
    expect(normalizeProject(null).floors).toEqual([]);
    expect(normalizeProject({ floors: 3 }).floors).toEqual([]);
  });
});

describe("History", () => {
  it("undo/redo", () => {
    const h = new History<number>(0);
    h.push(1);
    h.push(2);
    expect(h.undo()).toBe(1);
    expect(h.undo()).toBe(0);
    expect(h.canUndo).toBe(false);
    expect(h.redo()).toBe(1);
    h.push(5);
    expect(h.canRedo).toBe(false);
    expect(h.present).toBe(5);
  });

  it("limits stack size", () => {
    const h = new History<number>(0, 3);
    for (let i = 1; i <= 10; i++) h.push(i);
    expect(h.undo()).toBe(9);
    expect(h.undo()).toBe(8);
    expect(h.undo()).toBe(7);
    expect(h.canUndo).toBe(false);
  });

  it("reset clears stacks", () => {
    const h = new History<number>(0);
    h.push(1);
    h.reset(9);
    expect(h.present).toBe(9);
    expect(h.canUndo).toBe(false);
  });
});

describe("buildings", () => {
  it("stacks levels per building and places new buildings beside the site", () => {
    let { project, buildingId } = withFloor();
    project = addWalls(project, project.floors[0].id, [
      { a: p(0, 0), b: p(10, 0), thickness: 0.2, material: "brick" },
      { a: p(10, 0), b: p(10, 8), thickness: 0.2, material: "brick" },
    ]).project;
    const second = addBuilding(project, "Garage");
    project = second.project;
    const garage = project.buildings[1];
    expect(garage.x).toBe(15);
    expect(garage.color).not.toBe(project.buildings[0].color);
    project = addFloor(project, "Garage ground", second.buildingId).project;
    project = addFloor(project, "House first", buildingId).project;
    expect(floorsOf(project, buildingId).map((f) => [f.name, f.level])).toEqual([
      ["Ground", 0],
      ["House first", 1],
    ]);
    expect(floorsOf(project, second.buildingId).map((f) => f.level)).toEqual([0]);
    expect(buildingExtent(project, buildingId)).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 8 });
  });

  it("updates and removes a building with its floors and placements", () => {
    let { project, floorId, buildingId } = withFloor();
    project = placeDevice(project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    project = updateBuilding(project, buildingId, { visible: false, x: 3 });
    expect(project.buildings[0]).toMatchObject({ visible: false, x: 3 });
    project = removeBuilding(project, buildingId);
    expect(project.buildings).toEqual([]);
    expect(project.floors).toEqual([]);
    expect(project.placements).toEqual({});
  });

  it("migrates floors without a building into a default one", () => {
    const project = normalizeProject({
      version: 1,
      floors: [{ id: "f", name: "Old", level: 0 }],
      placements: {},
    });
    expect(project.buildings).toHaveLength(1);
    expect(project.buildings[0].id).toBe(DEFAULT_BUILDING_ID);
    expect(project.floors[0].buildingId).toBe(DEFAULT_BUILDING_ID);
  });

  it("assigns orphan floors to the first existing building and drops bad buildings", () => {
    const project = normalizeProject({
      version: 1,
      buildings: [{ id: "b1", name: "A", color: "red", x: "x" }, { id: "b1", name: "dup" }, { name: "no id" }],
      floors: [{ id: "f", name: "x", level: 0, buildingId: "gone" }],
    });
    expect(project.buildings.map((b) => b.id)).toEqual(["b1"]);
    expect(project.buildings[0].x).toBe(0);
    expect(project.buildings[0].color).toMatch(/^#/);
    expect(project.floors[0].buildingId).toBe("b1");
  });
});

describe("site levels", () => {
  it("lists levels and floors of visible buildings", async () => {
    const { floorsAtLevel, siteLevels } = await import("../src/project/ops");
    let { project, buildingId } = withFloor();
    project = addFloor(project, "Up", buildingId).project;
    const g = addBuilding(project, "Garage");
    project = addFloor(g.project, "G0", g.buildingId).project;
    expect(siteLevels(project)).toEqual([0, 1]);
    expect(floorsAtLevel(project, 0).map((f) => f.name)).toEqual(["Ground", "G0"]);
    project = updateBuilding(project, buildingId, { visible: false });
    expect(siteLevels(project)).toEqual([0]);
    expect(floorsAtLevel(project, 1)).toEqual([]);
  });
});

describe("migration naming", () => {
  it("uses the provided default building name", () => {
    const project = normalizeProject({ version: 1, floors: [{ id: "f", name: "x", level: 0 }] }, { defaultBuildingName: "Edificio 1" });
    expect(project.buildings[0].name).toBe("Edificio 1");
  });
});

describe("room labels", () => {
  it("sets and clears labelPos", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Kitchen", [p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const p2 = moveRoomLabel(p1, floorId, id, { x: 1, y: 1 });
    expect(p2.floors[0].rooms[0].labelPos).toEqual({ x: 1, y: 1 });
    const p3 = moveRoomLabel(p2, floorId, id, undefined);
    expect(p3.floors[0].rooms[0].labelPos).toBeUndefined();
  });

  it("round-trips labelPos through normalizeProject", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Kitchen", [p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const p2 = moveRoomLabel(p1, floorId, id, { x: 1, y: 1 });
    const normalized = normalizeProject(JSON.parse(JSON.stringify(p2)));
    expect(normalized.floors[0].rooms[0].labelPos).toEqual({ x: 1, y: 1 });
  });

  it("moveItems carries labelPos along with the room", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Kitchen", [p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const p2 = moveRoomLabel(p1, floorId, id, { x: 1, y: 1 });
    const p3 = moveItems(p2, floorId, [id], { x: 2, y: 3 });
    expect(p3.floors[0].rooms[0].labelPos).toEqual({ x: 3, y: 4 });
  });

  it("normalizeProject drops a malformed labelPos", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Kitchen", [p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const raw = JSON.parse(JSON.stringify(p1));
    raw.floors[0].rooms[0].labelPos = { x: "oops" };
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].rooms[0].labelPos).toBeUndefined();
    expect(normalized.floors[0].rooms[0].id).toBe(id);
  });
});

describe("background crop", () => {
  function withBackground() {
    const { project, floorId } = withFloor();
    const next = setBackground(project, floorId, {
      imageId: "a".repeat(32),
      width: 1000,
      height: 800,
      x: 0,
      y: 0,
      scale: 0.01,
      rotation: 0,
      opacity: 0.5,
      visible: true,
    });
    return { project: next, floorId };
  }

  it("sets and clears a crop rect", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
    expect(cropped.floors[0].background?.crop).toEqual({ x: 10, y: 20, w: 300, h: 200 });
    const cleared = setBackgroundCrop(cropped, floorId, undefined);
    expect(cleared.floors[0].background?.crop).toBeUndefined();
  });

  it("backgroundOrigin is the world position of the full image's top-left pixel", () => {
    const { project, floorId } = withBackground();
    const moved = setBackground(project, floorId, { ...project.floors[0].background!, x: 3, y: 4 });
    expect(backgroundOrigin(moved.floors[0].background!)).toEqual({ x: 3, y: 4 });
    const cropped = setBackgroundCrop(moved, floorId, { x: 100, y: 200, w: 300, h: 200 });
    const bg = cropped.floors[0].background!;
    expect(bg.x).toBeCloseTo(4);
    expect(bg.y).toBeCloseTo(6);
    const o = backgroundOrigin(bg);
    expect(o.x).toBeCloseTo(3);
    expect(o.y).toBeCloseTo(4);
  });

  it("round-trips crop through normalizeProject", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
    const normalized = normalizeProject(JSON.parse(JSON.stringify(cropped)));
    expect(normalized.floors[0].background?.crop).toEqual({ x: 10, y: 20, w: 300, h: 200 });
  });

  it("normalizeProject drops a crop with a non-positive size", () => {
    const { project, floorId } = withBackground();
    const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 0, h: 200 });
    const raw = JSON.parse(JSON.stringify(cropped));
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].background?.crop).toBeUndefined();
  });

  it("normalizeProject drops a crop that extends outside the image", () => {
    const { project } = withBackground();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].background.crop = { x: 900, y: 20, w: 300, h: 200 };
    expect(normalizeProject(raw).floors[0].background?.crop).toBeUndefined();
    raw.floors[0].background.crop = { x: -5, y: 20, w: 300, h: 200 };
    expect(normalizeProject(raw).floors[0].background?.crop).toBeUndefined();
  });

  it("normalizeProject drops a crop with a NaN field", () => {
    const { project } = withBackground();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].background.crop = { x: 10, y: NaN, w: 300, h: 200 };
    expect(normalizeProject(raw).floors[0].background?.crop).toBeUndefined();
    const viaJson = JSON.parse(JSON.stringify(raw));
    expect(normalizeProject(viaJson).floors[0].background?.crop).toBeUndefined();
  });

  describe("keeps the image content in place", () => {
    const S = 0.01;
    function placed() {
      const { project, floorId } = withFloor();
      const next = setBackground(project, floorId, {
        imageId: "a".repeat(32),
        width: 1000,
        height: 800,
        x: 2,
        y: 3,
        scale: S,
        rotation: 0,
        opacity: 0.5,
        visible: true,
      });
      return { project: next, floorId };
    }
    const origin = (p: Project) => {
      const bg = p.floors[0].background!;
      return { x: bg.x - (bg.crop?.x ?? 0) * bg.scale, y: bg.y - (bg.crop?.y ?? 0) * bg.scale };
    };

    it("moves bg.x/y by the crop offset when cropping an uncropped image", () => {
      const { project, floorId } = placed();
      const cropped = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
      const bg = cropped.floors[0].background!;
      expect(bg.x).toBeCloseTo(2 + 10 * S);
      expect(bg.y).toBeCloseTo(3 + 20 * S);
      expect(origin(cropped).x).toBeCloseTo(2);
      expect(origin(cropped).y).toBeCloseTo(3);
    });

    it("shifts by the difference when re-cropping", () => {
      const { project, floorId } = placed();
      const first = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
      const second = setBackgroundCrop(first, floorId, { x: 50, y: 5, w: 100, h: 100 });
      const a = first.floors[0].background!;
      const b = second.floors[0].background!;
      expect(b.x - a.x).toBeCloseTo((50 - 10) * S);
      expect(b.y - a.y).toBeCloseTo((5 - 20) * S);
      expect(b.crop).toEqual({ x: 50, y: 5, w: 100, h: 100 });
      expect(origin(second).x).toBeCloseTo(2);
      expect(origin(second).y).toBeCloseTo(3);
    });

    it("restores the original origin when clearing the crop", () => {
      const { project, floorId } = placed();
      const first = setBackgroundCrop(project, floorId, { x: 10, y: 20, w: 300, h: 200 });
      const second = setBackgroundCrop(first, floorId, { x: 50, y: 5, w: 100, h: 100 });
      const cleared = setBackgroundCrop(second, floorId, undefined);
      const bg = cleared.floors[0].background!;
      expect(bg.crop).toBeUndefined();
      expect(bg.x).toBeCloseTo(2);
      expect(bg.y).toBeCloseTo(3);
      expect(origin(cleared)).toEqual(origin(project));
    });
  });
});

describe("ghost floor overlay", () => {
  it("sets and clears ghostFloorId", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    expect(withGhost.floors.find((f) => f.id === floorId)?.ghostFloorId).toBe(second.floorId);
    const cleared = setGhostFloor(withGhost, floorId, undefined);
    expect(cleared.floors.find((f) => f.id === floorId)?.ghostFloorId).toBeUndefined();
  });

  it("round-trips ghostFloorId through normalizeProject", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const normalized = normalizeProject(JSON.parse(JSON.stringify(withGhost)));
    expect(normalized.floors.find((f) => f.id === floorId)?.ghostFloorId).toBe(second.floorId);
  });

  it("normalizeProject drops a ghostFloorId pointing at a floor that no longer exists", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const raw = JSON.parse(JSON.stringify(withGhost));
    raw.floors = raw.floors.filter((f: { id: string }) => f.id !== second.floorId);
    const normalized = normalizeProject(raw);
    expect(normalized.floors.find((f) => f.id === floorId)?.ghostFloorId).toBeUndefined();
  });

  it("normalizeProject drops a floor pointing at itself", () => {
    const { project, floorId } = withFloor();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].ghostFloorId = floorId;
    expect(normalizeProject(raw).floors[0].ghostFloorId).toBeUndefined();
  });

  it("removeBuilding clears ghostFloorId on floors that referenced its floors", () => {
    const { project, floorId, buildingId } = withFloor();
    const other = addBuilding(project, "Garage");
    const { project: p1, floorId: garageFloor } = addFloor(other.project, "Ground", other.buildingId);
    const second = addFloor(p1, "First", buildingId);
    const p2 = setGhostFloor(setGhostFloor(second.project, floorId, garageFloor), second.floorId, floorId);
    const removed = removeBuilding(p2, other.buildingId);
    expect("ghostFloorId" in removed.floors.find((f) => f.id === floorId)!).toBe(false);
    expect(removed.floors.find((f) => f.id === second.floorId)?.ghostFloorId).toBe(floorId);
  });

  it("removeFloor clears ghostFloorId on floors that referenced the removed floor", () => {
    const { project, floorId, buildingId } = withFloor();
    const second = addFloor(project, "First", buildingId);
    const withGhost = setGhostFloor(second.project, floorId, second.floorId);
    const removed = removeFloor(withGhost, second.floorId);
    expect(removed.floors.find((f) => f.id === floorId)?.ghostFloorId).toBeUndefined();
  });
});

describe("door openings", () => {
  function withWall() {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(5, 0), thickness: 0.15, material: "drywall" },
    ]);
    return { project: p1, floorId, wallId: ids[0] };
  }

  it("adds an opening at the given offset with sane defaults", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    expect(id).not.toBeNull();
    const wall = p1.floors[0].walls[0];
    expect(wall.openings).toHaveLength(1);
    expect(wall.openings![0]).toEqual({ id, offset: 0.5, width: 0.9, material: "wood", swing: "right" });
  });

  it("rejects an opening that would overlap an existing one", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1 } = addOpening(project, floorId, wallId, 0.5, { width: 1 });
    const { project: p2, id } = addOpening(p1, floorId, wallId, 0.55, { width: 1 });
    expect(id).toBeNull();
    expect(p2).toBe(p1);
  });

  it("rejects an opening on a wall shorter than the opening width", () => {
    const { project, floorId } = withFloor();
    const { project: withShort, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(0.5, 0), thickness: 0.1, material: "drywall" },
    ]);
    const { project: p1, id } = addOpening(withShort, floorId, ids[0], 0.5);
    expect(id).toBeNull();
    expect(p1).toBe(withShort);
  });

  it("updates an opening's material/width/swing", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const p2 = updateOpening(p1, floorId, wallId, id!, { material: "glass", swing: "left" });
    expect(p2.floors[0].walls[0].openings![0]).toMatchObject({ material: "glass", swing: "left" });
  });

  it("rejects an update that would make an opening overlap another or overhang the wall", () => {
    const { project, floorId, wallId } = withWall();
    const a = addOpening(project, floorId, wallId, 0.2);
    const b = addOpening(a.project, floorId, wallId, 0.7);
    const p1 = b.project;
    expect(updateOpening(p1, floorId, wallId, a.id!, { offset: 0.6 })).toBe(p1);
    expect(updateOpening(p1, floorId, wallId, a.id!, { width: 3 })).toBe(p1);
    expect(updateOpening(p1, floorId, wallId, a.id!, { width: 5 })).toBe(p1);
    expect(updateOpening(p1, floorId, wallId, a.id!, { offset: 0.35 }).floors[0].walls[0].openings![0].offset).toBe(0.35);
    expect(updateOpening(p1, floorId, wallId, a.id!, { width: 1.2 }).floors[0].walls[0].openings![0].width).toBe(1.2);
  });

  it("removes an opening", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const p2 = removeOpening(p1, floorId, wallId, id!);
    expect("openings" in p2.floors[0].walls[0]).toBe(false);
  });

  it("keeps the other doors when one of several is removed", () => {
    const { project, floorId, wallId } = withWall();
    const a = addOpening(project, floorId, wallId, 0.2);
    const b = addOpening(a.project, floorId, wallId, 0.7);
    const p2 = removeOpening(b.project, floorId, wallId, a.id!);
    expect(p2.floors[0].walls[0].openings!.map((o) => o.id)).toEqual([b.id]);
  });

  it("rejects openings narrower than the minimum width", () => {
    const { project, floorId, wallId } = withWall();
    const tooNarrow = addOpening(project, floorId, wallId, 0.5, { width: MIN_OPENING_WIDTH - 0.01 });
    expect(tooNarrow.id).toBeNull();
    expect(tooNarrow.project).toBe(project);
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5, { width: MIN_OPENING_WIDTH });
    expect(id).not.toBeNull();
    expect(updateOpening(p1, floorId, wallId, id!, { width: 0.1 })).toBe(p1);
    expect(updateOpening(p1, floorId, wallId, id!, { width: 0 })).toBe(p1);
    expect(updateOpening(p1, floorId, wallId, id!, { width: 0.5 }).floors[0].walls[0].openings![0].width).toBe(0.5);
  });

  it("normalizeProject drops openings narrower than the minimum and keeps at most 64 per wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1 } = addWalls(project, floorId, [{ a: p(0, 0), b: p(200, 0), thickness: 0.15, material: "drywall" }]);
    const raw = JSON.parse(JSON.stringify(p1));
    raw.floors[0].walls[0].openings = Array.from({ length: 100 }, (_, i) => ({
      id: `o${i}`, offset: (i + 0.5) / 100, width: 0.5, material: "wood", swing: "right",
    }));
    const n = normalizeProject(raw);
    expect(n.floors[0].walls[0].openings).toHaveLength(64);
    expect(n.floors[0].walls[0].openings![63].id).toBe("o63");
    raw.floors[0].walls[0].openings = [
      { id: "thin", offset: 0.25, width: 0.1, material: "wood", swing: "right" },
      { id: "ok", offset: 0.75, width: MIN_OPENING_WIDTH, material: "wood", swing: "right" },
    ];
    expect(normalizeProject(raw).floors[0].walls[0].openings!.map((o) => o.id)).toEqual(["ok"]);
  });

  it("round-trips openings through normalizeProject", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const normalized = normalizeProject(JSON.parse(JSON.stringify(p1)));
    expect(normalized.floors[0].walls[0].openings).toEqual([{ id, offset: 0.5, width: 0.9, material: "wood", swing: "right" }]);
  });

  it("normalizeProject drops overlapping openings, keeping the first", () => {
    const { project } = withWall();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].walls[0].openings = [
      { id: "a", offset: 0.5, width: 1, material: "wood", swing: "right" },
      { id: "b", offset: 0.55, width: 1, material: "wood", swing: "right" },
    ];
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].walls[0].openings?.map((o) => o.id)).toEqual(["a"]);
  });

  it("normalizeProject leaves the openings key absent on walls without doors", () => {
    const { project } = withWall();
    const raw = JSON.parse(JSON.stringify(project));
    const normalized = normalizeProject(raw);
    expect("openings" in normalized.floors[0].walls[0]).toBe(false);
    raw.floors[0].walls[0].openings = [];
    expect("openings" in normalizeProject(raw).floors[0].walls[0]).toBe(false);
  });

  it("normalizeProject rejects invalid opening fields", () => {
    const { project } = withWall();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].walls[0].openings = [
      { id: "neg", offset: -0.1, width: 1, material: "wood", swing: "right" },
      { id: "big", offset: 1.2, width: 1, material: "wood", swing: "right" },
      { id: "zero", offset: 0.5, width: 0, material: "wood", swing: "right" },
      { id: "str", offset: "0.5", width: 1, material: "wood", swing: "right" },
      { id: "ok", offset: 0.2, width: 1, material: "nope", swing: "sideways" },
    ];
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].walls[0].openings).toEqual([
      { id: "ok", offset: 0.2, width: 1, material: "wood", swing: "right" },
    ]);
  });

  it("addWalls gives copied openings fresh ids", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const src = p1.floors[0].walls[0];
    const { project: p2 } = addWalls(p1, floorId, [{ ...src, a: p(0, 1), b: p(5, 1) }]);
    const copy = p2.floors[0].walls[1];
    expect(copy.openings).toHaveLength(1);
    expect(copy.openings![0].id).not.toBe(id);
    expect(copy.openings![0].offset).toBe(0.5);
  });

  it("duplicateFloor gives copied openings fresh ids", () => {
    const { project, floorId, wallId } = withWall();
    const { project: p1, id } = addOpening(project, floorId, wallId, 0.5);
    const dup = duplicateFloor(p1, floorId);
    const copy = dup.project.floors.find((f) => f.id === dup.floorId)!;
    const opening = copy.walls[0].openings![0];
    expect(opening.id).not.toBe(id);
    expect(opening).toMatchObject({ offset: 0.5, width: 0.9, material: "wood", swing: "right" });
  });

  describe("refit on wall resize", () => {
    const offsets = (proj: Project, i = 0) => proj.floors[0].walls[i].openings?.map((o) => o.offset);
    const assertValid = (proj: Project, i = 0) => {
      const w = proj.floors[0].walls[i];
      const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
      const spans = (w.openings ?? []).map((o) => [o.offset - o.width / 2 / len, o.offset + o.width / 2 / len, o.width] as const);
      spans.sort((x, y) => x[0] - y[0]);
      spans.forEach(([lo, hi, width], k) => {
        expect(lo).toBeGreaterThanOrEqual(-1e-9);
        expect(hi).toBeLessThanOrEqual(1 + 1e-9);
        expect(width + 0.1).toBeLessThanOrEqual(len + 1e-9);
        if (k > 0) expect(lo).toBeGreaterThanOrEqual(spans[k - 1][1] - 1e-9);
      });
    };
    function twoDoors() {
      const { project, floorId, wallId } = withWall();
      const a = addOpening(project, floorId, wallId, 0.2);
      const b = addOpening(a.project, floorId, wallId, 0.7);
      return { project: b.project, floorId, wallId };
    }

    it("shortening from b keeps each door's distance from a", () => {
      const { project, floorId, wallId } = twoDoors();
      const moved = moveVertex(project, floorId, { kind: "wall", id: wallId, end: "b" }, p(4, 0));
      expect(offsets(moved)![0]).toBeCloseTo(0.25);
      expect(offsets(moved)![1]).toBeCloseTo(0.875);
      assertValid(moved);
    });

    it("shortening from a keeps each door's distance from b", () => {
      const { project, floorId, wallId } = withWall();
      const { project: p1 } = addOpening(project, floorId, wallId, 0.7);
      const moved = moveVertex(p1, floorId, { kind: "wall", id: wallId, end: "a" }, p(1, 0));
      expect(offsets(moved)![0]).toBeCloseTo(0.625);
      assertValid(moved);
    });

    it("refits a connected wall stretched or shrunk by moveItems", () => {
      const { project, floorId } = withFloor();
      const { project: p1, ids } = addWalls(project, floorId, [
        { a: p(0, 0), b: p(5, 0), thickness: 0.15, material: "drywall" },
        { a: p(5, 0), b: p(5, 3), thickness: 0.15, material: "drywall" },
      ]);
      const { project: p2 } = addOpening(p1, floorId, ids[0], 0.2);
      const shrunk = moveItems(p2, floorId, [ids[1]], p(-1, 0));
      expect(shrunk.floors[0].walls[0].b).toEqual(p(4, 0));
      expect(offsets(shrunk)![0]).toBeCloseTo(0.25);
      const stretched = moveItems(p2, floorId, [ids[1]], p(1, 0));
      expect(offsets(stretched)![0]).toBeCloseTo(1 / 6);
    });

    it("leaves doors untouched when their wall is only translated", () => {
      const { project, floorId, wallId } = twoDoors();
      const moved = moveItems(project, floorId, [wallId], p(2, 3));
      expect(moved.floors[0].walls[0].openings).toEqual(project.floors[0].walls[0].openings);
    });

    it("refits doors when updateWalls changes an endpoint", () => {
      const { project, floorId, wallId } = twoDoors();
      const moved = updateWalls(project, floorId, [wallId], { b: p(4, 0) });
      expect(offsets(moved)![0]).toBeCloseTo(0.25);
      assertValid(moved);
    });

    it("packs doors that a squeeze pushes together and drops one that can no longer fit", () => {
      const { project, floorId, wallId } = twoDoors();
      const tight = moveVertex(project, floorId, { kind: "wall", id: wallId, end: "b" }, p(2, 0));
      expect(tight.floors[0].walls[0].openings).toHaveLength(2);
      assertValid(tight);
      const squeezed = moveVertex(project, floorId, { kind: "wall", id: wallId, end: "b" }, p(1.5, 0));
      expect(squeezed.floors[0].walls[0].openings).toHaveLength(1);
      assertValid(squeezed);
      const gone = moveVertex(project, floorId, { kind: "wall", id: wallId, end: "b" }, p(0.9, 0));
      expect("openings" in gone.floors[0].walls[0]).toBe(false);
    });

    it("scales about the midpoint when both ends move", () => {
      const prev = { id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.15, material: "drywall" as const,
        openings: [{ id: "o", offset: 0.75, width: 0.8, material: "wood" as const, swing: "right" as const }] };
      const next = { ...prev, a: p(-1, 0), b: p(5, 0) };
      expect(refitOpenings(prev, next)![0].offset).toBeCloseTo(0.5 + 0.25 * (4 / 6));
      expect(refitOpenings(prev, { ...prev, a: p(1, 1), b: p(5, 1) })).toBe(prev.openings);
    });

    it("normalizeProject drops a door that overhangs its wall or is too wide for it", () => {
      const { project } = withWall();
      const raw = JSON.parse(JSON.stringify(project));
      raw.floors[0].walls[0].openings = [
        { id: "edge", offset: 0.05, width: 0.9, material: "wood", swing: "right" },
        { id: "wide", offset: 0.5, width: 4.95, material: "wood", swing: "right" },
        { id: "ok", offset: 0.5, width: 0.9, material: "wood", swing: "right" },
      ];
      expect(normalizeProject(raw).floors[0].walls[0].openings?.map((o) => o.id)).toEqual(["ok"]);
    });
  });
});

describe("curves", () => {
  it("curves and straightens a wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const p2 = setWallCurve(p1, floorId, ids[0], p(2, 2));
    expect(p2.floors[0].walls[0].curve).toEqual(p(2, 2));
    const p3 = setWallCurve(p2, floorId, ids[0], undefined);
    expect("curve" in p3.floors[0].walls[0]).toBe(false);
  });

  it("refuses to curve a wall that has a door", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2 } = addOpening(p1, floorId, ids[0], 0.5);
    expect(setWallCurve(p2, floorId, ids[0], p(2, 2))).toBe(p2);
  });

  it("refuses to add a door to a curved wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const p2 = setWallCurve(p1, floorId, ids[0], p(2, 2));
    expect(addOpening(p2, floorId, ids[0], 0.5)).toEqual({ project: p2, id: null });
  });

  it("curves one room edge and drops the array once all edges are straight", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    const p2 = setRoomEdgeCurve(p1, floorId, id, 1, p(3, 1));
    expect(p2.floors[0].rooms[0].curves).toEqual([null, p(3, 1), null, null]);
    const p3 = setRoomEdgeCurve(p2, floorId, id, 1, undefined);
    expect(p3.floors[0].rooms[0].curves).toBeUndefined();
  });

  it("moveItems shifts curve control points with the geometry", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2, id } = addRoom(p1, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setWallCurve(p2, floorId, ids[0], p(2, 2));
    q = setRoomEdgeCurve(q, floorId, id, 0, p(1, -1));
    q = moveItems(q, floorId, [ids[0], id], p(1, 1));
    expect(q.floors[0].walls[0].curve).toEqual(p(3, 3));
    expect(q.floors[0].rooms[0].curves).toEqual([p(2, 0), null, null, null]);
  });

  it("moveVertex keeps a curved wall's bow in proportion", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const q = setWallCurve(p1, floorId, ids[0], p(2, 2));
    const ref = { kind: "wall" as const, id: ids[0], end: "b" as const };
    expect(moveVertex(q, floorId, ref, p(8, 0)).floors[0].walls[0].curve).toEqual(p(4, 4));
    expect(moveVertex(q, floorId, ref, p(0, 4)).floors[0].walls[0].curve).toEqual(p(-2, 2));
  });

  it("moveVertex remaps a welded curved wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(-4, 0), b: p(0, 0), thickness: 0.1, material: "drywall" },
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" },
    ]);
    const q = setWallCurve(p1, floorId, ids[1], p(2, 2));
    const out = moveVertex(q, floorId, { kind: "wall", id: ids[0], end: "b" }, p(-2, 0)).floors[0].walls;
    expect(out[0].b).toEqual(p(-2, 0));
    expect(out[1].a).toEqual(p(-2, 0));
    expect(out[1].curve).toEqual(p(1, 3));
  });

  it("updateWalls remaps the curve when endpoints are patched", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const q = setWallCurve(p1, floorId, ids[0], p(2, 2));
    expect(updateWalls(q, floorId, ids, { b: p(8, 0) }).floors[0].walls[0].curve).toEqual(p(4, 4));
  });

  it("moveVertex on a room remaps both curved edges at that vertex", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setRoomEdgeCurve(p1, floorId, id, 0, p(1, -1));
    q = setRoomEdgeCurve(q, floorId, id, 1, p(3, 1));
    const r = moveVertex(q, floorId, { kind: "room", id, index: 1 }, p(4, 0)).floors[0].rooms[0];
    expect(r.points[1]).toEqual(p(4, 0));
    expect(r.curves).toEqual([p(2, -2), p(4, 2), null, null]);
  });

  it("moveVertex on a room remaps the wrap-around edge", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    const q = setRoomEdgeCurve(p1, floorId, id, 3, p(-1, 1));
    const r = moveVertex(q, floorId, { kind: "room", id, index: 0 }, p(0, -2)).floors[0].rooms[0];
    expect(r.curves).toEqual([null, null, null, p(-2, 0)]);
  });

  it("moveItems remaps the curve of a wall that follows a moved neighbour", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" },
      { a: p(4, 0), b: p(8, 0), thickness: 0.1, material: "drywall" },
    ]);
    const q = setWallCurve(p1, floorId, ids[1], p(6, 2));
    const out = moveItems(q, floorId, [ids[0]], p(-4, 0)).floors[0].walls;
    expect(out[0].curve).toBeUndefined();
    expect(out[1].a).toEqual(p(0, 0));
    expect(out[1].curve).toEqual(p(4, 4));
  });

  it("duplicateFloor copies curves", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2, id } = addRoom(p1, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setWallCurve(p2, floorId, ids[0], p(2, 2));
    q = setRoomEdgeCurve(q, floorId, id, 3, p(-1, 1));
    const { project: dup, floorId: copyId } = duplicateFloor(q, floorId);
    const copy = dup.floors.find((f) => f.id === copyId)!;
    expect(copy.walls[0].curve).toEqual(p(2, 2));
    expect(copy.rooms[0].curves).toEqual([null, null, null, p(-1, 1)]);
  });

  it("round-trips curves and rejects malformed ones in normalizeProject", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2, id } = addRoom(p1, floorId, "R", [p(0, 0), p(2, 0), p(2, 2), p(0, 2)]);
    let q = setWallCurve(p2, floorId, ids[0], p(2, 2));
    q = setRoomEdgeCurve(q, floorId, id, 2, p(1, 3));
    const ok = normalizeProject(JSON.parse(JSON.stringify(q)));
    expect(ok.floors[0].walls[0].curve).toEqual(p(2, 2));
    expect(ok.floors[0].rooms[0].curves).toEqual([null, null, p(1, 3), null]);
    const raw = JSON.parse(JSON.stringify(q));
    raw.floors[0].walls[0].curve = { x: "a" };
    raw.floors[0].rooms[0].curves = [null, null];
    const bad = normalizeProject(raw);
    expect(bad.floors[0].walls[0].curve).toBeUndefined();
    expect(bad.floors[0].rooms[0].curves).toBeUndefined();
  });

  it("normalizeProject drops a curve from a wall that has openings", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { project: p2 } = addOpening(p1, floorId, ids[0], 0.5);
    const raw = JSON.parse(JSON.stringify(p2));
    raw.floors[0].walls[0].curve = { x: 2, y: 2 };
    const out = normalizeProject(raw).floors[0].walls[0];
    expect(out.openings).toHaveLength(1);
    expect(out.curve).toBeUndefined();
  });
});

describe("curve handle", () => {
  it("bows when dragged away and straightens when dropped near the chord", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const e = { a: p(0, 0), b: p(4, 0) };
    const ref = { kind: "wall" as const, id: ids[0] };
    const bowed = applyCurveHandle(p1, floorId, ref, e, p(2, 1), 0.2);
    expect(bowed.floors[0].walls[0].curve).toEqual(p(2, 2));
    const straight = applyCurveHandle(bowed, floorId, ref, e, p(2, 0.1), 0.2);
    expect(straight.floors[0].walls[0].curve).toBeUndefined();
  });
});

describe("roof", () => {
  const square = [p(0, 0), p(4, 0), p(4, 4), p(0, 4)];
  const gable = { shape: "gable" as const, lowHeight: 2.4, highHeight: 4, ridgeAngleDeg: 0 };

  it("sets, updates and clears a roof", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    expect(p2.floors[0].rooms[0].roof).toEqual(gable);
    const p3 = setRoomRoof(p2, floorId, id, undefined);
    expect("roof" in p3.floors[0].rooms[0]).toBe(false);
  });

  it("setRoomRoof returns the same project when nothing changes", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    expect(setRoomRoof(p1, floorId, id, undefined)).toBe(p1);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    expect(setRoomRoof(p2, floorId, id, { ...gable })).toBe(p2);
    expect(setRoomRoof(p2, floorId, id, { ...gable, ridgeAngleDeg: 10 })).not.toBe(p2);
    expect(setRoomRoof(p2, floorId, "nope", gable)).toBe(p2);
    const { project: p3 } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    const roof = p3.floors[0].rooms[0].roof!;
    expect(setRoomRoof(p3, floorId, id, JSON.parse(JSON.stringify(roof)))).toBe(p3);
    const moved = { ...roof, openings: [{ ...roof.openings![0], points: [p(1, 1), p(2, 1), p(2, 2), p(1, 3)] }] };
    expect(setRoomRoof(p3, floorId, id, moved)).not.toBe(p3);
    expect(setRoomRoof(p3, floorId, id, { ...roof, openings: [] })).not.toBe(p3);
    const h = new History(p2);
    h.push(setRoomRoof(h.present, floorId, id, { ...gable }));
    expect(h.canUndo).toBe(false);
  });

  it("adds and removes skylights only on rooms with a roof", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    expect(addRoofOpening(p1, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]).id).toBeNull();
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const { project: p3, id: sid } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    expect(p3.floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: [p(1, 1), p(2, 1), p(2, 2), p(1, 2)] }]);
    const p4 = removeRoofOpening(p3, floorId, id, sid!);
    expect("openings" in p4.floors[0].rooms[0].roof!).toBe(false);
  });

  it("moveItems carries skylights with the room", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const { project: p3 } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    const p4 = moveItems(p3, floorId, [id], p(1, 0));
    expect(p4.floors[0].rooms[0].roof?.openings?.[0].points[0]).toEqual(p(2, 1));
  });

  it("duplicateFloor gives copied skylights fresh ids", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const { project: p3, id: sid } = addRoofOpening(p2, floorId, id, [p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    const { project: dup, floorId: copyId } = duplicateFloor(p3, floorId);
    const copy = dup.floors.find((f) => f.id === copyId)!.rooms[0].roof!;
    expect(copy.shape).toBe("gable");
    expect(copy.openings).toHaveLength(1);
    expect(copy.openings![0].id).not.toBe(sid);
    expect(copy.openings![0].points).toEqual([p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    expect(copy.openings![0].points[0]).not.toBe(p3.floors[0].rooms[0].roof!.openings![0].points[0]);
  });

  it("rfProject strips roofs for the RF model and leaves roofless projects untouched", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    expect(rfProject(p1)).toBe(p1);
    const p2 = setRoomRoof(p1, floorId, id, gable);
    const stripped = rfProject(p2);
    expect("roof" in stripped.floors[0].rooms[0]).toBe(false);
    expect(p2.floors[0].rooms[0].roof).toEqual(gable);
  });

  it("rfProject strips everything the RF worker never reads and keeps what it does", () => {
    const { project, floorId, buildingId } = withFloor();
    const { project: withOther, floorId: otherId } = addFloor(project, "First", buildingId);
    const { project: p1, ids } = addWalls(withOther, floorId, [
      { a: p(0, 0), b: p(5, 0), thickness: 0.15, material: "brick" },
      { a: p(0, 0), b: p(0, 5), thickness: 0.15, material: "drywall" },
    ]);
    const { project: p2 } = addOpening(p1, floorId, ids[0], 0.5);
    const p3 = setWallCurve(p2, floorId, ids[1], p(-1, 2.5));
    const { project: p4, id: roomId } = addRoom(p3, floorId, "Attic", square);
    const p5 = setRoomEdgeCurve(p4, floorId, roomId, 0, p(2, -1));
    const p6 = moveRoomLabel(setRoomRoof(p5, floorId, roomId, gable), floorId, roomId, p(1, 1));
    const p7 = setGhostFloor(p6, floorId, otherId);
    const p8 = setBackground(p7, floorId, {
      imageId: "a".repeat(32), width: 100, height: 50, x: 0, y: 0, scale: 0.1, rotation: 0, opacity: 0.5, visible: true,
      crop: { x: 10, y: 10, w: 20, h: 20 },
    });
    const full = placeDevice(addItem(p8, floorId, "sofa", p(2, 2), "Sofa").project, "0x1", { floorId, x: 1, y: 1, height: 1 });
    const before = JSON.stringify(full);

    const rf = rfProject(full);
    const f = rf.floors.find((fl) => fl.id === floorId)!;
    expect("items" in f).toBe(false);
    expect("background" in f).toBe(false);
    expect("ghostFloorId" in f).toBe(false);
    expect("roof" in f.rooms[0]).toBe(false);
    expect("labelPos" in f.rooms[0]).toBe(false);
    const src = full.floors.find((fl) => fl.id === floorId)!;
    expect(f.walls).toEqual(src.walls);
    expect(f.rooms[0].points).toEqual(src.rooms[0].points);
    expect(f.rooms[0].curves).toEqual(src.rooms[0].curves);
    expect([f.id, f.buildingId, f.level, f.elevation, f.slab]).toEqual([src.id, src.buildingId, src.level, src.elevation, src.slab]);
    expect(rf.placements).toBe(full.placements);
    expect(rf.buildings).toBe(full.buildings);
    expect(rf.settings).toBe(full.settings);
    expect(rf.floors.find((fl) => fl.id === otherId)).toBe(full.floors.find((fl) => fl.id === otherId));
    expect(JSON.stringify(full)).toBe(before);
  });

  describe("skylights that no longer fit are dropped when the room is reshaped", () => {
    const sky = [p(2.5, 2.5), p(3.5, 2.5), p(3.5, 3.5), p(2.5, 3.5)];
    function roofed() {
      const { project, floorId } = withFloor();
      const { project: p1, id } = addRoom(project, floorId, "Attic", square);
      const { project: p2, id: sid } = addRoofOpening(setRoomRoof(p1, floorId, id, gable), floorId, id, sky);
      return { project: p2, floorId, id, sid };
    }

    it("moving a vertex inward so the skylight is cut off drops it", () => {
      const { project, floorId, id } = roofed();
      const moved = moveVertex(project, floorId, { kind: "room", id, index: 2 }, p(3, 3));
      expect("openings" in moved.floors[0].rooms[0].roof!).toBe(false);
    });

    it("a vertex move that keeps it inside keeps it", () => {
      const { project, floorId, id, sid } = roofed();
      const moved = moveVertex(project, floorId, { kind: "room", id, index: 2 }, p(5, 5));
      expect(moved.floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: sky }]);
    });

    it("curving an edge inward over the skylight drops it", () => {
      const { project, floorId, id, sid } = roofed();
      const outward = setRoomEdgeCurve(project, floorId, id, 1, p(6, 2));
      expect(outward.floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: sky }]);
      const inward = setRoomEdgeCurve(project, floorId, id, 1, p(2, 2));
      expect("openings" in inward.floors[0].rooms[0].roof!).toBe(false);
    });

    it("updateRoom with new points drops it; other patches leave skylights alone", () => {
      const { project, floorId, id, sid } = roofed();
      const renamed = updateRoom(project, floorId, id, { name: "Loft" });
      expect(renamed.floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: sky }]);
      const shrunk = updateRoom(project, floorId, id, { points: [p(0, 0), p(2, 0), p(2, 2), p(0, 2)] });
      expect("openings" in shrunk.floors[0].rooms[0].roof!).toBe(false);
    });

    it("undo restores the dropped skylight", () => {
      const { project, floorId, id, sid } = roofed();
      const h = new History(project);
      h.push(moveVertex(project, floorId, { kind: "room", id, index: 2 }, p(3, 3)));
      expect(h.present.floors[0].rooms[0].roof?.openings).toBeUndefined();
      expect(h.undo().floors[0].rooms[0].roof?.openings).toEqual([{ id: sid, points: sky }]);
    });
  });

  it("normalizes roofs: clamps heights, drops bad shapes and bad skylights", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Attic", square);
    const raw = JSON.parse(JSON.stringify(setRoomRoof(p1, floorId, id, gable)));
    raw.floors[0].rooms[0].roof.highHeight = 1;
    raw.floors[0].rooms[0].roof.openings = [{ id: "s", points: [p(1, 1), p(2, 1), p(2, 2)] }, { id: "bad", points: [{ x: "?" }] }];
    const n = normalizeProject(raw);
    expect(n.floors[0].rooms[0].roof).toEqual({ ...gable, highHeight: 2.4, openings: [{ id: "s", points: [p(1, 1), p(2, 1), p(2, 2)] }] });
    for (const [deg, wrapped] of [[375, 15], [-90, 270], [360, 0], [-720, 0], [45, 45]]) {
      raw.floors[0].rooms[0].roof.ridgeAngleDeg = deg;
      expect(normalizeProject(raw).floors[0].rooms[0].roof?.ridgeAngleDeg).toBe(wrapped);
    }
    raw.floors[0].rooms[0].roof.openings = [{ id: "bad", points: [{ x: "?" }] }];
    expect("openings" in normalizeProject(raw).floors[0].rooms[0].roof!).toBe(false);
    raw.floors[0].rooms[0].roof.shape = "dome";
    expect(normalizeProject(raw).floors[0].rooms[0].roof).toBeUndefined();
  });
});

describe("updateFloor wall heights", () => {
  it("drops wall heights at or above a lowered floor height, so raising it again keeps them full", () => {
    const b = addBuilding(createProject(), "House");
    const f = addFloor(b.project, "Ground", b.buildingId);
    const w = (y: number) => ({ a: { x: 0, y }, b: { x: 5, y }, thickness: 0.1, material: "brick" as const });
    const { project, ids } = addWalls(f.project, f.floorId, [w(0), w(1)]);
    let next = setWallHeight(project, f.floorId, [ids[0]], 2.5);
    next = setWallHeight(next, f.floorId, [ids[1]], 1);
    next = updateFloor(next, f.floorId, { height: 2 });
    const walls = next.floors[0].walls;
    expect("height" in walls[0]).toBe(false);
    expect(walls[1].height).toBe(1);
    next = updateFloor(next, f.floorId, { height: 3 });
    expect("height" in next.floors[0].walls[0]).toBe(false);
    expect(next.floors[0].walls[1].height).toBe(1);
  });
});

describe("setWallLength", () => {
  function withWalls(walls: { a: { x: number; y: number }; b: { x: number; y: number } }[]) {
    const { project, floorId } = withFloor();
    const res = addWalls(project, floorId, walls.map((w) => ({ ...w, thickness: 0.15, material: "brick" as const })));
    return { project: res.project, floorId, ids: res.ids };
  }

  it("moves end b along the wall to the exact length", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(2.98, 0) }]);
    const next = setWallLength(project, floorId, ids[0], 3);
    expect(next.floors[0].walls[0].a).toEqual(p(0, 0));
    expect(next.floors[0].walls[0].b).toEqual(p(3, 0));
  });

  it("keeps the direction of a diagonal wall", () => {
    const { project, floorId, ids } = withWalls([{ a: p(1, 1), b: p(4, 5) }]);
    expect(setWallLength(project, floorId, ids[0], 10).floors[0].walls[0].b).toEqual(p(7, 9));
  });

  it("walls attached at b follow; walls at a stay", () => {
    const { project, floorId, ids } = withWalls([
      { a: p(0, 0), b: p(2.98, 0) },
      { a: p(2.98, 0), b: p(2.98, 2) },
      { a: p(0, 2), b: p(0, 0) },
    ]);
    const walls = setWallLength(project, floorId, ids[0], 3).floors[0].walls;
    expect(walls[1].a).toEqual(p(3, 0));
    expect(walls[1].b).toEqual(p(2.98, 2));
    expect(walls[2]).toEqual(project.floors[0].walls[2]);
  });

  it("refits doors, keeping their distance from a", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(5, 0) }]);
    const { project: p1 } = addOpening(project, floorId, ids[0], 0.2);
    const o = setWallLength(p1, floorId, ids[0], 4).floors[0].walls[0].openings!;
    expect(o[0].offset).toBeCloseTo(0.25);
  });

  it("returns the same project for curved walls, unknown ids, unchanged or hostile lengths", () => {
    const { project, floorId, ids } = withWalls([{ a: p(0, 0), b: p(4, 0) }]);
    const curved = setWallCurve(project, floorId, ids[0], p(2, 2));
    expect(setWallLength(curved, floorId, ids[0], 6)).toBe(curved);
    expect(setWallLength(project, floorId, "nope", 6)).toBe(project);
    expect(setWallLength(project, "nofloor", ids[0], 6)).toBe(project);
    expect(setWallLength(project, floorId, ids[0], 4)).toBe(project);
    for (const bad of [Number.NaN, Infinity, -Infinity, 0, -2, 0.001]) {
      expect(setWallLength(project, floorId, ids[0], bad)).toBe(project);
    }
  });
});

describe("half walls", () => {
  const raw = (height: unknown, floorHeight = 2.7) => ({
    version: 1,
    buildings: [{ id: "b", name: "B" }],
    floors: [{
      id: "f", buildingId: "b", name: "G", level: 0, elevation: 0, height: floorHeight, slab: "slab_concrete", rooms: [],
      walls: [{ id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick", height }],
    }],
    placements: {},
  });
  const loaded = (height: unknown, floorHeight?: number) => normalizeProject(raw(height, floorHeight)).floors[0].walls[0];

  it("normalize keeps a valid height", () => {
    expect(loaded(1.2).height).toBe(1.2);
  });

  it("normalize clamps tiny and negative heights to 0.1 m", () => {
    expect(loaded(0.01).height).toBe(0.1);
    expect(loaded(-3).height).toBe(0.1);
  });

  it("normalize drops heights at or above the floor height", () => {
    expect("height" in loaded(2.7)).toBe(false);
    expect("height" in loaded(50)).toBe(false);
  });

  it("normalize caps heights at 20 m on very tall floors", () => {
    expect(loaded(50, 30).height).toBe(20);
  });

  it("normalize drops hostile heights without throwing", () => {
    for (const v of ["1", null, true, {}, [], NaN, Infinity]) expect("height" in loaded(v)).toBe(false);
  });

  it("old projects without wall heights load unchanged", () => {
    const old = raw(undefined);
    delete (old.floors[0].walls[0] as Record<string, unknown>).height;
    const wall = normalizeProject(JSON.parse(JSON.stringify(old))).floors[0].walls[0];
    expect(wall).toEqual({ id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" });
  });

  it("setWallHeight sets, clamps and clears heights on every listed wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [
      { a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" },
      { a: p(4, 0), b: p(4, 4), thickness: 0.1, material: "brick" },
      { a: p(4, 4), b: p(0, 4), thickness: 0.1, material: "brick" },
    ]);
    const p2 = setWallHeight(p1, floorId, ids.slice(0, 2), 1);
    expect(p2.floors[0].walls.map((w) => w.height)).toEqual([1, 1, undefined]);
    expect("height" in p2.floors[0].walls[2]).toBe(false);
    expect(setWallHeight(p2, floorId, [ids[0]], 0.01).floors[0].walls[0].height).toBe(0.1);
    const cleared = setWallHeight(p2, floorId, ids, undefined);
    expect(cleared.floors[0].walls.every((w) => !("height" in w))).toBe(true);
    // at or above the floor's height (2.7) is a full wall
    const full = setWallHeight(p2, floorId, [ids[0]], 3);
    expect("height" in full.floors[0].walls[0]).toBe(false);
    expect(full.floors[0].walls[1].height).toBe(1);
  });

  it("setWallHeight returns the same project when nothing changes (no empty undo step)", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    expect(setWallHeight(p1, floorId, ids, undefined)).toBe(p1);
    const p2 = setWallHeight(p1, floorId, ids, 1.2);
    expect(setWallHeight(p2, floorId, ids, 1.2)).toBe(p2);
    expect(setWallHeight(p2, "nope", ids, 1)).toBe(p2);
  });

  it("moving and duplicating keep a wall's height", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    const p2 = setWallHeight(p1, floorId, ids, 1);
    expect(moveItems(p2, floorId, ids, p(1, 1)).floors[0].walls[0].height).toBe(1);
    const dup = duplicateFloor(p2, floorId);
    expect(dup.project.floors.find((f) => f.id === dup.floorId)!.walls[0].height).toBe(1);
  });

  it("rfProject carries wall heights to the RF worker", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" }]);
    const p2 = setWallHeight(p1, floorId, ids, 1);
    expect(rfProject(p2)).toBe(p2);
    const withItem = addItem(p2, floorId, "sofa", p(1, 1), "Sofa").project;
    expect(rfProject(withItem).floors[0].walls[0].height).toBe(1);
  });
});

describe("door opening side", () => {
  function withDoor(swing: "left" | "right" | "none" = "right") {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(5, 0), thickness: 0.1, material: "brick" }]);
    const { project: p2, id } = addOpening(p1, floorId, ids[0], 0.5, { swing });
    return { project: p2, floorId, wallId: ids[0], openingId: id! };
  }

  it("flipOpening toggles the side and drops the key when back to default", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const once = flipOpening(project, floorId, wallId, openingId);
    expect(once.floors[0].walls[0].openings![0].flip).toBe(true);
    const twice = flipOpening(once, floorId, wallId, openingId);
    expect("flip" in twice.floors[0].walls[0].openings![0]).toBe(false);
    expect(project.floors[0].walls[0].openings![0]).not.toHaveProperty("flip");
  });

  it("flipOpening is one undo step and a no-op for plain openings and unknown ids", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const h = new History(project);
    h.push(flipOpening(h.present, floorId, wallId, openingId));
    expect(h.undo()).toBe(project);
    const plain = withDoor("none");
    expect(flipOpening(plain.project, plain.floorId, plain.wallId, plain.openingId)).toBe(plain.project);
    expect(flipOpening(project, floorId, wallId, "nope")).toBe(project);
  });

  it("normalize keeps flip: true and drops anything else", () => {
    const raw = (flip: unknown) => ({
      version: 1,
      buildings: [{ id: "b", name: "B" }],
      floors: [{
        id: "f", buildingId: "b", name: "G", level: 0, rooms: [],
        walls: [{ id: "w", a: p(0, 0), b: p(5, 0), thickness: 0.1, material: "brick",
          openings: [{ id: "o", offset: 0.5, width: 0.9, material: "wood", swing: "left", flip }] }],
      }],
      placements: {},
    });
    const opening = (flip: unknown) => normalizeProject(raw(flip)).floors[0].walls[0].openings![0];
    expect(opening(true).flip).toBe(true);
    for (const v of [false, "true", 1, null, {}, undefined]) expect("flip" in opening(v)).toBe(false);
    expect(opening(undefined)).toEqual({ id: "o", offset: 0.5, width: 0.9, material: "wood", swing: "left" });
  });

  it("refitting a door keeps its side", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    const flipped = flipOpening(project, floorId, wallId, openingId);
    const moved = updateWalls(flipped, floorId, [wallId], { b: p(7, 0) });
    expect(moved.floors[0].walls[0].openings![0].flip).toBe(true);
  });

  it("rfProject strips flip (the RF model never reads it)", () => {
    const { project, floorId, wallId, openingId } = withDoor();
    expect(rfProject(project)).toBe(project);
    const flipped = flipOpening(project, floorId, wallId, openingId);
    const rf = rfProject(flipped);
    expect("flip" in rf.floors[0].walls[0].openings![0]).toBe(false);
    expect(rf.floors[0].walls[0].openings![0]).toEqual(project.floors[0].walls[0].openings![0]);
    expect(flipped.floors[0].walls[0].openings![0].flip).toBe(true);
  });
});
