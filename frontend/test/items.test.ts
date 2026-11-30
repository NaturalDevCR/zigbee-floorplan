import { describe, expect, it } from "vitest";
import { ITEM_CATALOG, isItemType, itemCorners, itemRotateHandle } from "../src/items";
import {
  addBuilding,
  addFloor,
  addItem,
  addRoom,
  addWalls,
  createProject,
  floorExtent,
  moveItems,
  normalizeProject,
  removeItems,
  setRoomEdgeCurve,
  setWallCurve,
  updateItem,
} from "../src/project/ops";

const p = (x: number, y: number) => ({ x, y });

function withFloor() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  return { project, floorId };
}

describe("item catalog", () => {
  it("recognizes catalog types only", () => {
    expect(isItemType("chair")).toBe(true);
    expect(isItemType("spaceship")).toBe(false);
  });

  it("computes rotated corners", () => {
    const item = { id: "i", type: "table" as const, name: "T", x: 0, y: 0, width: 2, depth: 1, rotation: 90 };
    const c = itemCorners(item).map((pt) => ({ x: Math.round(pt.x * 1e6) / 1e6, y: Math.round(pt.y * 1e6) / 1e6 }));
    expect(c).toEqual([p(0.5, -1), p(0.5, 1), p(-0.5, 1), p(-0.5, -1)]);
  });
});

describe("item ops", () => {
  it("adds an item with catalog default size", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "sofa", p(3, 4), "Sofa");
    expect(p1.floors[0].items).toEqual([
      { id, type: "sofa", name: "Sofa", x: 3, y: 4, width: ITEM_CATALOG.sofa.width, depth: ITEM_CATALOG.sofa.depth, rotation: 0 },
    ]);
  });

  it("updates, moves and removes items", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "chair", p(0, 0), "Chair");
    const p2 = updateItem(p1, floorId, id, { rotation: 45, width: 0.6 });
    expect(p2.floors[0].items![0]).toMatchObject({ rotation: 45, width: 0.6 });
    const p3 = moveItems(p2, floorId, [id], p(1, 2));
    expect(p3.floors[0].items![0]).toMatchObject({ x: 1, y: 2 });
    const p4 = removeItems(p3, floorId, [id]);
    expect("items" in p4.floors[0]).toBe(false);
  });

  it("round-trips items and drops invalid ones in normalizeProject", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addItem(project, floorId, "bed", p(1, 1), "Bed");
    const raw = JSON.parse(JSON.stringify(p1));
    raw.floors[0].items.push({ id: "bad", type: "spaceship", name: "x", x: 0, y: 0, width: 1, depth: 1, rotation: 0 });
    raw.floors[0].items.push({ id: "bad2", type: "chair", name: "x", x: "nope", y: 0, width: 1, depth: 1, rotation: 0 });
    const normalized = normalizeProject(raw);
    expect(normalized.floors[0].items?.map((i) => i.id)).toEqual([id]);
  });

  it("normalizeProject wraps item rotation into [0, 360)", () => {
    const { project, floorId } = withFloor();
    const { project: p1 } = addItem(project, floorId, "bed", p(1, 1), "Bed");
    const raw = JSON.parse(JSON.stringify(p1));
    const rotation = (deg: number) => {
      raw.floors[0].items[0].rotation = deg;
      return normalizeProject(raw).floors[0].items![0].rotation;
    };
    expect(rotation(450)).toBe(90);
    expect(rotation(-30)).toBe(330);
    expect(rotation(360)).toBe(0);
    expect(rotation(-720)).toBe(0);
    expect(rotation(45)).toBe(45);
  });

  it("keeps the remaining items when one of several is removed", () => {
    const { project, floorId } = withFloor();
    const a = addItem(project, floorId, "chair", p(0, 0), "A");
    const b = addItem(a.project, floorId, "chair", p(2, 0), "B");
    expect(removeItems(b.project, floorId, [a.id]).floors[0].items!.map((it) => it.id)).toEqual([b.id]);
  });

  it("normalizeProject caps item width and depth at 100 m", () => {
    const { project, floorId } = withFloor();
    const { project: p1 } = addItem(project, floorId, "table", p(1, 1), "Table");
    const raw = JSON.parse(JSON.stringify(p1));
    raw.floors[0].items[0].width = 1e9;
    raw.floors[0].items[0].depth = 250;
    const it0 = normalizeProject(raw).floors[0].items![0];
    expect(it0.width).toBe(100);
    expect(it0.depth).toBe(100);
  });

  it("normalizeProject leaves items absent when the saved list is empty", () => {
    const { project } = withFloor();
    const raw = JSON.parse(JSON.stringify(project));
    raw.floors[0].items = [{ id: "bad", type: "spaceship", x: 0, y: 0 }];
    expect("items" in normalizeProject(raw).floors[0]).toBe(false);
  });

  it("leaves items absent for floors saved before items existed", () => {
    const { project } = withFloor();
    const normalized = normalizeProject(JSON.parse(JSON.stringify(project)));
    expect(normalized.floors[0].items).toBeUndefined();
  });
});

describe("floorExtent", () => {
  it("includes furniture, rotated corners and all", () => {
    const { project, floorId } = withFloor();
    const { project: p1 } = addRoom(project, floorId, "Room", [p(0, 0), p(4, 0), p(4, 4), p(0, 4)]);
    const { project: p2, id } = addItem(p1, floorId, "sofa", p(6, 2), "Sofa");
    const p3 = updateItem(p2, floorId, id, { rotation: 90 });
    const box = floorExtent(p3, p3.floors[0])!;
    expect(box.minX).toBe(0);
    expect(box.minY).toBe(0);
    expect(box.maxX).toBeCloseTo(6 + ITEM_CATALOG.sofa.depth / 2);
    expect(box.maxY).toBeCloseTo(Math.max(4, 2 + ITEM_CATALOG.sofa.width / 2));
  });
});

describe("floorExtent with curves", () => {
  it("includes the bulge of a bowed wall", () => {
    const { project, floorId } = withFloor();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const p2 = setWallCurve(p1, floorId, ids[0], p(2, 4));
    const box = floorExtent(p2, p2.floors[0])!;
    expect(box.minY).toBeCloseTo(0);
    expect(box.maxY).toBeCloseTo(2, 1);
  });

  it("includes the bulge of a bowed room edge", () => {
    const { project, floorId } = withFloor();
    const { project: p1, id } = addRoom(project, floorId, "Room", [p(0, 0), p(4, 0), p(4, 4), p(0, 4)]);
    const p2 = setRoomEdgeCurve(p1, floorId, id, 0, p(2, -4));
    const box = floorExtent(p2, p2.floors[0])!;
    expect(box.minY).toBeCloseTo(-2, 1);
    expect(box.maxY).toBeCloseTo(4);
  });
});

describe("itemRotateHandle", () => {
  it("sits beyond the top edge, following rotation", () => {
    const base = { id: "i", type: "chair" as const, name: "", x: 0, y: 0, width: 1, depth: 2, rotation: 0 };
    expect(itemRotateHandle(base, 40)).toEqual({ x: 0, y: -1 - 22 / 40 });
    const h = itemRotateHandle({ ...base, rotation: 90 }, 40);
    expect(h.x).toBeCloseTo(1 + 22 / 40);
    expect(h.y).toBeCloseTo(0);
  });
});
