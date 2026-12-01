import { describe, expect, it } from "vitest";
import { bboxCenter } from "../src/geometry";
import { translator } from "../src/i18n";
import {
  addBuilding,
  addFloor,
  addItem,
  addOpening,
  addRoom,
  addWalls,
  createProject,
  DEVICE_PREFIX,
  moveSelection,
  placeDevice,
  rotatableSelection,
  rotateSelection,
  rotateSelectionInPlace,
  selectionBounds,
  setRoomRoof,
  setWallCurve,
  splitSelection,
  updateFloor,
  updateItem,
  updateRoom,
} from "../src/project/ops";
import type { Project } from "../src/types";

const p = (x: number, y: number) => ({ x, y });
const dev = (ieee: string) => DEVICE_PREFIX + ieee;
const floorOf = (project: Project, id: string) => project.floors.find((f) => f.id === id)!;

/** Ground floor: wall (0,0)→(2,0), side wall (2,0)→(2,3) sharing its end, device 0x1 at (3,3).
 * Device 0x2 sits on the upstairs floor. */
function fixture() {
  const b = addBuilding(createProject(), "House");
  const g = addFloor(b.project, "Ground", b.buildingId);
  const u = addFloor(g.project, "Upstairs", b.buildingId);
  const floorId = g.floorId;
  const w = addWalls(u.project, floorId, [
    { a: p(0, 0), b: p(2, 0), thickness: 0.1, material: "drywall" },
    { a: p(2, 0), b: p(2, 3), thickness: 0.1, material: "drywall" },
  ]);
  const [wallId, sideId] = w.ids;
  let project = placeDevice(w.project, "0x1", { floorId, x: 3, y: 3, height: 1 });
  project = placeDevice(project, "0x2", { floorId: u.floorId, x: 5, y: 5, height: 1 });
  return { project, floorId, upId: u.floorId, wallId, sideId };
}

describe("bboxCenter", () => {
  it("is the middle of the box", () => {
    expect(bboxCenter({ minX: 0, minY: 0, maxX: 2, maxY: 1 })).toEqual(p(1, 0.5));
  });
});

describe("splitSelection", () => {
  it("separates geometry ids from device ieees", () => {
    expect(splitSelection(["w1", dev("0x1"), "r1"])).toEqual({ geom: ["w1", "r1"], devices: ["0x1"] });
  });
});

describe("selectionBounds", () => {
  it("covers selected walls and devices placed on the floor", () => {
    const { project, floorId, wallId } = fixture();
    expect(selectionBounds(project, floorOf(project, floorId), [wallId, dev("0x1")])).toEqual({ minX: 0, minY: 0, maxX: 3, maxY: 3 });
  });

  it("includes the bulge of a curved wall", () => {
    const { project, floorId, wallId } = fixture();
    const q = setWallCurve(project, floorId, wallId, p(1, -2));
    expect(selectionBounds(q, floorOf(q, floorId), [wallId])!.minY).toBeCloseTo(-1);
  });

  it("is null for an empty selection, unknown ids or devices on another floor", () => {
    const { project, floorId } = fixture();
    const floor = floorOf(project, floorId);
    expect(selectionBounds(project, floor, [])).toBeNull();
    expect(selectionBounds(project, floor, ["nope"])).toBeNull();
    expect(selectionBounds(project, floor, [dev("0x2")])).toBeNull();
  });
});

describe("rotatableSelection", () => {
  it("needs geometry or at least two devices placed on the floor", () => {
    const { project, floorId, wallId } = fixture();
    const q = placeDevice(project, "0x3", { floorId, x: 0, y: 5, height: 1 });
    const floor = floorOf(q, floorId);
    expect(rotatableSelection(q, floor, [])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1")])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1"), dev("0x2")])).toBe(false);
    expect(rotatableSelection(q, floor, [dev("0x1"), dev("0x3")])).toBe(true);
    expect(rotatableSelection(q, floor, [wallId])).toBe(true);
  });
});

describe("moveSelection", () => {
  it("moves geometry and this floor's devices together; attached walls stretch", () => {
    const { project, floorId, wallId, sideId } = fixture();
    const out = moveSelection(project, floorId, [wallId, dev("0x1"), dev("0x2")], p(1, 2));
    const walls = floorOf(out, floorId).walls;
    expect(walls.find((w) => w.id === wallId)).toMatchObject({ a: p(1, 2), b: p(3, 2) });
    expect(walls.find((w) => w.id === sideId)).toMatchObject({ a: p(3, 2), b: p(2, 3) });
    expect(out.placements["0x1"]).toMatchObject({ x: 4, y: 5 });
    expect(out.placements["0x2"]).toMatchObject({ x: 5, y: 5 });
  });
});

describe("rotateSelection", () => {
  it("turns selected walls clockwise around the center; attached ends follow", () => {
    const { project, floorId, wallId, sideId } = fixture();
    const out = rotateSelection(project, floorId, [wallId], p(1, 0), 90);
    const walls = floorOf(out, floorId).walls;
    expect(walls.find((w) => w.id === wallId)).toMatchObject({ a: p(1, -1), b: p(1, 1) });
    expect(walls.find((w) => w.id === sideId)).toMatchObject({ a: p(1, 1), b: p(2, 3) });
  });

  it("rotates a wall's curve control point", () => {
    const { project, floorId, wallId } = fixture();
    const q = setWallCurve(project, floorId, wallId, p(1, 1));
    const out = rotateSelection(q, floorId, [wallId], p(1, 0), 90);
    expect(floorOf(out, floorId).walls.find((w) => w.id === wallId)!.curve).toEqual(p(0, 0));
  });

  it("keeps openings at their offsets", () => {
    const { project, floorId, wallId } = fixture();
    const q = addOpening(project, floorId, wallId, 0.5).project;
    const before = floorOf(q, floorId).walls.find((w) => w.id === wallId)!.openings;
    const out = rotateSelection(q, floorId, [wallId], p(1, 0), 90);
    expect(floorOf(out, floorId).walls.find((w) => w.id === wallId)!.openings).toEqual(before);
  });

  it("rotates rooms with their label, curves, ridge and skylights", () => {
    const { project, floorId } = fixture();
    const r = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
    let q = updateRoom(r.project, floorId, r.id, { labelPos: p(0.5, 0.5), curves: [p(1, -1), null, null, null] });
    q = setRoomRoof(q, floorId, r.id, {
      shape: "gable",
      lowHeight: 2.5,
      highHeight: 4,
      ridgeAngleDeg: 350,
      openings: [{ id: "s1", points: [p(0.5, 0.25), p(1, 0.25), p(1, 0.75), p(0.5, 0.75)] }],
    });
    const room = floorOf(rotateSelection(q, floorId, [r.id], p(1, 0.5), 90), floorId).rooms[0];
    expect(room.points).toEqual([p(1.5, -0.5), p(1.5, 1.5), p(0.5, 1.5), p(0.5, -0.5)]);
    expect(room.labelPos).toEqual(p(1, 0));
    expect(room.curves).toEqual([p(2.5, 0.5), null, null, null]);
    expect(room.roof!.ridgeAngleDeg).toBe(80);
    expect(room.roof!.openings![0].points).toEqual([p(1.25, 0), p(1.25, 0.5), p(0.75, 0.5), p(0.75, 0)]);
  });

  it("moves items around the center and adds to their rotation", () => {
    const { project, floorId } = fixture();
    const a = addItem(project, floorId, "table", p(3, 1), "T");
    const q = updateItem(a.project, floorId, a.id, { rotation: 300 });
    const it0 = floorOf(rotateSelection(q, floorId, [a.id], p(1, 0), 90), floorId).items![0];
    expect(it0).toMatchObject({ x: 0, y: 2, rotation: 30 });
  });

  it("moves devices placed on that floor only", () => {
    const { project, floorId } = fixture();
    const out = rotateSelection(project, floorId, [dev("0x1"), dev("0x2")], p(1, 0), 90);
    expect(out.placements["0x1"]).toMatchObject({ x: -2, y: 2, height: 1 });
    expect(out.placements["0x2"]).toMatchObject({ x: 5, y: 5 });
  });

  it("handles arbitrary angles and treats -90 like 270", () => {
    const { project, floorId, wallId } = fixture();
    const b = floorOf(rotateSelection(project, floorId, [wallId], p(0, 0), 45), floorId).walls.find((w) => w.id === wallId)!.b;
    expect(b.x).toBeCloseTo(Math.SQRT2);
    expect(b.y).toBeCloseTo(Math.SQRT2);
    expect(rotateSelection(project, floorId, [wallId], p(1, 0), -90)).toEqual(rotateSelection(project, floorId, [wallId], p(1, 0), 270));
  });

  it("returns the project itself for a zero turn or an empty selection", () => {
    const { project, floorId, wallId } = fixture();
    expect(rotateSelection(project, floorId, [wallId], p(0, 0), 0)).toBe(project);
    expect(rotateSelection(project, floorId, [wallId], p(0, 0), 360)).toBe(project);
    expect(rotateSelection(project, floorId, [], p(0, 0), 90)).toBe(project);
  });

  it("rotates text labels' position and rotation (plan 04)", () => {
    const { project, floorId } = fixture();
    const q = updateFloor(project, floorId, { labels: [{ id: "t1", text: "Hi", x: 2, y: 0, size: 0.3, rotation: 350 }] });
    const out = rotateSelection(q, floorId, ["t1"], p(1, 0), 90);
    expect(floorOf(out, floorId).labels![0]).toMatchObject({ x: 1, y: 1, rotation: 80 });
  });
});

describe("rotateSelectionInPlace", () => {
  it("turns around the selection's box center, and back", () => {
    const { project, floorId } = fixture();
    const r = addRoom(project, floorId, "R", [p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
    const turned = rotateSelectionInPlace(r.project, floorId, [r.id], 90);
    expect(floorOf(turned, floorId).rooms[0].points).toEqual([p(1.5, -0.5), p(1.5, 1.5), p(0.5, 1.5), p(0.5, -0.5)]);
    const back = rotateSelectionInPlace(turned, floorId, [r.id], -90);
    expect(floorOf(back, floorId).rooms[0].points).toEqual([p(0, 0), p(2, 0), p(2, 1), p(0, 1)]);
  });

  it("returns the project itself when nothing can rotate", () => {
    const { project, floorId } = fixture();
    expect(rotateSelectionInPlace(project, floorId, [dev("0x1")], 90)).toBe(project);
    expect(rotateSelectionInPlace(project, "missing", ["x"], 90)).toBe(project);
  });
});

describe("inspector quarter turns", () => {
  it("↻ then ↺ restores a mixed selection of walls, items and devices", () => {
    const { project, floorId, wallId } = fixture();
    const a = addItem(project, floorId, "sofa", p(1, 2), "Sofa");
    const ids = [wallId, a.id, dev("0x1")];
    const cw = rotateSelectionInPlace(a.project, floorId, ids, 90);
    expect(cw).not.toBe(a.project);
    expect(floorOf(cw, floorId).items![0].rotation).toBe(90);
    const back = rotateSelectionInPlace(cw, floorId, ids, -90);
    expect(floorOf(back, floorId).walls).toEqual(floorOf(a.project, floorId).walls);
    expect(floorOf(back, floorId).items).toEqual(floorOf(a.project, floorId).items);
    expect(back.placements["0x1"]).toEqual(a.project.placements["0x1"]);
  });

  it("has English and Spanish labels", () => {
    for (const lang of ["en", "es"]) {
      const t = translator(lang);
      for (const key of ["inspector.selection", "inspector.rotate_ccw", "inspector.rotate_cw"] as const) {
        expect(t(key)).not.toBe(key);
      }
    }
    expect(translator("es")("inspector.selection")).toBe("Selección");
  });
});
