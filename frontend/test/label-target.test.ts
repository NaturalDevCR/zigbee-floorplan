import { describe, expect, it } from "vitest";
import { labelTarget } from "../src/canvas/tools";
import { pointInPolygon } from "../src/geometry";

const poly = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 3 },
  { x: 0, y: 3 },
];
const scale = 50;

describe("labelTarget", () => {
  it("keeps a point already inside", () => {
    expect(labelTarget({ x: 1, y: 1 }, poly, scale)).toEqual({ x: 1, y: 1 });
  });
  const cases: [string, { x: number; y: number }, (r: { x: number; y: number }) => boolean][] = [
    ["right", { x: 6, y: 1.5 }, (r) => r.x > 3.5],
    ["left", { x: -2, y: 1.5 }, (r) => r.x < 0.5],
    ["bottom", { x: 2, y: 5 }, (r) => r.y > 2.5],
    ["top", { x: 2, y: -2 }, (r) => r.y < 0.5],
  ];
  for (const [side, drop, near] of cases) {
    it(`lands strictly inside when dropped beyond the ${side} side`, () => {
      const r = labelTarget(drop, poly, scale);
      expect(pointInPolygon(r, poly)).toBe(true);
      expect(near(r)).toBe(true);
    });
  }
});
