import { describe, expect, it } from "vitest";
import {
  clampTextSize,
  cleanLabelText,
  DEFAULT_TEXT_SIZE,
  MAX_TEXT_LENGTH,
  textLabelAt,
  textLabelCorners,
  textLabelShown,
  textLabelWidth,
  wrapLabelRotation,
} from "../src/text-labels";
import type { Pt, TextLabel } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const label = (over: Partial<TextLabel> = {}): TextLabel => ({
  id: "t1",
  text: "abcd",
  x: 2,
  y: 3,
  size: 0.5,
  rotation: 0,
  ...over,
});

function expectPts(actual: Pt[], expected: Pt[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((pt, i) => {
    expect(pt.x).toBeCloseTo(expected[i].x, 9);
    expect(pt.y).toBeCloseTo(expected[i].y, 9);
  });
}

describe("text label sanitizing", () => {
  it("trims text and caps it at 200 code points", () => {
    expect(cleanLabelText("  Hall  ")).toBe("Hall");
    expect(cleanLabelText("   ")).toBe("");
    expect(cleanLabelText("x".repeat(300))).toHaveLength(MAX_TEXT_LENGTH);
    const emoji = cleanLabelText("😀".repeat(250));
    expect([...emoji]).toHaveLength(MAX_TEXT_LENGTH);
    expect(emoji).toBe("😀".repeat(MAX_TEXT_LENGTH));
  });

  it("clamps size to [0.05, 5] and falls back to the default for non-finite values", () => {
    expect(clampTextSize(0.01)).toBe(0.05);
    expect(clampTextSize(99)).toBe(5);
    expect(clampTextSize(0.4)).toBe(0.4);
    expect(clampTextSize(NaN)).toBe(DEFAULT_TEXT_SIZE);
    expect(clampTextSize(Infinity)).toBe(DEFAULT_TEXT_SIZE);
  });

  it("wraps rotation to [0, 360)", () => {
    expect(wrapLabelRotation(-90)).toBe(270);
    expect(wrapLabelRotation(725)).toBe(5);
    expect(wrapLabelRotation(360)).toBe(0);
    expect(wrapLabelRotation(NaN)).toBe(0);
  });
});

describe("text label geometry", () => {
  it("approximates width as 0.6 × size per character", () => {
    expect(textLabelWidth({ text: "abcd", size: 0.5 })).toBeCloseTo(1.2, 9);
    expect(textLabelWidth({ text: "😀", size: 1 })).toBeCloseTo(0.6, 9);
  });

  it("returns the unrotated box centered on the label", () => {
    expectPts(textLabelCorners(label()), [p(1.4, 2.75), p(2.6, 2.75), p(2.6, 3.25), p(1.4, 3.25)]);
  });

  it("rotates the box clockwise around the label's center", () => {
    expectPts(textLabelCorners(label({ rotation: 90 })), [p(2.25, 2.4), p(2.25, 3.6), p(1.75, 3.6), p(1.75, 2.4)]);
  });

  it("hides labels shorter than 5 px on screen", () => {
    expect(textLabelShown(label(), 10)).toBe(true);
    expect(textLabelShown(label(), 9.99)).toBe(false);
  });
});

describe("textLabelAt", () => {
  const SCALE = 50;

  it("hits inside the rotated box only", () => {
    const l = label({ x: 0, y: 0, rotation: 90 });
    expect(textLabelAt([l], p(0, 0.5), SCALE)).toBe("t1");
    // inside the unrotated box, outside the rotated one
    expect(textLabelAt([l], p(0.5, 0), SCALE)).toBeNull();
  });

  it("allows a few screen pixels of slack around the box", () => {
    const l = label({ x: 0, y: 0 });
    expect(textLabelAt([l], p(0.64, 0), SCALE)).toBe("t1");
    expect(textLabelAt([l], p(0.7, 0), SCALE)).toBeNull();
  });

  it("returns the topmost (last drawn) label", () => {
    const a = label({ id: "a", x: 0, y: 0 });
    const b = label({ id: "b", x: 0.2, y: 0 });
    expect(textLabelAt([a, b], p(0.1, 0), SCALE)).toBe("b");
  });

  it("skips labels too small to be drawn", () => {
    expect(textLabelAt([label({ x: 0, y: 0 })], p(0, 0), 5)).toBeNull();
  });
});
