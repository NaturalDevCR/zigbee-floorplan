import { describe, expect, it } from "vitest";
import { wallOutlines } from "../src/wall-joins";
import type { Pt, Wall } from "../src/types";

const p = (x: number, y: number): Pt => ({ x, y });
const wall = (id: string, a: Pt, b: Pt, thickness = 0.2, extra: Partial<Wall> = {}): Wall => ({
  id,
  a,
  b,
  thickness,
  material: "drywall",
  ...extra,
});

// round to 1e-9 and fold -0 into 0 so float noise never fails an exact-coordinate check
const R = (v: number) => Math.round(v * 1e9) / 1e9 + 0;
const shape = (pieces: Pt[][] | undefined) => pieces?.map((poly) => poly.map((q) => [R(q.x), R(q.y)]));
const exp = (pieces: number[][][]) => pieces.map((poly) => poly.map(([x, y]) => [R(x), R(y)]));

describe("wallOutlines", () => {
  it("cuts a lone wall square exactly at its endpoints", () => {
    const out = wallOutlines([wall("w", p(0, 0), p(4, 0))]);
    expect(shape(out.get("w"))).toEqual(exp([[[0, -0.1], [0, 0.1], [4, 0.1], [4, -0.1]]]));
  });

  it("miters an L corner so both walls share the inner and outer corners", () => {
    const out = wallOutlines([wall("h", p(0, 0), p(4, 0)), wall("v", p(0, 0), p(0, 3))]);
    expect(shape(out.get("h"))).toEqual(exp([[[-0.1, -0.1], [0.1, 0.1], [4, 0.1], [4, -0.1]]]));
    expect(shape(out.get("v"))).toEqual(exp([[[0.1, 0.1], [-0.1, -0.1], [-0.1, 3], [0.1, 3]]]));
  });

  it("joins three ends meeting at one point through the junction center", () => {
    const out = wallOutlines([
      wall("e", p(0, 0), p(3, 0)),
      wall("w", p(0, 0), p(-3, 0)),
      wall("s", p(0, 0), p(0, 3)),
    ]);
    expect(shape(out.get("e"))).toEqual(exp([[[0, -0.1], [0, 0], [0.1, 0.1], [3, 0.1], [3, -0.1]]]));
    expect(shape(out.get("w"))).toEqual(exp([[[-0.1, 0.1], [0, 0], [0, -0.1], [-3, -0.1], [-3, 0.1]]]));
    expect(shape(out.get("s"))).toEqual(exp([[[0.1, 0.1], [0, 0], [-0.1, 0.1], [-0.1, 3], [0.1, 3]]]));
  });

  it("fills an X crossing of four ends with no hole in the middle", () => {
    const out = wallOutlines([
      wall("e", p(0, 0), p(3, 0)),
      wall("n", p(0, 0), p(0, 3)),
      wall("w", p(0, 0), p(-3, 0)),
      wall("s", p(0, 0), p(0, -3)),
    ]);
    expect(shape(out.get("e"))).toEqual(exp([[[0.1, -0.1], [0, 0], [0.1, 0.1], [3, 0.1], [3, -0.1]]]));
    expect(shape(out.get("n"))).toEqual(exp([[[0.1, 0.1], [0, 0], [-0.1, 0.1], [-0.1, 3], [0.1, 3]]]));
    expect(shape(out.get("w"))).toEqual(exp([[[-0.1, 0.1], [0, 0], [-0.1, -0.1], [-3, -0.1], [-3, 0.1]]]));
    expect(shape(out.get("s"))).toEqual(exp([[[-0.1, -0.1], [0, 0], [0.1, -0.1], [0.1, -3], [-0.1, -3]]]));
  });

  it("miters walls of different thickness on their own faces", () => {
    const out = wallOutlines([wall("thick", p(0, 0), p(4, 0), 0.3), wall("thin", p(0, 0), p(0, 3), 0.1)]);
    expect(shape(out.get("thick"))).toEqual(exp([[[-0.05, -0.15], [0.05, 0.15], [4, 0.15], [4, -0.15]]]));
    expect(shape(out.get("thin"))).toEqual(exp([[[0.05, 0.15], [-0.05, -0.15], [-0.05, 3], [0.05, 3]]]));
  });

  it("bevels a 30° corner whose miter would reach past 3 half-thicknesses", () => {
    const s3 = Math.sqrt(3);
    const out = wallOutlines([wall("h", p(0, 0), p(4, 0)), wall("d", p(0, 0), p(2 * s3, 2))]);
    expect(shape(out.get("h"))).toEqual(exp([[[0, -0.1], [0, 0.1], [4, 0.1], [4, -0.1]]]));
    // inner side: each wall ends on its own perpendicular; outer side: "d" carries the bevel triangle
    expect(shape(out.get("d"))).toEqual(
      exp([[
        [0.05, -s3 / 20],
        [0, -0.1],
        [-0.05, s3 / 20],
        [2 * s3 - 0.05, 2 + s3 / 20],
        [2 * s3 + 0.05, 2 - s3 / 20],
      ]]),
    );
  });

  it("ends collinear continuations on the shared perpendicular", () => {
    const out = wallOutlines([wall("l", p(0, 0), p(2, 0)), wall("r", p(2, 0), p(4, 0))]);
    expect(shape(out.get("l"))).toEqual(exp([[[0, -0.1], [0, 0.1], [2, 0.1], [2, -0.1]]]));
    expect(shape(out.get("r"))).toEqual(exp([[[2, -0.1], [2, 0.1], [4, 0.1], [4, -0.1]]]));
  });

  it("steps between collinear walls of different thickness", () => {
    const out = wallOutlines([wall("l", p(0, 0), p(2, 0), 0.2), wall("r", p(2, 0), p(4, 0), 0.1)]);
    expect(shape(out.get("l"))).toEqual(exp([[[0, -0.1], [0, 0.1], [2, 0.1], [2, -0.1]]]));
    expect(shape(out.get("r"))).toEqual(exp([[[2, -0.05], [2, 0.05], [4, 0.05], [4, -0.05]]]));
  });

  it("cuts a curved wall's end square to its first polyline segment", () => {
    // first flattened step of a=(0,0), b=(4,0), control=(2,2) heads along (12, 11)
    const k = 0.1 / Math.sqrt(265);
    const out = wallOutlines([wall("c", p(0, 0), p(4, 0), 0.2, { curve: p(2, 2) })]);
    const poly = out.get("c")![0];
    expect(poly).toHaveLength(26); // 2 cap + 11 left + 2 cap + 11 right
    expect(shape([poly.slice(0, 2)])).toEqual(exp([[[11 * k, -12 * k], [-11 * k, 12 * k]]]));
    expect(shape([poly.slice(13, 15)])).toEqual(exp([[[4 + 11 * k, 12 * k], [4 - 11 * k, -12 * k]]]));
  });

  it("joins a curved wall to a straight one along the curve's end direction", () => {
    const y = (0.1 * (11 - Math.sqrt(265))) / 12;
    const out = wallOutlines([
      wall("c", p(0, 0), p(4, 0), 0.2, { curve: p(2, 2) }),
      wall("v", p(0, 0), p(0, -3)),
    ]);
    expect(shape([out.get("c")![0].slice(0, 2)])).toEqual(exp([[[0.1, y], [-0.1, -y]]]));
    expect(shape(out.get("v"))).toEqual(exp([[[-0.1, -y], [0.1, y], [0.1, -3], [-0.1, -3]]]));
  });

  it("skips zero-length walls without throwing", () => {
    const out = wallOutlines([wall("z", p(1, 1), p(1, 1)), wall("w", p(0, 0), p(4, 0))]);
    expect(out.has("z")).toBe(false);
    expect(shape(out.get("w"))).toEqual(exp([[[0, -0.1], [0, 0.1], [4, 0.1], [4, -0.1]]]));
  });
});
