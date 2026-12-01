import { describe, expect, it } from "vitest";
import { pointInPolygon, polygonArea } from "../src/geometry";
import type { Pt, Room, Wall } from "../src/types";
import { faceAt, facesWithoutRoom, floorFaces, interiorPoint, MIN_FACE_AREA, wallFaces } from "../src/wall-faces";

const p = (x: number, y: number): Pt => ({ x, y });
let n = 0;
const w = (a: Pt, b: Pt, extra: Partial<Wall> = {}): Wall => ({ id: `w${n++}`, a, b, thickness: 0.15, material: "brick", ...extra });
/** closed rectangle drawn as four walls */
const rect = (x0: number, y0: number, x1: number, y1: number): Wall[] => [
  w(p(x0, y0), p(x1, y0)),
  w(p(x1, y0), p(x1, y1)),
  w(p(x1, y1), p(x0, y1)),
  w(p(x0, y1), p(x0, y0)),
];
const areas = (faces: Pt[][]) => faces.map((f) => Math.round(polygonArea(f) * 1e6) / 1e6).sort((a, b) => a - b);
const room = (points: Pt[]): Room => ({ id: `r${n++}`, name: "R", points });

describe("wallFaces", () => {
  it("finds the one face of a closed rectangle", () => {
    const faces = wallFaces(rect(0, 0, 4, 3));
    expect(areas(faces)).toEqual([12]);
    expect(faces[0]).toHaveLength(4);
  });

  it("finds two faces for two rooms sharing a wall", () => {
    const walls = [...rect(0, 0, 4, 3), w(p(4, 0), p(8, 0)), w(p(8, 0), p(8, 3)), w(p(8, 3), p(4, 3))];
    expect(areas(wallFaces(walls))).toEqual([12, 12]);
  });

  it("splits a room at a T-junction whose ends lie on the other walls", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0), p(4, 3))];
    const faces = wallFaces(walls);
    expect(areas(faces)).toEqual([12, 12]);
    // the T point sits on a straight edge: no extra collinear vertex
    for (const f of faces) expect(f).toHaveLength(4);
  });

  it("joins a wall end that stops within half the other wall's thickness", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0.05), p(4, 2.95))];
    expect(areas(wallFaces(walls))).toEqual([12, 12]);
  });

  it("ignores a wall end farther than half the other wall's thickness", () => {
    const walls = [...rect(0, 0, 8, 3), w(p(4, 0.2), p(4, 2.8))];
    expect(areas(wallFaces(walls))).toEqual([24]);
  });

  it("splits at crossing walls and prunes the stubs past the outline", () => {
    const walls = [...rect(0, 0, 4, 4), w(p(2, -1), p(2, 5)), w(p(-1, 2), p(5, 2))];
    expect(areas(wallFaces(walls))).toEqual([4, 4, 4, 4]);
  });

  it("finds nothing for an open chain", () => {
    expect(wallFaces([w(p(0, 3), p(0, 0)), w(p(0, 0), p(4, 0)), w(p(4, 0), p(4, 3))])).toEqual([]);
    expect(wallFaces([])).toEqual([]);
  });

  it("drops faces under the minimum area", () => {
    expect(MIN_FACE_AREA).toBe(0.25);
    const walls = [...rect(0, 0, 4, 3), ...rect(10, 10, 10.4, 10.4)];
    expect(areas(wallFaces(walls))).toEqual([12]);
  });

  it("keeps separate buildings' rooms and drops each outer face", () => {
    expect(areas(wallFaces([...rect(0, 0, 4, 3), ...rect(10, 0, 13, 2)]))).toEqual([6, 12]);
  });

  it("follows a curved wall's flattened polyline", () => {
    const walls = rect(0, 0, 4, 3);
    walls[0] = { ...walls[0], curve: p(2, -2) };
    const faces = wallFaces(walls);
    expect(faces).toHaveLength(1);
    // 12 m² rectangle + trapezoid-rule area of the 12-step flattened bulge (exact parabola: 8/3)
    expect(polygonArea(faces[0])).toBeCloseTo(12 + 143 / 54, 9);
  });
});

describe("floorFaces", () => {
  it("memoizes on the walls array identity", () => {
    const walls = rect(0, 0, 4, 3);
    const first = floorFaces(walls);
    expect(floorFaces(walls)).toBe(first);
    const copy = [...walls];
    expect(floorFaces(copy)).not.toBe(first);
    expect(areas(floorFaces(copy))).toEqual([12]);
  });
});

describe("interiorPoint", () => {
  it("is the center of a rectangle", () => {
    expect(interiorPoint([p(0, 0), p(4, 0), p(4, 2), p(0, 2)])).toEqual(p(2, 1));
  });

  it("lands inside an L shape", () => {
    const l = [p(0, 0), p(4, 0), p(4, 1), p(1, 1), p(1, 4), p(0, 4)];
    expect(pointInPolygon(interiorPoint(l), l)).toBe(true);
  });

  it("lands inside a U shape whose vertex average is outside", () => {
    const u = [p(0, 0), p(1, 0), p(1, 3), p(3, 3), p(3, 0), p(4, 0), p(4, 4), p(0, 4)];
    expect(pointInPolygon(interiorPoint(u), u)).toBe(true);
  });
});

describe("facesWithoutRoom", () => {
  const faces = wallFaces([...rect(0, 0, 4, 3), w(p(4, 0), p(8, 0)), w(p(8, 0), p(8, 3)), w(p(8, 3), p(4, 3))]);

  it("keeps every face when there are no rooms", () => {
    expect(facesWithoutRoom(faces, [])).toBe(faces);
  });

  it("drops a face a room already covers (area within 5%)", () => {
    const left = room([p(0, 0), p(4, 0), p(4, 3.1), p(0, 3.1)]); // 12.4 m², +3.3%
    const kept = facesWithoutRoom(faces, [left]);
    expect(areas(kept)).toEqual([12]);
    expect(pointInPolygon(p(6, 1.5), kept[0])).toBe(true);
  });

  it("keeps walled faces inside a larger room (e.g. a closet)", () => {
    const both = room([p(0, 0), p(8, 0), p(8, 3), p(0, 3)]);
    expect(areas(facesWithoutRoom(faces, [both]))).toEqual([12, 12]);
    const bedroom = room([p(-2, -2), p(10, -2), p(10, 5), p(-2, 5)]);
    expect(areas(facesWithoutRoom(faces, [bedroom]))).toEqual([12, 12]);
  });

  it("drops a face with a smaller room inside it", () => {
    const small = room([p(1, 1), p(2, 1), p(2, 2), p(1, 2)]);
    expect(areas(facesWithoutRoom(faces, [small]))).toEqual([12]);
    expect(pointInPolygon(p(6, 1.5), facesWithoutRoom(faces, [small])[0])).toBe(true);
  });

  it("drops a face a room straddles without containing its interior point", () => {
    const edge = room([p(3.5, 0.5), p(4.5, 0.5), p(4.5, 1), p(3.5, 1)]);
    expect(facesWithoutRoom(faces, [edge])).toEqual([]);
  });

  it("keeps a face next to a room that only shares a wall", () => {
    const left = room([p(0, 0), p(4, 0), p(4, 3), p(0, 3)]);
    const kept = facesWithoutRoom(faces, [left]);
    expect(areas(kept)).toEqual([12]);
    expect(pointInPolygon(p(6, 1.5), kept[0])).toBe(true);
  });

  it("memoizes on the faces and rooms arrays", () => {
    const rooms = [room([p(0, 0), p(4, 0), p(4, 3), p(0, 3)])];
    const first = facesWithoutRoom(faces, rooms);
    expect(facesWithoutRoom(faces, rooms)).toBe(first);
    const again = facesWithoutRoom(faces, [...rooms]);
    expect(again).not.toBe(first);
    expect(areas(again)).toEqual(areas(first));
  });

  it("keeps a face when a same-size room is elsewhere", () => {
    const away = room([p(20, 0), p(24, 0), p(24, 3), p(20, 3)]);
    expect(areas(facesWithoutRoom(faces, [away]))).toEqual([12, 12]);
  });
});

describe("faceAt", () => {
  it("returns the smallest face under the point, or null", () => {
    const faces = [...wallFaces(rect(0, 0, 10, 10)), ...wallFaces(rect(2, 2, 4, 4))];
    expect(polygonArea(faceAt(faces, p(3, 3))!)).toBeCloseTo(4);
    expect(polygonArea(faceAt(faces, p(8, 8))!)).toBeCloseTo(100);
    expect(faceAt(faces, p(20, 20))).toBeNull();
  });
});
