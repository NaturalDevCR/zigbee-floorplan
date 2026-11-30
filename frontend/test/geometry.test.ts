import { describe, expect, it } from "vitest";
import {
  bboxOf,
  clampWallHeight,
  controlFromMidpoint,
  curveMidpoint,
  distToSegment,
  doorOpenSide,
  doorSymbol,
  flattenEdge,
  halfWallAxis,
  halfWallHeight,
  pointInPolygon,
  polygonArea,
  polylineLength,
  projectOnSegment,
  remapControl,
  roomLabelAnchor,
  roomPolyline,
  segIntersect,
  segIntersectPoint,
  sideArrow,
  wallPolyline,
  wallHeightLabel,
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

/** Center of an SVG elliptical arc with rx = ry = r (SVG 1.1 implementation notes, F.6.5). */
function arcCenter(from: { x: number; y: number }, to: { x: number; y: number }, r: number, largeArc: 0 | 1, sweep: 0 | 1) {
  const mx = (from.x - to.x) / 2;
  const my = (from.y - to.y) / 2;
  const k2 = Math.max(0, (r * r - mx * mx - my * my) / (mx * mx + my * my));
  const k = (largeArc === sweep ? -1 : 1) * Math.sqrt(k2);
  const cx = k * my;
  const cy = -k * mx;
  return p(cx + (from.x + to.x) / 2, cy + (from.y + to.y) / 2);
}

describe("doorSymbol", () => {
  const door = (swing: "left" | "right" | "none") => ({ id: "o", offset: 0.5, width: 1, material: "wood" as const, swing });
  const walls = [
    { id: "h", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" as const },
    { id: "v", a: p(1, 5), b: p(1, 1), thickness: 0.1, material: "drywall" as const },
    { id: "d", a: p(0, 0), b: p(3, 4), thickness: 0.1, material: "drywall" as const },
  ];

  it("spans the opening between its two jambs", () => {
    const s = doorSymbol(walls[0], door("none"))!;
    expect(s.jambs[0].x).toBeCloseTo(1.5);
    expect(s.jambs[1].x).toBeCloseTo(2.5);
    expect(s.swing).toBeNull();
  });

  for (const wall of walls) {
    for (const swing of ["left", "right"] as const) {
      it(`draws a quarter-circle swing centered on the hinge (${wall.id}, ${swing})`, () => {
        const s = doorSymbol(wall, door(swing))!.swing!;
        const r = 1;
        const leaf = { x: s.leafEnd.x - s.hinge.x, y: s.leafEnd.y - s.hinge.y };
        const closed = { x: s.arcStart.x - s.hinge.x, y: s.arcStart.y - s.hinge.y };
        // leaf has the opening's width and stands perpendicular to the wall
        expect(Math.hypot(leaf.x, leaf.y)).toBeCloseTo(r);
        expect(Math.hypot(closed.x, closed.y)).toBeCloseTo(r);
        expect(leaf.x * closed.x + leaf.y * closed.y).toBeCloseTo(0);
        expect(s.radius).toBeCloseTo(r);
        // the SVG arc (large-arc 0 + sweep flag) is centered on the hinge, not its mirror
        const c = arcCenter(s.arcStart, s.leafEnd, s.radius, 0, s.sweep);
        expect(c.x).toBeCloseTo(s.hinge.x);
        expect(c.y).toBeCloseTo(s.hinge.y);
      });
    }

    it(`swings both hands into the same side of the wall (${wall.id})`, () => {
      const l = doorSymbol(wall, door("left"))!.swing!;
      const r = doorSymbol(wall, door("right"))!.swing!;
      const dir = { x: wall.b.x - wall.a.x, y: wall.b.y - wall.a.y };
      const side = (pt: { x: number; y: number }) => Math.sign(dir.x * (pt.y - wall.a.y) - dir.y * (pt.x - wall.a.x));
      expect(side(l.leafEnd)).toBe(side(r.leafEnd));
      expect(side(l.leafEnd)).not.toBe(0);
      expect(l.hinge).not.toEqual(r.hinge);
    });
  }
});

describe("curves", () => {
  it("flattenEdge is just the endpoints for a straight edge", () => {
    expect(flattenEdge(p(0, 0), p(2, 0), undefined)).toEqual([p(0, 0), p(2, 0)]);
    expect(flattenEdge(p(0, 0), p(2, 0), null)).toEqual([p(0, 0), p(2, 0)]);
  });

  it("flattenEdge samples a quadratic Bézier including both ends", () => {
    const pts = flattenEdge(p(0, 0), p(2, 0), p(1, 2), 4);
    expect(pts).toHaveLength(5);
    expect(pts[0]).toEqual(p(0, 0));
    expect(pts[4]).toEqual(p(2, 0));
    expect(pts[2]).toEqual(p(1, 1));
  });

  it("curveMidpoint and controlFromMidpoint are inverses", () => {
    const a = p(0, 0);
    const b = p(4, 0);
    const c = p(2, 3);
    const m = curveMidpoint(a, b, c);
    expect(m).toEqual(p(2, 1.5));
    expect(controlFromMidpoint(a, b, m)).toEqual(c);
  });

  it("roomPolyline equals points when nothing is curved", () => {
    const room = { id: "r", name: "", points: [p(0, 0), p(2, 0), p(2, 2), p(0, 2)] };
    expect(roomPolyline(room)).toBe(room.points);
    expect(roomPolyline({ ...room, curves: [null, null, null, null] })).toBe(room.points);
  });

  it("roomPolyline area follows an outward-bowed edge", () => {
    // 2x2 square, bottom edge (0,0)->(2,0) bowed down with control (1,-2):
    // parabolic segment area = 2/3 * triangle(a, control, b) = 2/3 * 2 = 4/3
    const room = { id: "r", name: "", points: [p(0, 0), p(2, 0), p(2, 2), p(0, 2)], curves: [p(1, -2), null, null, null] };
    expect(polygonArea(roomPolyline(room))).toBeCloseTo(4 + 4 / 3, 1);
  });

  it("polylineLength sums segment lengths", () => {
    expect(polylineLength([p(0, 0)])).toBe(0);
    expect(polylineLength([p(0, 0), p(3, 0), p(3, 4)])).toBe(7);
    const arc = { id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" as const, curve: p(2, 2) };
    expect(polylineLength(wallPolyline(arc))).toBeGreaterThan(4.5);
  });

  it("wallPolyline is [a, b] for a straight wall", () => {
    const w = { id: "w", a: p(0, 0), b: p(3, 0), thickness: 0.1, material: "drywall" as const };
    expect(wallPolyline(w)).toEqual([p(0, 0), p(3, 0)]);
    expect(wallPolyline({ ...w, curve: p(1.5, 1) })).toHaveLength(13);
  });
});

describe("remapControl", () => {
  it("returns the same point when the chord is unchanged", () => {
    const c = p(2, 2);
    expect(remapControl(c, p(0, 0), p(4, 0), p(0, 0), p(4, 0))).toBe(c);
  });

  it("scales the bow with the chord", () => {
    expect(remapControl(p(2, 2), p(0, 0), p(4, 0), p(0, 0), p(8, 0))).toEqual(p(4, 4));
  });

  it("rotates the bow with the chord", () => {
    expect(remapControl(p(2, 2), p(0, 0), p(4, 0), p(0, 0), p(0, 4))).toEqual(p(-2, 2));
  });

  it("translates with the chord", () => {
    expect(remapControl(p(2, 2), p(0, 0), p(4, 0), p(1, 3), p(5, 3))).toEqual(p(3, 5));
  });

  it("is undefined for a collapsed chord", () => {
    expect(remapControl(p(2, 2), p(0, 0), p(4, 0), p(1, 1), p(1, 1))).toBeUndefined();
  });
});

describe("wall height helpers", () => {
  const w = (height?: number) => ({
    id: "w", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "brick" as const, ...(height === undefined ? {} : { height }),
  });
  const floor = { height: 2.7 };

  it("clampWallHeight clamps to [0.1, 20] and drops full-height or non-numeric values", () => {
    expect(clampWallHeight(1.2, 2.7)).toBe(1.2);
    expect(clampWallHeight(0.01, 2.7)).toBe(0.1);
    expect(clampWallHeight(-5, 2.7)).toBe(0.1);
    expect(clampWallHeight(2.7, 2.7)).toBeUndefined();
    expect(clampWallHeight(3, 2.7)).toBeUndefined();
    expect(clampWallHeight(50, 30)).toBe(20);
    expect(clampWallHeight(50, Infinity)).toBe(20);
    for (const bad of ["1", null, undefined, true, {}, NaN, Infinity, -Infinity]) {
      expect(clampWallHeight(bad, 2.7)).toBeUndefined();
    }
  });

  it("halfWallHeight is null for a full wall and for one as tall as the floor", () => {
    expect(halfWallHeight(w(), floor)).toBeNull();
    expect(halfWallHeight(w(2.7), floor)).toBeNull();
    expect(halfWallHeight(w(3), floor)).toBeNull();
    expect(halfWallHeight(w(1), floor)).toBe(1);
  });

  it("wallHeightLabel formats half walls and skips full ones", () => {
    expect(wallHeightLabel(w(1), floor)).toBe("h 1.0 m");
    expect(wallHeightLabel(w(1.1), floor)).toBe("h 1.1 m");
    expect(wallHeightLabel(w(0.85), floor)).toBe("h 0.85 m");
    expect(wallHeightLabel(w(1.234), floor)).toBe("h 1.23 m");
    expect(wallHeightLabel(w(), floor)).toBeNull();
    expect(wallHeightLabel(w(2.7), floor)).toBeNull();
  });
});

describe("door opening side", () => {
  const wall = { id: "h", a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" as const };
  const door = (swing: "left" | "right" | "none", flip?: boolean) => ({
    id: "o", offset: 0.5, width: 1, material: "wood" as const, swing, ...(flip === undefined ? {} : { flip }),
  });

  it("flip mirrors the leaf across the wall line, keeping hinge and closed jamb", () => {
    for (const swing of ["left", "right"] as const) {
      const a = doorSymbol(wall, door(swing))!.swing!;
      const b = doorSymbol(wall, door(swing, true))!.swing!;
      expect(b.hinge).toEqual(a.hinge);
      expect(b.arcStart).toEqual(a.arcStart);
      expect(b.leafEnd.x).toBeCloseTo(a.leafEnd.x);
      expect(b.leafEnd.y).toBeCloseTo(-a.leafEnd.y);
      expect(b.sweep).not.toBe(a.sweep);
      // the flipped arc is still a quarter circle around the hinge
      const c = arcCenter(b.arcStart, b.leafEnd, b.radius, 0, b.sweep);
      expect(c.x).toBeCloseTo(b.hinge.x);
      expect(c.y).toBeCloseTo(b.hinge.y);
    }
  });

  it("flip: false draws exactly like no flip", () => {
    expect(doorSymbol(wall, door("right", false))).toEqual(doorSymbol(wall, door("right")));
  });

  it("doorOpenSide points to the leaf's side, and is null without a leaf", () => {
    expect(doorOpenSide(wall, door("right"))).toEqual({ x: -0, y: 1 });
    expect(doorOpenSide(wall, door("right", true))).toEqual({ x: 0, y: -1 });
    expect(doorOpenSide(wall, door("none"))).toBeNull();
    const s = doorSymbol(wall, door("left", true))!.swing!;
    const side = doorOpenSide(wall, door("left", true))!;
    expect(Math.sign(s.leafEnd.y - s.hinge.y)).toBe(Math.sign(side.y));
  });

  it("sideArrow picks the nearest of eight screen directions", () => {
    expect(sideArrow(p(1, 0))).toBe("→");
    expect(sideArrow(p(0, 1))).toBe("↓");
    expect(sideArrow(p(-0, 1))).toBe("↓");
    expect(sideArrow(p(0, -1))).toBe("↑");
    expect(sideArrow(p(-1, 0))).toBe("←");
    expect(sideArrow(p(-1, -0))).toBe("←");
    expect(sideArrow(p(1, 1))).toBe("↘");
    expect(sideArrow(p(-1, -1))).toBe("↖");
    expect(sideArrow(p(0.6, -0.8))).toBe("↗");
  });
});

describe("halfWallAxis", () => {
  const base = { id: "w", a: p(0, 0), b: p(10, 0), thickness: 0.1, material: "brick" as const, height: 1 };

  it("is the whole centerline for a plain wall", () => {
    expect(halfWallAxis(base)).toEqual([[p(0, 0), p(10, 0)]]);
  });

  it("skips door spans", () => {
    const withDoor = { ...base, openings: [{ id: "o", offset: 0.5, width: 2, material: "wood" as const, swing: "right" as const }] };
    expect(halfWallAxis(withDoor)).toEqual([[p(0, 0), p(4, 0)], [p(6, 0), p(10, 0)]]);
  });

  it("follows a curved wall's flattened polyline", () => {
    const curved = { ...base, curve: p(5, 4) };
    const [axis] = halfWallAxis(curved);
    expect(axis).toEqual(wallPolyline(curved));
    expect(axis.length).toBeGreaterThan(2);
  });
});
