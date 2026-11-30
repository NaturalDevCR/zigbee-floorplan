import { describe, expect, it } from "vitest";
import { resolveCrop } from "../src/canvas/tools";

describe("resolveCrop", () => {
  it("keeps a rect that is inside the image", () => {
    expect(resolveCrop({ x: 10, y: 20, w: 300, h: 200 }, 1000, 800)).toEqual({ x: 10, y: 20, w: 300, h: 200 });
  });

  it("returns undefined (no crop) for a full-image rect", () => {
    expect(resolveCrop({ x: 0, y: 0, w: 1000, h: 800 }, 1000, 800)).toBeUndefined();
    expect(resolveCrop({ x: 0.2, y: -0.3, w: 999.9, h: 800.2 }, 1000, 800)).toBeUndefined();
  });

  it("returns undefined when a rect larger than the image clamps to the full image", () => {
    expect(resolveCrop({ x: -50, y: -50, w: 2000, h: 2000 }, 1000, 800)).toBeUndefined();
  });

  it("clamps a rect that sticks out of the image", () => {
    expect(resolveCrop({ x: -10, y: 700, w: 300, h: 200 }, 1000, 800)).toEqual({ x: 0, y: 700, w: 290, h: 100 });
  });

  it("returns null for a rect entirely outside the image", () => {
    expect(resolveCrop({ x: 1200, y: 20, w: 300, h: 200 }, 1000, 800)).toBeNull();
  });

  it("returns null for a non-finite rect", () => {
    expect(resolveCrop({ x: NaN, y: 20, w: 300, h: 200 }, 1000, 800)).toBeNull();
  });
});
