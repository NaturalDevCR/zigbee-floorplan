import { describe, expect, it } from "vitest";
import { flattenEdge } from "../src/geometry";
import { rectFitsOutline, roofHeightAt, roofLines } from "../src/roof";

const p = (x: number, y: number) => ({ x, y });
const square = [p(0, 0), p(4, 0), p(4, 4), p(0, 4)];
const base = { lowHeight: 2.4, highHeight: 4, ridgeAngleDeg: 0 };

describe("roofHeightAt", () => {
  it("flat is lowHeight everywhere", () => {
    expect(roofHeightAt(square, { ...base, shape: "flat" }, p(1, 3))).toBe(2.4);
  });

  it("shed rises linearly across the ridge direction", () => {
    const roof = { ...base, shape: "shed" as const };
    expect(roofHeightAt(square, roof, p(2, 0))).toBeCloseTo(2.4);
    expect(roofHeightAt(square, roof, p(2, 2))).toBeCloseTo(3.2);
    expect(roofHeightAt(square, roof, p(2, 4))).toBeCloseTo(4);
  });

  it("gable peaks at the centered ridge", () => {
    const roof = { ...base, shape: "gable" as const };
    expect(roofHeightAt(square, roof, p(1, 2))).toBeCloseTo(4);
    expect(roofHeightAt(square, roof, p(1, 1))).toBeCloseTo(3.2);
    expect(roofHeightAt(square, roof, p(1, 4))).toBeCloseTo(2.4);
  });

  it("follows the ridge angle", () => {
    const roof = { ...base, shape: "shed" as const, ridgeAngleDeg: 90 };
    // ridge along +y → slope runs along x, rising toward −x (perpendicular n = (−1, 0))
    expect(roofHeightAt(square, roof, p(0, 2))).toBeCloseTo(4);
    expect(roofHeightAt(square, roof, p(4, 2))).toBeCloseTo(2.4);
  });
});

describe("roofLines", () => {
  it("gable: centered ridge, two eaves", () => {
    const l = roofLines(square, { ...base, shape: "gable" });
    expect(l.ridge).toEqual([p(0, 2), p(4, 2)]);
    expect(l.eaves).toEqual([[p(0, 0), p(4, 0)], [p(0, 4), p(4, 4)]]);
    expect(l.high).toEqual(p(2, 2));
    expect(l.low).toEqual(p(2, 0));
  });

  it("shed: high edge as ridge, one eave", () => {
    const l = roofLines(square, { ...base, shape: "shed" });
    expect(l.ridge).toEqual([p(0, 4), p(4, 4)]);
    expect(l.eaves).toEqual([[p(0, 0), p(4, 0)]]);
  });
});

describe("rectFitsOutline", () => {
  const rect = (x0: number, y0: number, x1: number, y1: number) => [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)];

  it("accepts rectangles flush against each wall of a square", () => {
    expect(rectFitsOutline(rect(1, 0, 2, 1), square)).toBe(true);
    expect(rectFitsOutline(rect(3, 1, 4, 2), square)).toBe(true);
    expect(rectFitsOutline(rect(1, 3, 2, 4), square)).toBe(true);
    expect(rectFitsOutline(rect(0, 1, 1, 2), square)).toBe(true);
    expect(rectFitsOutline(rect(0, 0, 4, 4), square)).toBe(true);
  });

  it("rejects rectangles poking outside", () => {
    expect(rectFitsOutline(rect(3, 3, 5, 5), square)).toBe(false);
    expect(rectFitsOutline(rect(-1, 1, 1, 2), square)).toBe(false);
  });

  it("rejects a rectangle spanning both arms of a U-shaped room", () => {
    const u = [p(0, 0), p(6, 0), p(6, 4), p(4, 4), p(4, 1), p(2, 1), p(2, 4), p(0, 4)];
    expect(rectFitsOutline(rect(0.5, 2, 1.5, 3), u)).toBe(true);
    expect(rectFitsOutline(rect(1, 2, 5, 3), u)).toBe(false);
    expect(rectFitsOutline(rect(1, 1, 5, 4), u)).toBe(false);
    expect(rectFitsOutline(rect(0, 0, 6, 1), u)).toBe(true);
  });

  it("rejects a rectangle overlapping an inward-bowed curved edge", () => {
    const bowed = [...flattenEdge(p(0, 0), p(4, 0), p(2, 3)).slice(0, -1), p(4, 0), p(4, 4), p(0, 4)];
    expect(rectFitsOutline(rect(1, 0.5, 3, 2), bowed)).toBe(false);
    expect(rectFitsOutline(rect(0.5, 1.4, 3.5, 3), bowed)).toBe(false);
    expect(rectFitsOutline(rect(1, 2.5, 3, 3.5), bowed)).toBe(true);
  });
});
