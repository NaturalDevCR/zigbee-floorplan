import { describe, expect, it } from "vitest";
import { polylineLength, wallPolyline } from "../src/geometry";
import { dimLabelWidth, formatLength, wallDimension } from "../src/measurements";
import type { Pt, Wall } from "../src/types";

const p = (x: number, y: number): Pt => ({ x, y });
const wall = (a: Pt, b: Pt, extra: Partial<Wall> = {}): Wall => ({ id: "w", a, b, thickness: 0.15, material: "brick", ...extra });

describe("formatLength", () => {
  it("shows two decimals with trailing zeros trimmed", () => {
    expect(formatLength(3.25)).toBe("3.25 m");
    expect(formatLength(3.1)).toBe("3.1 m");
    expect(formatLength(3)).toBe("3 m");
    expect(formatLength(2.999)).toBe("3 m");
    expect(formatLength(12.3456)).toBe("12.35 m");
    expect(formatLength(0.004)).toBe("0 m");
    expect(formatLength(-0.001)).toBe("0 m");
  });
});

describe("wallDimension", () => {
  it("centers the label on a straight wall, upright, offset upward", () => {
    const d = wallDimension(wall(p(0, 0), p(3.25, 0)), 50, null)!;
    expect(d.text).toBe("3.25 m");
    expect(d.at).toEqual(p(1.625, 0));
    expect(d.angle).toBe(0);
    expect(d.normal.x).toBeCloseTo(0);
    expect(d.normal.y).toBeCloseTo(-1);
  });

  it("flips a wall drawn right-to-left so the text stays upright", () => {
    const d = wallDimension(wall(p(3, 0), p(0, 0)), 50, null)!;
    expect(d.angle).toBeCloseTo(0);
    expect(d.normal.y).toBeCloseTo(-1);
  });

  it("reads vertical walls the same way whichever end was drawn first", () => {
    const down = wallDimension(wall(p(0, 0), p(0, 3)), 50, null)!;
    const up = wallDimension(wall(p(0, 3), p(0, 0)), 50, null)!;
    expect(down.angle).toBeCloseTo(90);
    expect(up.angle).toBeCloseTo(90);
    expect(up.normal.x).toBeCloseTo(1);
    expect(up.normal.y).toBeCloseTo(0);
  });

  it("keeps a diagonal angle inside (-90, 90]", () => {
    const d = wallDimension(wall(p(4, 4), p(0, 0)), 50, null)!;
    expect(d.angle).toBeCloseTo(45);
  });

  it("uses the arc length and the curve midpoint for a curved wall", () => {
    const w = wall(p(0, 0), p(4, 0), { curve: p(2, -2) });
    const d = wallDimension(w, 50, null)!;
    const arc = polylineLength(wallPolyline(w));
    expect(arc).toBeGreaterThan(4);
    expect(d.text).toBe(formatLength(arc));
    expect(d.at).toEqual(p(2, -1));
    expect(d.angle).toBe(0);
  });

  it("appends the half-wall height label", () => {
    expect(wallDimension(wall(p(0, 0), p(3, 0)), 50, "h 1.0 m")!.text).toBe("3 m · h 1.0 m");
  });

  it("hides the label when it doesn't fit along the wall on screen", () => {
    expect(dimLabelWidth("0.5 m")).toBeGreaterThan(0.5 * 20);
    expect(wallDimension(wall(p(0, 0), p(0.5, 0)), 20, null)).toBeNull();
    expect(wallDimension(wall(p(0, 0), p(0.5, 0)), 200, null)).not.toBeNull();
  });

  it("returns null for a zero-length wall", () => {
    expect(wallDimension(wall(p(1, 1), p(1, 1)), 50, null)).toBeNull();
  });
});
