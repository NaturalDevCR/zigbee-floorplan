import { describe, expect, it } from "vitest";
import {
  bboxOf,
  distToSegment,
  pointInPolygon,
  polygonArea,
  projectOnSegment,
  roomLabelAnchor,
  segIntersect,
  segIntersectPoint,
  wallSegmentsExcludingOpenings,
} from "../src/geometry";

const p = (x: number, y: number) => ({ x, y });

describe("segIntersect", () => {
  it("detects proper crossings", () => {
    expect(segIntersect(p(0, 0), p(2, 2), p(0, 2), p(2, 0))).toBe(true);
  });
  it("rejects parallel and disjoint segments", () => {
    expect(segIntersect(p(0, 0), p(2, 0), p(0, 1), p(2, 1))).toBe(false);
    expect(segIntersect(p(0, 0), p(1, 1), p(2, 0), p(3, -1))).toBe(false);
  });
  it("counts touching endpoints as intersecting", () => {
    expect(segIntersect(p(0, 0), p(1, 0), p(1, 0), p(1, 1))).toBe(true);
  });
  it("handles collinear overlap", () => {
    expect(segIntersect(p(0, 0), p(2, 0), p(1, 0), p(3, 0))).toBe(true);
    expect(segIntersect(p(0, 0), p(1, 0), p(2, 0), p(3, 0))).toBe(false);
  });
});

describe("segIntersectPoint", () => {
  it("returns the crossing point", () => {
    const hit = segIntersectPoint(p(0, 0), p(2, 2), p(0, 2), p(2, 0));
    expect(hit).toEqual({ x: 1, y: 1, t: 0.5, u: 0.5 });
  });
  it("returns null when parallel", () => {
    expect(segIntersectPoint(p(0, 0), p(1, 0), p(0, 1), p(1, 1))).toBeNull();
  });
});

describe("polygons", () => {
  const concave = [p(0, 0), p(4, 0), p(4, 4), p(2, 2), p(0, 4)];
  it("point in concave polygon", () => {
    expect(pointInPolygon(p(1, 1), concave)).toBe(true);
    expect(pointInPolygon(p(2, 3), concave)).toBe(false);
    expect(pointInPolygon(p(5, 1), concave)).toBe(false);
  });
  it("area is positive regardless of winding", () => {
    expect(polygonArea([p(0, 0), p(2, 0), p(2, 2), p(0, 2)])).toBe(4);
    expect(polygonArea([p(0, 0), p(0, 2), p(2, 2), p(2, 0)])).toBe(4);
  });
});

describe("segments", () => {
  it("distance and projection", () => {
    expect(distToSegment(p(1, 1), p(0, 0), p(2, 0))).toBe(1);
    expect(distToSegment(p(3, 0), p(0, 0), p(2, 0))).toBe(1);
    expect(projectOnSegment(p(1, 5), p(0, 0), p(2, 0))).toEqual({ x: 1, y: 0, t: 0.5 });
  });
  it("bbox", () => {
    expect(bboxOf([p(1, 2), p(-1, 5)])).toEqual({ minX: -1, minY: 2, maxX: 1, maxY: 5 });
    expect(bboxOf([])).toBeNull();
  });
});

describe("roomLabelAnchor", () => {
  const room = { id: "r1", name: "Kitchen", points: [p(0, 0), p(4, 0), p(4, 3), p(0, 3)] };

  it("uses labelPos when set and inside the polygon", () => {
    expect(roomLabelAnchor({ ...room, labelPos: p(2, 1) }, 40)).toEqual(p(2, 1));
  });

  it("falls back to 10px/18px in from the top-left corner when labelPos is absent", () => {
    expect(roomLabelAnchor(room, 40)).toEqual(p(0.25, 0.45));
  });

  it("falls back to the centroid when a stored labelPos is outside the polygon", () => {
    expect(roomLabelAnchor({ ...room, labelPos: p(100, 100) }, 40)).toEqual(p(2, 1.5));
  });

  it("applies the offset to both the room and a stored labelPos", () => {
    expect(roomLabelAnchor({ ...room, labelPos: p(2, 1) }, 40, p(10, 20))).toEqual(p(12, 21));
  });
});

describe("wallSegmentsExcludingOpenings", () => {
  const wall = { id: "w1", a: p(0, 0), b: p(10, 0), thickness: 0.1, material: "drywall" as const };

  it("returns the whole wall when there are no openings", () => {
    expect(wallSegmentsExcludingOpenings(wall)).toEqual([{ a: p(0, 0), b: p(10, 0) }]);
  });

  it("splits the wall into two segments around a single opening", () => {
    const withOpening = { ...wall, openings: [{ id: "o1", offset: 0.5, width: 2, material: "wood" as const, swing: "right" as const }] };
    const segs = wallSegmentsExcludingOpenings(withOpening);
    expect(segs).toEqual([
      { a: p(0, 0), b: p(4, 0) },
      { a: p(6, 0), b: p(10, 0) },
    ]);
  });

  it("handles an opening flush against one end (no segment on that side)", () => {
    const withOpening = { ...wall, openings: [{ id: "o1", offset: 0.1, width: 2, material: "wood" as const, swing: "right" as const }] };
    const segs = wallSegmentsExcludingOpenings(withOpening);
    expect(segs).toEqual([{ a: p(2, 0), b: p(10, 0) }]);
  });

  it("handles multiple openings in any input order", () => {
    const withOpenings = {
      ...wall,
      openings: [
        { id: "o2", offset: 0.8, width: 1, material: "wood" as const, swing: "right" as const },
        { id: "o1", offset: 0.2, width: 1, material: "wood" as const, swing: "right" as const },
      ],
    };
    const round = (pt: { x: number; y: number }) => p(Math.round(pt.x * 1e9) / 1e9, Math.round(pt.y * 1e9) / 1e9);
    const segs = wallSegmentsExcludingOpenings(withOpenings).map((s) => ({ a: round(s.a), b: round(s.b) }));
    expect(segs).toEqual([
      { a: p(0, 0), b: p(1.5, 0) },
      { a: p(2.5, 0), b: p(7.5, 0) },
      { a: p(8.5, 0), b: p(10, 0) },
    ]);
  });
});
