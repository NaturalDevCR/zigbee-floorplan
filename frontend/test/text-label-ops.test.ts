import { describe, expect, it } from "vitest";
import {
  addBuilding,
  addFloor,
  addTextLabel,
  addWalls,
  createProject,
  duplicateFloor,
  floorExtent,
  moveItems,
  normalizeProject,
  removeItems,
  rfProject,
  updateTextLabel,
} from "../src/project/ops";
import { MAX_LABELS_PER_FLOOR, MAX_TEXT_LENGTH } from "../src/text-labels";
import type { Project, TextLabel } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

function withFloor() {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  return { project, floorId, buildingId: b.buildingId };
}

const label = (over: Partial<TextLabel> = {}): Omit<TextLabel, "id"> & { id?: string } => ({
  text: "Hall",
  x: 1,
  y: 2,
  size: 0.3,
  rotation: 0,
  ...over,
});

const labelsOf = (pr: Project, floorId: string) => pr.floors.find((f) => f.id === floorId)!.labels;

describe("addTextLabel", () => {
  it("appends a label with the given id and leaves the source project untouched", () => {
    const { project, floorId } = withFloor();
    const next = addTextLabel(project, floorId, label({ id: "t1" }));
    expect(labelsOf(next, floorId)).toEqual([{ id: "t1", text: "Hall", x: 1, y: 2, size: 0.3, rotation: 0 }]);
    expect("labels" in project.floors[0]).toBe(false);
  });

  it("generates an id when none is given", () => {
    const { project, floorId } = withFloor();
    const next = addTextLabel(project, floorId, label());
    expect(labelsOf(next, floorId)![0].id).toMatch(/^[0-9a-f]{12}$/);
  });

  it("trims text, clamps size and wraps rotation", () => {
    const { project, floorId } = withFloor();
    const next = addTextLabel(project, floorId, label({ id: "t1", text: "  Hall  ", size: 99, rotation: -90 }));
    expect(labelsOf(next, floorId)![0]).toMatchObject({ text: "Hall", size: 5, rotation: 270 });
  });

  it("ignores empty text, unknown floors and non-finite positions", () => {
    const { project, floorId } = withFloor();
    expect(addTextLabel(project, floorId, label({ text: "   " }))).toBe(project);
    expect(addTextLabel(project, "nope", label())).toBe(project);
    expect(addTextLabel(project, floorId, label({ x: NaN }))).toBe(project);
  });
});

describe("updateTextLabel", () => {
  function withLabel() {
    const { project, floorId } = withFloor();
    return { project: addTextLabel(project, floorId, label({ id: "t1" })), floorId };
  }

  it("patches text, size and rotation", () => {
    const { project, floorId } = withLabel();
    const next = updateTextLabel(project, floorId, "t1", { text: " Kitchen ", size: 0.8, rotation: 45 });
    expect(labelsOf(next, floorId)![0]).toEqual({ id: "t1", text: "Kitchen", x: 1, y: 2, size: 0.8, rotation: 45 });
    expect(labelsOf(project, floorId)![0].text).toBe("Hall");
  });

  it("clamps size and wraps rotation; ignores non-finite numbers", () => {
    const { project, floorId } = withLabel();
    const next = updateTextLabel(project, floorId, "t1", { size: 0.01, rotation: 370 });
    expect(labelsOf(next, floorId)![0]).toMatchObject({ size: 0.05, rotation: 10 });
    expect(updateTextLabel(project, floorId, "t1", { size: NaN, rotation: Infinity, x: NaN })).toBe(project);
  });

  it("removes the label when its text is cleared", () => {
    const { project, floorId } = withLabel();
    const next = updateTextLabel(project, floorId, "t1", { text: "   " });
    expect("labels" in next.floors[0]).toBe(false);
  });

  it("returns the project itself for unknown ids and no-op patches", () => {
    const { project, floorId } = withLabel();
    expect(updateTextLabel(project, floorId, "nope", { text: "X" })).toBe(project);
    expect(updateTextLabel(project, floorId, "t1", { text: "Hall", size: 0.3 })).toBe(project);
  });
});

describe("selection ops cover text labels", () => {
  function twoLabels() {
    const { project, floorId, buildingId } = withFloor();
    const p1 = addTextLabel(project, floorId, label({ id: "a" }));
    return { project: addTextLabel(p1, floorId, label({ id: "b", x: 5, y: 5 })), floorId, buildingId };
  }

  it("moveItems translates selected labels only", () => {
    const { project, floorId } = twoLabels();
    const next = moveItems(project, floorId, ["a"], p(0.5, -1));
    expect(labelsOf(next, floorId)!.map((l) => [l.id, l.x, l.y])).toEqual([
      ["a", 1.5, 1],
      ["b", 5, 5],
    ]);
  });

  it("removeItems deletes labels and drops the key when none are left", () => {
    const { project, floorId } = twoLabels();
    const one = removeItems(project, floorId, ["a"]);
    expect(labelsOf(one, floorId)!.map((l) => l.id)).toEqual(["b"]);
    const none = removeItems(one, floorId, ["b"]);
    expect("labels" in none.floors[0]).toBe(false);
  });

  it("removeItems removes walls and labels together", () => {
    const { project, floorId } = twoLabels();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(3, 0), thickness: 0.1, material: "drywall" }]);
    const next = removeItems(p1, floorId, [ids[0], "b"]);
    expect(next.floors[0].walls).toHaveLength(0);
    expect(labelsOf(next, floorId)!.map((l) => l.id)).toEqual(["a"]);
  });

  it("duplicateFloor copies labels with fresh ids", () => {
    const { project, floorId } = twoLabels();
    const { project: dup, floorId: copyId } = duplicateFloor(project, floorId);
    const copy = labelsOf(dup, copyId)!;
    expect(copy.map((l) => l.text)).toEqual(["Hall", "Hall"]);
    expect(copy.map((l) => [l.x, l.y])).toEqual([
      [1, 2],
      [5, 5],
    ]);
    expect(copy.some((l) => l.id === "a" || l.id === "b")).toBe(false);
  });

  it("floorExtent includes the labels' boxes", () => {
    const { project, floorId } = withFloor();
    const next = addTextLabel(project, floorId, label({ id: "t1", text: "abcd", x: 2, y: 2, size: 0.5 }));
    const box = floorExtent(next, next.floors[0])!;
    expect(box.minX).toBeCloseTo(1.4, 9);
    expect(box.maxX).toBeCloseTo(2.6, 9);
    expect(box.minY).toBeCloseTo(1.75, 9);
    expect(box.maxY).toBeCloseTo(2.25, 9);
  });
});

describe("rfProject and text labels", () => {
  it("strips labels for the RF worker and keeps the walls", () => {
    const { project, floorId } = withFloor();
    const { project: p1 } = addWalls(project, floorId, [{ a: p(0, 0), b: p(3, 0), thickness: 0.1, material: "brick" }]);
    const next = addTextLabel(p1, floorId, label({ id: "t1" }));
    const rf = rfProject(next);
    expect(rf).not.toBe(next);
    expect("labels" in rf.floors[0]).toBe(false);
    expect(rf.floors[0].walls).toEqual(next.floors[0].walls);
    expect(labelsOf(next, floorId)).toHaveLength(1);
  });
});

describe("normalizeProject text labels", () => {
  const load = (labels: unknown) =>
    normalizeProject({ floors: [{ id: "f", walls: [], rooms: [], labels }] }).floors[0];

  it("leaves old projects without labels unchanged", () => {
    const { project } = withFloor();
    const loaded = normalizeProject(JSON.parse(JSON.stringify(project)));
    expect(loaded).toEqual(project);
    expect("labels" in loaded.floors[0]).toBe(false);
  });

  it("round-trips valid labels", () => {
    const { project, floorId } = withFloor();
    const next = addTextLabel(project, floorId, label({ id: "t1", rotation: 30, size: 1.2 }));
    expect(normalizeProject(JSON.parse(JSON.stringify(next)))).toEqual(next);
  });

  it("clamps, wraps, trims or drops hostile labels", () => {
    const f = load([
      { id: "a", text: "  Kitchen  ", x: 1, y: 2, size: 0.5, rotation: 450 },
      { id: "b", text: "x".repeat(300), x: 0, y: 0, size: 1e9, rotation: -30 },
      { id: "c", text: "tiny", x: 0, y: 0, size: 0.001 },
      { id: "d", text: "junk", x: 0, y: 0, size: "big", rotation: null },
      { text: "no id", x: 0, y: 0 },
      { id: "e", text: "   ", x: 0, y: 0 },
      { id: "f2", text: 42, x: 0, y: 0 },
      { id: "g", text: "string x", x: "1", y: 0 },
      { id: "h", text: "infinite", x: Infinity, y: 0 },
      { id: "i", text: "no y", x: 0 },
      null,
      7,
      "label",
      [],
    ]);
    const labels = f.labels!;
    expect(labels.map((l) => l.id).slice(0, 4)).toEqual(["a", "b", "c", "d"]);
    expect(labels).toHaveLength(5);
    expect(labels[0]).toEqual({ id: "a", text: "Kitchen", x: 1, y: 2, size: 0.5, rotation: 90 });
    expect(labels[1]).toMatchObject({ size: 5, rotation: 330 });
    expect(labels[1].text).toHaveLength(MAX_TEXT_LENGTH);
    expect(labels[2]).toMatchObject({ size: 0.05, rotation: 0 });
    expect(labels[3]).toMatchObject({ size: 0.3, rotation: 0 });
    expect(labels[4]).toMatchObject({ text: "no id", size: 0.3, rotation: 0 });
    expect(labels[4].id).toMatch(/^[0-9a-f]{12}$/);
  });

  it("ignores a non-array labels field", () => {
    expect("labels" in load("nope")).toBe(false);
    expect("labels" in load({ 0: { text: "a", x: 0, y: 0 } })).toBe(false);
    expect("labels" in load([])).toBe(false);
  });

  it("keeps at most 500 labels per floor", () => {
    const many = Array.from({ length: 600 }, (_, i) => ({ id: `l${i}`, text: `L${i}`, x: i, y: 0, size: 0.3, rotation: 0 }));
    const labels = load(many).labels!;
    expect(labels).toHaveLength(MAX_LABELS_PER_FLOOR);
    expect(labels[MAX_LABELS_PER_FLOOR - 1].id).toBe(`l${MAX_LABELS_PER_FLOOR - 1}`);
  });
});
