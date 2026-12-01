import { add, bboxCenter, bboxOf, clampWallHeight, dist, remapControl, roomPolyline, unionBBox, wallPolyline, type BBox } from "../geometry";
import { ITEM_CATALOG, isItemType, itemCorners } from "../items";
import { isMaterialId } from "../materials";
import { pruneSkylights } from "../roof";
import {
  clampTextSize,
  cleanLabelText,
  DEFAULT_TEXT_SIZE,
  MAX_LABELS_PER_FLOOR,
  textLabelCorners,
  wrapLabelRotation,
} from "../text-labels";
import { DEFAULT_RF } from "../rf/model";
import type {
  Building,
  Floor,
  FloorBackground,
  Item,
  ItemType,
  MaterialId,
  Opening,
  Placement,
  Project,
  Pt,
  RfSettings,
  Roof,
  RoofOpening,
  Room,
  TextLabel,
  Wall,
} from "../types";

export const DEFAULT_FLOOR_HEIGHT = 2.7;
export const DEFAULT_WALL_THICKNESS = 0.15;
const SAME_POINT = 1e-6;
export const DEFAULT_DOOR_WIDTH = 0.9;
/** meters; narrower openings are rejected */
export const MIN_OPENING_WIDTH = 0.2;
/** meters; shorter lengths typed into the inspector are ignored */
export const MIN_WALL_LENGTH = 0.01;
const MAX_OPENINGS_PER_WALL = 64;
/** meters; cap on furniture width/depth when loading */
const MAX_ITEM_SIZE = 100;

/** Selection ids of placed devices carry this prefix before the ieee address. */
export const DEVICE_PREFIX = "dev:";

/** True when an opening of `width` at `offset` (both in the wall's 0..1 parametrization,
 * `width` converted via `wallLength`) would overlap any opening already in `existing`. */
function overlapsOpening(offset: number, width: number, wallLength: number, existing: Opening[]): boolean {
  if (wallLength <= 0) return true;
  const halfT = width / 2 / wallLength;
  const lo = offset - halfT;
  const hi = offset + halfT;
  return existing.some((o) => {
    const oHalfT = o.width / 2 / wallLength;
    return lo < o.offset + oHalfT && hi > o.offset - oHalfT;
  });
}

/** True when an opening fits on a wall of `wallLength` without overhanging either end. */
function fitsWall(offset: number, width: number, wallLength: number): boolean {
  if (width + 0.1 > wallLength) return false;
  const halfT = width / 2 / wallLength;
  return offset - halfT >= -1e-9 && offset + halfT <= 1 + 1e-9;
}

/**
 * Openings of `prev` re-fitted to the geometry of `next`: each door keeps its distance in
 * meters from the end that stayed put (from the midpoint when both moved), then doors are
 * packed so none overlaps or overhangs. Doors that no longer fit are dropped.
 */
export function refitOpenings(prev: Wall, next: Wall): Opening[] | undefined {
  const openings = prev.openings;
  if (!openings) return undefined;
  const oldLength = dist(prev.a, prev.b);
  const length = dist(next.a, next.b);
  if (Math.abs(oldLength - length) < SAME_POINT) return openings;
  const aMoved = dist(prev.a, next.a) > SAME_POINT;
  const bMoved = dist(prev.b, next.b) > SAME_POINT;
  const k = oldLength / length;
  const remap = (t: number) =>
    aMoved && !bMoved ? 1 - (1 - t) * k : bMoved && !aMoved ? t * k : 0.5 + (t - 0.5) * k;
  const slots = openings
    .filter((o) => o.width + 0.1 <= length)
    .map((o) => ({ o, t: remap(o.offset), half: o.width / 2 / length }))
    .sort((x, y) => x.t - y.t);
  let hi = 0;
  for (const s of slots) {
    s.t = Math.min(Math.max(s.t, hi + s.half), 1 - s.half);
    hi = s.t + s.half;
  }
  let lo = 1;
  for (let i = slots.length - 1; i >= 0; i--) {
    slots[i].t = Math.min(slots[i].t, lo - slots[i].half);
    lo = slots[i].t - slots[i].half;
  }
  const fitted = new Map<Opening, number>();
  hi = 0;
  for (const s of slots) {
    if (s.t - s.half < hi - 1e-9 || !fitsWall(s.t, s.o.width, length)) continue;
    fitted.set(s.o, s.t);
    hi = s.t + s.half;
  }
  const kept = openings.filter((o) => fitted.has(o)).map((o) => ({ ...o, offset: fitted.get(o)! }));
  return kept.length ? kept : undefined;
}

/** `w` with new endpoints and its openings re-fitted to them. */
function reshapeWall(w: Wall, a: Pt, b: Pt): Wall {
  const { openings: _drop, curve: _curve, ...rest } = w;
  const curve = w.curve && remapControl(w.curve, w.a, w.b, a, b);
  const next: Wall = curve ? { ...rest, a, b, curve } : { ...rest, a, b };
  const openings = refitOpenings(w, next);
  return openings ? { ...next, openings } : next;
}

/** Random 12-hex id. Works outside secure contexts (plain-http HA). */
export function newId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createProject(): Project {
  return { version: 1, buildings: [], floors: [], placements: {}, settings: cloneSettings(DEFAULT_RF) };
}

export const BUILDING_COLORS = ["#7c3aed", "#0284c7", "#0d9488", "#d97706", "#db2777", "#4f46e5", "#65a30d", "#dc2626"];
const BUILDING_GAP = 5;

function cloneSettings(s: RfSettings): RfSettings {
  return { ...s, defaultTx: { ...s.defaultTx }, materials: { ...s.materials } };
}

const sortFloors = (floors: Floor[]) => [...floors].sort((a, b) => a.level - b.level);

function mapFloor(p: Project, floorId: string, fn: (f: Floor) => Floor): Project {
  return { ...p, floors: p.floors.map((f) => (f.id === floorId ? fn(f) : f)) };
}

export function getFloor(p: Project, floorId: string | null | undefined): Floor | undefined {
  return p.floors.find((f) => f.id === floorId);
}

export function getBuilding(p: Project, buildingId: string | null | undefined): Building | undefined {
  return p.buildings.find((b) => b.id === buildingId);
}

/** Floors of one building, lowest level first. */
export function floorsOf(p: Project, buildingId: string | null | undefined): Floor[] {
  return p.floors.filter((f) => f.buildingId === buildingId);
}

/** Bounding box of a floor's geometry, furniture and devices, in the floor's local coordinates. */
export function floorExtent(p: Project, floor: Floor) {
  return bboxOf([
    ...floor.walls.flatMap(wallPolyline),
    ...floor.rooms.flatMap(roomPolyline),
    ...(floor.items ?? []).flatMap(itemCorners),
    ...(floor.labels ?? []).flatMap(textLabelCorners),
    ...Object.values(p.placements).filter((pl) => pl.floorId === floor.id),
  ]);
}

/** Footprint of a building in its local coordinates (union of its floors). */
export function buildingExtent(p: Project, buildingId: string) {
  let box: ReturnType<typeof bboxOf> = null;
  for (const f of floorsOf(p, buildingId)) box = unionBBox(box, floorExtent(p, f));
  return box;
}

/** Ids split into floor geometry (walls, rooms, items, text labels) and device ieees (prefix stripped). */
export function splitSelection(ids: string[]): { geom: string[]; devices: string[] } {
  const geom: string[] = [];
  const devices: string[] = [];
  for (const id of ids) {
    if (id.startsWith(DEVICE_PREFIX)) devices.push(id.slice(DEVICE_PREFIX.length));
    else geom.push(id);
  }
  return { geom, devices };
}

/** The ieees whose device is placed on `floorId`. */
function placedOn(p: Project, floorId: string, devices: string[]): string[] {
  return devices.filter((ieee) => p.placements[ieee]?.floorId === floorId);
}

/** Bounding box of the selected walls (curves included), rooms, items, text labels and the
 * selected devices placed on `floor`; null when none of `ids` is on the floor. */
export function selectionBounds(p: Project, floor: Floor, ids: string[]): BBox | null {
  const { geom, devices } = splitSelection(ids);
  const set = new Set(geom);
  return bboxOf([
    ...floor.walls.filter((w) => set.has(w.id)).flatMap(wallPolyline),
    ...floor.rooms.filter((r) => set.has(r.id)).flatMap(roomPolyline),
    ...(floor.items ?? []).filter((it) => set.has(it.id)).flatMap(itemCorners),
    ...(floor.labels ?? []).filter((l) => set.has(l.id)).flatMap((l) => textLabelCorners(l)), // plan 04
    ...placedOn(p, floor.id, devices).map((ieee) => p.placements[ieee]),
  ]);
}

/** True when rotating the selection changes something: any floor geometry, or two or more placed devices. */
export function rotatableSelection(p: Project, floor: Floor, ids: string[]): boolean {
  const { geom, devices } = splitSelection(ids);
  return selectionBounds(p, floor, geom) !== null || placedOn(p, floor.id, devices).length >= 2;
}

/** Floors shown in the site view at a level: one per visible building that has it. */
export function floorsAtLevel(p: Project, level: number): Floor[] {
  return p.buildings
    .filter((b) => b.visible)
    .map((b) => floorsOf(p, b.id).find((f) => f.level === level))
    .filter((f): f is Floor => !!f);
}

/** Distinct levels across visible buildings, ascending. */
export function siteLevels(p: Project): number[] {
  const visible = new Set(p.buildings.filter((b) => b.visible).map((b) => b.id));
  return [...new Set(p.floors.filter((f) => visible.has(f.buildingId)).map((f) => f.level))].sort((a, b) => a - b);
}

// ---------- buildings ----------

export function addBuilding(p: Project, name: string): { project: Project; buildingId: string } {
  // place new buildings to the right of the existing site so they don't overlap
  let right = 0;
  let top = 0;
  for (const b of p.buildings) {
    const box = buildingExtent(p, b.id);
    right = Math.max(right, b.x + (box ? box.maxX : 0) + BUILDING_GAP);
    top = Math.min(top, b.y + (box ? box.minY : 0));
  }
  const building: Building = {
    id: newId(),
    name,
    color: BUILDING_COLORS[p.buildings.length % BUILDING_COLORS.length],
    x: p.buildings.length ? round(right) : 0,
    y: p.buildings.length ? round(top) : 0,
    visible: true,
  };
  return { project: { ...p, buildings: [...p.buildings, building] }, buildingId: building.id };
}

export function updateBuilding(p: Project, buildingId: string, patch: Partial<Omit<Building, "id">>): Project {
  return { ...p, buildings: p.buildings.map((b) => (b.id === buildingId ? { ...b, ...patch } : b)) };
}

/** `f` without its ghost overlay reference. */
function clearGhost(f: Floor): Floor {
  const { ghostFloorId: _drop, ...rest } = f;
  return rest;
}

/** `floors` minus the `gone` ones, with ghost references to them cleared. */
function dropFloors(floors: Floor[], gone: Set<string>): Floor[] {
  return floors
    .filter((f) => !gone.has(f.id))
    .map((f) => (f.ghostFloorId && gone.has(f.ghostFloorId) ? clearGhost(f) : f));
}

/** Removes a building with its floors and the device placements on them. */
export function removeBuilding(p: Project, buildingId: string): Project {
  const gone = new Set(floorsOf(p, buildingId).map((f) => f.id));
  const placements = Object.fromEntries(Object.entries(p.placements).filter(([, pl]) => !gone.has(pl.floorId)));
  return {
    ...p,
    buildings: p.buildings.filter((b) => b.id !== buildingId),
    floors: dropFloors(p.floors, gone),
    placements,
  };
}

// ---------- floors ----------

export function addFloor(p: Project, name: string, buildingId: string): { project: Project; floorId: string } {
  const own = floorsOf(p, buildingId);
  const top = own[own.length - 1];
  const floor: Floor = {
    id: newId(),
    buildingId,
    name,
    level: top ? top.level + 1 : 0,
    elevation: top ? round(top.elevation + top.height) : 0,
    height: DEFAULT_FLOOR_HEIGHT,
    slab: "slab_concrete",
    walls: [],
    rooms: [],
  };
  return { project: { ...p, floors: sortFloors([...p.floors, floor]) }, floorId: floor.id };
}

export function updateFloor(p: Project, floorId: string, patch: Partial<Omit<Floor, "id">>): Project {
  const next = mapFloor(p, floorId, (f) => {
    const out = { ...f, ...patch };
    if (patch.height !== undefined && patch.height < f.height) {
      out.walls = out.walls.map((w) => {
        if (w.height === undefined || w.height < patch.height!) return w;
        const { height: _drop, ...rest } = w;
        return rest;
      });
    }
    return out;
  });
  return { ...next, floors: sortFloors(next.floors) };
}

export function setGhostFloor(p: Project, floorId: string, ghostFloorId: string | undefined): Project {
  return mapFloor(p, floorId, (f) => (ghostFloorId === undefined ? clearGhost(f) : { ...f, ghostFloorId }));
}

export function removeFloor(p: Project, floorId: string): Project {
  const placements = Object.fromEntries(
    Object.entries(p.placements).filter(([, pl]) => pl.floorId !== floorId),
  );
  return { ...p, floors: dropFloors(p.floors, new Set([floorId])), placements };
}

export function duplicateFloor(p: Project, floorId: string): { project: Project; floorId: string } {
  const src = getFloor(p, floorId);
  if (!src) return { project: p, floorId };
  const own = floorsOf(p, src.buildingId);
  const top = own[own.length - 1];
  const copy: Floor = {
    ...src,
    id: newId(),
    name: `${src.name} (2)`,
    level: top.level + 1,
    elevation: round(top.elevation + top.height),
    walls: src.walls.map((w) => ({
      ...w,
      id: newId(),
      ...(w.openings ? { openings: freshOpenings(w.openings) } : {}),
      ...(w.curve ? { curve: { ...w.curve } } : {}),
    })),
    rooms: src.rooms.map((r) => ({
      ...r,
      id: newId(),
      points: r.points.map((pt) => ({ ...pt })),
      ...(r.curves ? { curves: r.curves.map((c) => (c ? { ...c } : null)) } : {}),
      ...(r.roof
        ? {
            roof: {
              ...r.roof,
              ...(r.roof.openings
                ? { openings: r.roof.openings.map((o) => ({ id: newId(), points: o.points.map((pt) => ({ ...pt })) })) }
                : {}),
            },
          }
        : {}),
    })),
    ...(src.items ? { items: src.items.map((it) => ({ ...it, id: newId() })) } : {}),
    ...(src.labels ? { labels: src.labels.map((l) => ({ ...l, id: newId() })) } : {}),
  };
  return { project: { ...p, floors: sortFloors([...p.floors, copy]) }, floorId: copy.id };
}

export function setBackground(p: Project, floorId: string, bg: FloorBackground | undefined): Project {
  return mapFloor(p, floorId, (f) => {
    const next = { ...f };
    if (bg) next.background = bg;
    else delete next.background;
    return next;
  });
}

/** World position of the full image's top-left pixel (bg.x/y is the top-left of the cropped area). */
export function backgroundOrigin(bg: FloorBackground): Pt {
  return { x: bg.x - (bg.crop?.x ?? 0) * bg.scale, y: bg.y - (bg.crop?.y ?? 0) * bg.scale };
}

export function setBackgroundCrop(p: Project, floorId: string, crop: FloorBackground["crop"] | undefined): Project {
  return mapFloor(p, floorId, (f) => {
    if (!f.background) return f;
    const background = { ...f.background };
    const s = background.scale;
    const origin = backgroundOrigin(background);
    background.x = origin.x + (crop?.x ?? 0) * s;
    background.y = origin.y + (crop?.y ?? 0) * s;
    if (crop) background.crop = { ...crop };
    else delete background.crop;
    return { ...f, background };
  });
}

// ---------- walls & rooms ----------

export function addWalls(
  p: Project,
  floorId: string,
  walls: Omit<Wall, "id">[],
): { project: Project; ids: string[] } {
  const created = walls
    .filter((w) => dist(w.a, w.b) > SAME_POINT)
    .map((w) => ({ ...w, id: newId(), ...(w.openings ? { openings: freshOpenings(w.openings) } : {}) }));
  return {
    project: mapFloor(p, floorId, (f) => ({ ...f, walls: [...f.walls, ...created] })),
    ids: created.map((w) => w.id),
  };
}

export function updateWalls(
  p: Project,
  floorId: string,
  ids: string[],
  patch: Partial<Omit<Wall, "id">>,
): Project {
  const set = new Set(ids);
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => {
      if (!set.has(w.id)) return w;
      const merged = { ...w, ...patch };
      return patch.a || patch.b ? reshapeWall({ ...merged, a: w.a, b: w.b }, merged.a, merged.b) : merged;
    }),
  }));
}

/** Sets (number) or clears (undefined) the height of walls; a height at or above the floor's
 * height clears it (full wall). Returns `p` itself when no wall changes. */
export function setWallHeight(p: Project, floorId: string, ids: string[], height: number | undefined): Project {
  const floor = getFloor(p, floorId);
  if (!floor) return p;
  const h = clampWallHeight(height, floor.height);
  const set = new Set(ids);
  let changed = false;
  const walls = floor.walls.map((w) => {
    if (!set.has(w.id) || w.height === h) return w;
    changed = true;
    if (h === undefined) {
      const { height: _drop, ...rest } = w;
      return rest;
    }
    return { ...w, height: h };
  });
  return changed ? mapFloor(p, floorId, (f) => ({ ...f, walls })) : p;
}

const freshOpenings = (openings: Opening[]): Opening[] => openings.map((o) => ({ ...o, id: newId() }));

export function addOpening(
  p: Project,
  floorId: string,
  wallId: string,
  offset: number,
  patch: Partial<Omit<Opening, "id" | "offset">> = {},
): { project: Project; id: string | null } {
  const floor = getFloor(p, floorId);
  const wall = floor?.walls.find((w) => w.id === wallId);
  if (!wall || wall.curve) return { project: p, id: null };
  const width = patch.width ?? DEFAULT_DOOR_WIDTH;
  const length = dist(wall.a, wall.b);
  if (!(width >= MIN_OPENING_WIDTH) || width + 0.1 > length) return { project: p, id: null };
  const existing = wall.openings ?? [];
  if (overlapsOpening(offset, width, length, existing)) return { project: p, id: null };
  const opening: Opening = {
    id: newId(),
    offset,
    width,
    material: patch.material ?? "wood",
    swing: patch.swing ?? "right",
  };
  const project = mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => (w.id === wallId ? { ...w, openings: [...existing, opening] } : w)),
  }));
  return { project, id: opening.id };
}

export function updateOpening(
  p: Project,
  floorId: string,
  wallId: string,
  openingId: string,
  patch: Partial<Omit<Opening, "id">>,
): Project {
  if (patch.offset !== undefined || patch.width !== undefined) {
    const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
    const current = wall?.openings?.find((o) => o.id === openingId);
    if (!wall || !current) return p;
    const offset = patch.offset ?? current.offset;
    const width = patch.width ?? current.width;
    const length = dist(wall.a, wall.b);
    if (!(width >= MIN_OPENING_WIDTH) || !fitsWall(offset, width, length)) return p;
    const others = (wall.openings ?? []).filter((o) => o.id !== openingId);
    if (overlapsOpening(offset, width, length, others)) return p;
  }
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) =>
      w.id === wallId && w.openings
        ? { ...w, openings: w.openings.map((o) => (o.id === openingId ? { ...o, ...patch } : o)) }
        : w,
    ),
  }));
}

/** Mirrors a door's leaf to the other side of its wall (`flip` absent ⇄ true). A plain
 * opening (swing "none") or an unknown id returns `p` itself, so no empty undo step. */
export function flipOpening(p: Project, floorId: string, wallId: string, openingId: string): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  const opening = wall?.openings?.find((o) => o.id === openingId);
  if (!opening || opening.swing === "none") return p;
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) =>
      w.id !== wallId || !w.openings
        ? w
        : {
            ...w,
            openings: w.openings.map((o) => {
              if (o.id !== openingId) return o;
              if (o.flip) {
                const { flip: _drop, ...rest } = o;
                return rest;
              }
              return { ...o, flip: true };
            }),
          },
    ),
  }));
}

export function removeOpening(p: Project, floorId: string, wallId: string, openingId: string): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => {
      if (w.id !== wallId) return w;
      const { openings: _drop, ...rest } = w;
      const openings = (w.openings ?? []).filter((o) => o.id !== openingId);
      return openings.length ? { ...rest, openings } : rest;
    }),
  }));
}

export function addRoom(
  p: Project,
  floorId: string,
  name: string,
  points: Pt[],
): { project: Project; id: string } {
  const room: Room = { id: newId(), name, points: points.map((pt) => ({ ...pt })) };
  return { project: mapFloor(p, floorId, (f) => ({ ...f, rooms: [...f.rooms, room] })), id: room.id };
}

export function updateRoom(p: Project, floorId: string, id: string, patch: Partial<Omit<Room, "id">>): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== id) return r;
      const next = { ...r, ...patch };
      return "points" in patch || "curves" in patch ? pruneSkylights(next) : next;
    }),
  }));
}

export function setWallCurve(p: Project, floorId: string, wallId: string, control: Pt | undefined): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  if (!wall || (control && wall.openings?.length)) return p;
  return mapFloor(p, floorId, (f) => ({
    ...f,
    walls: f.walls.map((w) => {
      if (w.id !== wallId) return w;
      if (!control) {
        const { curve: _drop, ...rest } = w;
        return rest;
      }
      return { ...w, curve: { ...control } };
    }),
  }));
}

export function setRoomEdgeCurve(p: Project, floorId: string, roomId: string, edge: number, control: Pt | undefined): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== roomId || edge < 0 || edge >= r.points.length) return r;
      const curves = r.points.map((_, i) => (i === edge ? (control ? { ...control } : null) : (r.curves?.[i] ?? null)));
      if (!curves.some((c) => c)) {
        const { curves: _drop, ...rest } = r;
        return pruneSkylights(rest);
      }
      return pruneSkylights({ ...r, curves });
    }),
  }));
}

const samePts = (a: Pt[], b: Pt[]) => a.length === b.length && a.every((pt, i) => pt.x === b[i].x && pt.y === b[i].y);

function sameRoof(a: Roof | undefined, b: Roof | undefined): boolean {
  if (!a || !b) return a === b;
  const ao = a.openings ?? [];
  const bo = b.openings ?? [];
  return (
    a.shape === b.shape &&
    a.lowHeight === b.lowHeight &&
    a.highHeight === b.highHeight &&
    a.ridgeAngleDeg === b.ridgeAngleDeg &&
    ao.length === bo.length &&
    ao.every((o, i) => o.id === bo[i].id && samePts(o.points, bo[i].points))
  );
}

/** Sets (or clears) a room's roof; returns `p` itself when the roof would not change. */
export function setRoomRoof(p: Project, floorId: string, roomId: string, roof: Roof | undefined): Project {
  const room = getFloor(p, floorId)?.rooms.find((r) => r.id === roomId);
  if (!room) return p;
  let next: Roof | undefined;
  if (roof) {
    const { openings, ...rest } = roof;
    next = { ...rest, highHeight: Math.max(roof.lowHeight, roof.highHeight), ...(openings?.length ? { openings } : {}) };
  }
  if (sameRoof(room.roof, next)) return p;
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== roomId) return r;
      if (!next) {
        const { roof: _drop, ...rest } = r;
        return rest;
      }
      return { ...r, roof: next };
    }),
  }));
}

export function addRoofOpening(p: Project, floorId: string, roomId: string, points: Pt[]): { project: Project; id: string | null } {
  const room = getFloor(p, floorId)?.rooms.find((r) => r.id === roomId);
  if (!room?.roof) return { project: p, id: null };
  const opening: RoofOpening = { id: newId(), points: points.map((pt) => ({ ...pt })) };
  const roof = { ...room.roof, openings: [...(room.roof.openings ?? []), opening] };
  return { project: setRoomRoof(p, floorId, roomId, roof), id: opening.id };
}

export function removeRoofOpening(p: Project, floorId: string, roomId: string, openingId: string): Project {
  const room = getFloor(p, floorId)?.rooms.find((r) => r.id === roomId);
  if (!room?.roof) return p;
  return setRoomRoof(p, floorId, roomId, { ...room.roof, openings: (room.roof.openings ?? []).filter((o) => o.id !== openingId) });
}

/**
 * `p` reduced to what the RF worker reads: furniture, text labels, backgrounds, ghost references,
 * room labels, roofs and door sides are dropped so editing them doesn't trigger a recompute.
 * Wall heights are kept (half walls change attenuation). Returns `p` itself when there is
 * nothing to strip.
 */
export function rfProject(p: Project): Project {
  const roomExtra = (r: Room) => r.roof !== undefined || r.labelPos !== undefined;
  const wallExtra = (w: Wall) => !!w.openings?.some((o) => o.flip !== undefined);
  const floorExtra = (f: Floor) =>
    f.items !== undefined ||
    f.labels !== undefined ||
    f.background !== undefined ||
    f.ghostFloorId !== undefined ||
    f.rooms.some(roomExtra) ||
    f.walls.some(wallExtra);
  if (!p.floors.some(floorExtra)) return p;
  return {
    ...p,
    floors: p.floors.map((f) => {
      if (!floorExtra(f)) return f;
      const { items: _i, labels: _t, background: _b, ghostFloorId: _g, ...rest } = f;
      return {
        ...rest,
        walls: f.walls.map((w) =>
          wallExtra(w) ? { ...w, openings: w.openings!.map(({ flip: _f, ...o }) => o) } : w,
        ),
        rooms: f.rooms.map((r) => {
          if (!roomExtra(r)) return r;
          const { roof: _r, labelPos: _l, ...room } = r;
          return room;
        }),
      };
    }),
  };
}

export function addItem(p: Project, floorId: string, type: ItemType, at: Pt, name: string): { project: Project; id: string } {
  const def = ITEM_CATALOG[type];
  const item: Item = { id: newId(), type, name, x: at.x, y: at.y, width: def.width, depth: def.depth, rotation: 0 };
  return { project: mapFloor(p, floorId, (f) => ({ ...f, items: [...(f.items ?? []), item] })), id: item.id };
}

export function updateItem(p: Project, floorId: string, id: string, patch: Partial<Omit<Item, "id">>): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    ...(f.items ? { items: f.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) } : {}),
  }));
}

// ---------- text labels ----------

/** Adds a free text label. Text is trimmed and capped, size clamped, rotation wrapped;
 * returns `p` itself when the text is empty, the floor is unknown or the position isn't finite. */
export function addTextLabel(p: Project, floorId: string, label: Omit<TextLabel, "id"> & { id?: string }): Project {
  const text = cleanLabelText(label.text);
  if (!text || !getFloor(p, floorId) || !Number.isFinite(label.x) || !Number.isFinite(label.y)) return p;
  const next: TextLabel = {
    id: label.id ?? newId(),
    text,
    x: label.x,
    y: label.y,
    size: clampTextSize(label.size),
    rotation: wrapLabelRotation(label.rotation),
  };
  return mapFloor(p, floorId, (f) => ({ ...f, labels: [...(f.labels ?? []), next] }));
}

/** Patches a text label (sanitized like `addTextLabel`; non-finite numbers are ignored).
 * Text that trims to "" removes the label. Returns `p` itself when nothing changes. */
export function updateTextLabel(p: Project, floorId: string, id: string, patch: Partial<Omit<TextLabel, "id">>): Project {
  const cur = getFloor(p, floorId)?.labels?.find((l) => l.id === id);
  if (!cur) return p;
  if (patch.text !== undefined && !cleanLabelText(patch.text)) return removeItems(p, floorId, [id]);
  const finite = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v);
  const next: TextLabel = {
    ...cur,
    ...(patch.text !== undefined ? { text: cleanLabelText(patch.text) } : {}),
    ...(finite(patch.x) ? { x: patch.x } : {}),
    ...(finite(patch.y) ? { y: patch.y } : {}),
    ...(finite(patch.size) ? { size: clampTextSize(patch.size) } : {}),
    ...(finite(patch.rotation) ? { rotation: wrapLabelRotation(patch.rotation) } : {}),
  };
  if (
    next.text === cur.text &&
    next.x === cur.x &&
    next.y === cur.y &&
    next.size === cur.size &&
    next.rotation === cur.rotation
  ) {
    return p;
  }
  return mapFloor(p, floorId, (f) => ({ ...f, labels: (f.labels ?? []).map((l) => (l.id === id ? next : l)) }));
}

export function moveRoomLabel(p: Project, floorId: string, id: string, pos: Pt | undefined): Project {
  return mapFloor(p, floorId, (f) => ({
    ...f,
    rooms: f.rooms.map((r) => {
      if (r.id !== id) return r;
      if (pos === undefined) {
        const { labelPos: _drop, ...rest } = r;
        return rest;
      }
      return { ...r, labelPos: { ...pos } };
    }),
  }));
}

export function removeItems(p: Project, floorId: string, ids: string[]): Project {
  const set = new Set(ids);
  return mapFloor(p, floorId, (f) => {
    const { items: _drop, labels: _dropLabels, ...rest } = f;
    const items = (f.items ?? []).filter((it) => !set.has(it.id));
    const labels = (f.labels ?? []).filter((l) => !set.has(l.id));
    return {
      ...rest,
      walls: f.walls.filter((w) => !set.has(w.id)),
      rooms: f.rooms.filter((r) => !set.has(r.id)),
      ...(items.length ? { items } : {}),
      ...(labels.length ? { labels } : {}),
    };
  });
}

/**
 * Translate walls/rooms/items/text labels by delta. Endpoints of other walls that coincide with a
 * moved wall's endpoint follow, so connected walls stretch instead of tearing.
 */
export function moveItems(p: Project, floorId: string, ids: string[], delta: Pt): Project {
  const set = new Set(ids);
  return mapFloor(p, floorId, (f) => {
    const anchors = f.walls.filter((w) => set.has(w.id)).flatMap((w) => [w.a, w.b]);
    const follows = (pt: Pt) => anchors.some((a) => dist(a, pt) < SAME_POINT);
    return {
      ...f,
      walls: f.walls.map((w) => {
        if (set.has(w.id)) return { ...w, a: add(w.a, delta), b: add(w.b, delta), ...(w.curve ? { curve: add(w.curve, delta) } : {}) };
        const fa = follows(w.a);
        const fb = follows(w.b);
        if (!fa && !fb) return w;
        return reshapeWall(w, fa ? add(w.a, delta) : w.a, fb ? add(w.b, delta) : w.b);
      }),
      rooms: f.rooms.map((r) =>
        set.has(r.id)
          ? {
              ...r,
              points: r.points.map((pt) => add(pt, delta)),
              ...(r.labelPos ? { labelPos: add(r.labelPos, delta) } : {}),
              ...(r.curves ? { curves: r.curves.map((c) => (c ? add(c, delta) : null)) } : {}),
              ...(r.roof?.openings
                ? { roof: { ...r.roof, openings: r.roof.openings.map((o) => ({ ...o, points: o.points.map((pt) => add(pt, delta)) })) } }
                : {}),
            }
          : r,
      ),
      ...(f.items ? { items: f.items.map((it) => (set.has(it.id) ? { ...it, x: it.x + delta.x, y: it.y + delta.y } : it)) } : {}),
      ...(f.labels ? { labels: f.labels.map((l) => (set.has(l.id) ? { ...l, x: l.x + delta.x, y: l.y + delta.y } : l)) } : {}),
    };
  });
}

/** Translate a whole selection: geometry through `moveItems`, devices placed on the floor by the same delta. */
export function moveSelection(p: Project, floorId: string, ids: string[], delta: Pt): Project {
  const { geom, devices } = splitSelection(ids);
  let next = geom.length ? moveItems(p, floorId, geom, delta) : p;
  for (const ieee of placedOn(next, floorId, devices)) {
    const pl = next.placements[ieee];
    next = updatePlacement(next, ieee, { x: pl.x + delta.x, y: pl.y + delta.y });
  }
  return next;
}

/** cos/sin of `deg`, exact for quarter turns so grid points stay on the grid. */
function turn(deg: number): { cos: number; sin: number } {
  switch (wrapDeg(deg)) {
    case 0:
      return { cos: 1, sin: 0 };
    case 90:
      return { cos: 0, sin: 1 };
    case 180:
      return { cos: -1, sin: 0 };
    case 270:
      return { cos: 0, sin: -1 };
    default: {
      const r = (deg * Math.PI) / 180;
      return { cos: Math.cos(r), sin: Math.sin(r) };
    }
  }
}

function rotateRoom(r: Room, rot: (pt: Pt) => Pt, deg: number): Room {
  return {
    ...r,
    points: r.points.map((pt) => rot(pt)),
    ...(r.labelPos ? { labelPos: rot(r.labelPos) } : {}),
    ...(r.curves ? { curves: r.curves.map((c) => (c ? rot(c) : null)) } : {}),
    ...(r.roof
      ? {
          roof: {
            ...r.roof,
            ridgeAngleDeg: wrapDeg(r.roof.ridgeAngleDeg + deg),
            ...(r.roof.openings ? { openings: r.roof.openings.map((o) => ({ ...o, points: o.points.map((pt) => rot(pt)) })) } : {}),
          },
        }
      : {}),
  };
}

/**
 * Rotate the selection by `deg` (clockwise on screen, like item rotation) around `center`:
 * walls (ends, curve control), rooms (points, label, curves, ridge, skylights), items and text
 * labels (position, rotation) and devices placed on the floor. Unselected walls sharing an
 * endpoint with a rotated wall keep that end attached; openings keep their offsets.
 * Returns `p` itself for an empty selection or a whole turn.
 */
export function rotateSelection(p: Project, floorId: string, ids: string[], center: Pt, deg: number): Project {
  if (!ids.length || wrapDeg(deg) === 0) return p;
  const { cos, sin } = turn(deg);
  const rot = (pt: Pt): Pt => {
    const dx = pt.x - center.x;
    const dy = pt.y - center.y;
    return { x: center.x + dx * cos - dy * sin, y: center.y + dx * sin + dy * cos };
  };
  const { geom, devices } = splitSelection(ids);
  const set = new Set(geom);
  let next = mapFloor(p, floorId, (f) => {
    const anchors = f.walls.filter((w) => set.has(w.id)).flatMap((w) => [w.a, w.b]);
    const anchored = (pt: Pt) => anchors.some((a) => dist(a, pt) < SAME_POINT);
    return {
      ...f,
      walls: f.walls
        .map((w) => {
          if (set.has(w.id)) return { ...w, a: rot(w.a), b: rot(w.b), ...(w.curve ? { curve: rot(w.curve) } : {}) };
          const fa = anchored(w.a);
          const fb = anchored(w.b);
          return fa || fb ? reshapeWall(w, fa ? rot(w.a) : w.a, fb ? rot(w.b) : w.b) : w;
        })
        .filter((w) => dist(w.a, w.b) > SAME_POINT),
      rooms: f.rooms.map((r) => (set.has(r.id) ? rotateRoom(r, rot, deg) : r)),
      ...(f.items
        ? { items: f.items.map((it) => (set.has(it.id) ? { ...it, ...rot(it), rotation: wrapDeg(it.rotation + deg) } : it)) }
        : {}),
      ...(f.labels // plan 04
        ? { labels: f.labels.map((l) => (set.has(l.id) ? { ...l, ...rot(l), rotation: wrapDeg(l.rotation + deg) } : l)) }
        : {}),
    };
  });
  for (const ieee of placedOn(next, floorId, devices)) next = updatePlacement(next, ieee, rot(next.placements[ieee]));
  return next;
}

/** `rotateSelection` around the center of the selection's bounding box; `p` itself when nothing rotates. */
export function rotateSelectionInPlace(p: Project, floorId: string, ids: string[], deg: number): Project {
  const floor = getFloor(p, floorId);
  if (!floor || !rotatableSelection(p, floor, ids)) return p;
  return rotateSelection(p, floorId, ids, bboxCenter(selectionBounds(p, floor, ids)!), deg);
}

function moveRoomVertex(r: Room, i: number, to: Pt): Room {
  const points = r.points.map((pt, k) => (k === i ? { ...to } : pt));
  if (!r.curves) return pruneSkylights({ ...r, points });
  const n = r.points.length;
  const prev = (i - 1 + n) % n;
  const next = (i + 1) % n;
  const curves = r.curves.map((c, k) => {
    if (!c) return c;
    if (k === prev) return remapControl(c, r.points[prev], r.points[i], r.points[prev], to) ?? null;
    if (k === i) return remapControl(c, r.points[i], r.points[next], to, r.points[next]) ?? null;
    return c;
  });
  const { curves: _drop, ...rest } = r;
  return pruneSkylights(curves.some((c) => c) ? { ...rest, points, curves } : { ...rest, points });
}

export type VertexRef = { kind: "wall"; id: string; end: "a" | "b" } | { kind: "room"; id: string; index: number };

/** Move a single vertex to an absolute position; coincident wall endpoints follow. */
export function moveVertex(p: Project, floorId: string, ref: VertexRef, to: Pt): Project {
  return mapFloor(p, floorId, (f) => {
    if (ref.kind === "room") {
      return { ...f, rooms: f.rooms.map((r) => (r.id === ref.id ? moveRoomVertex(r, ref.index, to) : r)) };
    }
    const wall = f.walls.find((w) => w.id === ref.id);
    if (!wall) return f;
    const from = wall[ref.end];
    return {
      ...f,
      walls: f.walls
        .map((w) => {
          const ma = dist(w.a, from) < SAME_POINT;
          const mb = dist(w.b, from) < SAME_POINT;
          return ma || mb ? reshapeWall(w, ma ? { ...to } : w.a, mb ? { ...to } : w.b) : w;
        })
        .filter((w) => dist(w.a, w.b) > SAME_POINT),
    };
  });
}

/**
 * Give a straight wall an exact length by moving end `b` along the wall's direction. Walls attached
 * at `b` follow (same rule as dragging that vertex) and doors are refitted. Curved walls, unknown
 * ids, an unchanged length and non-finite or too-short lengths return `p` unchanged.
 */
export function setWallLength(p: Project, floorId: string, wallId: string, length: number): Project {
  const wall = getFloor(p, floorId)?.walls.find((w) => w.id === wallId);
  if (!wall || wall.curve || !Number.isFinite(length) || length < MIN_WALL_LENGTH) return p;
  const current = dist(wall.a, wall.b);
  if (current <= SAME_POINT || Math.abs(current - length) < SAME_POINT) return p;
  const k = length / current;
  // strip float noise so 2.98 → 3 m lands on exactly 3
  const r = (v: number) => Math.round(v * 1e9) / 1e9 + 0;
  const to = { x: r(wall.a.x + (wall.b.x - wall.a.x) * k), y: r(wall.a.y + (wall.b.y - wall.a.y) * k) };
  return moveVertex(p, floorId, { kind: "wall", id: wallId, end: "b" }, to);
}

// ---------- devices & settings ----------

export function placeDevice(p: Project, ieee: string, placement: Placement): Project {
  return { ...p, placements: { ...p.placements, [ieee]: placement } };
}

export function updatePlacement(p: Project, ieee: string, patch: Partial<Placement>): Project {
  const cur = p.placements[ieee];
  if (!cur) return p;
  return placeDevice(p, ieee, { ...cur, ...patch });
}

export function unplaceDevice(p: Project, ieee: string): Project {
  const placements = { ...p.placements };
  delete placements[ieee];
  return { ...p, placements };
}

export function updateSettings(p: Project, patch: Partial<RfSettings>): Project {
  return { ...p, settings: { ...p.settings, ...patch } };
}

// ---------- normalization ----------

const num = (v: unknown, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const isPt = (v: unknown): v is Pt =>
  !!v && typeof v === "object" && Number.isFinite((v as Pt).x) && Number.isFinite((v as Pt).y) &&
  typeof (v as Pt).x === "number" && typeof (v as Pt).y === "number";
const wrapDeg = (v: number) => ((v % 360) + 360) % 360;
const str = (v: unknown, fallback: string) => (typeof v === "string" && v ? v : fallback);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

function normOpening(raw: unknown): Opening | null {
  const o = obj(raw);
  const offset = num(o.offset, NaN);
  const width = num(o.width, NaN);
  if (!Number.isFinite(offset) || offset < 0 || offset > 1) return null;
  if (!Number.isFinite(width) || width < MIN_OPENING_WIDTH) return null;
  const swing = o.swing === "left" || o.swing === "right" || o.swing === "none" ? o.swing : "right";
  const opening: Opening = { id: str(o.id, newId()), offset, width, material: isMaterialId(o.material) ? o.material : "wood", swing };
  if (o.flip === true) opening.flip = true;
  return opening;
}

function normWall(raw: unknown, floorHeight: number): Wall | null {
  const w = obj(raw);
  if (!isPt(w.a) || !isPt(w.b) || dist(w.a, w.b) <= SAME_POINT) return null;
  const wall: Wall = {
    id: str(w.id, newId()),
    a: { x: w.a.x, y: w.a.y },
    b: { x: w.b.x, y: w.b.y },
    thickness: Math.max(0.02, num(w.thickness, DEFAULT_WALL_THICKNESS)),
    material: isMaterialId(w.material) ? w.material : "drywall",
  };
  if (isPt(w.curve)) wall.curve = { x: w.curve.x, y: w.curve.y };
  const height = clampWallHeight(w.height, floorHeight);
  if (height !== undefined) wall.height = height;
  const length = dist(wall.a, wall.b);
  const openings: Opening[] = [];
  if (Array.isArray(w.openings)) {
    for (const item of w.openings) {
      if (openings.length >= MAX_OPENINGS_PER_WALL) break;
      const parsed = normOpening(item);
      if (!parsed || !fitsWall(parsed.offset, parsed.width, length)) continue;
      if (overlapsOpening(parsed.offset, parsed.width, length, openings)) continue;
      openings.push(parsed);
    }
  }
  if (openings.length) wall.openings = openings;
  if (wall.openings && wall.curve) delete wall.curve;
  return wall;
}

function normRoof(raw: unknown): Roof | undefined {
  const r = obj(raw);
  if (r.shape !== "flat" && r.shape !== "shed" && r.shape !== "gable") return undefined;
  const lowHeight = Math.max(0.5, num(r.lowHeight, DEFAULT_FLOOR_HEIGHT));
  const roof: Roof = {
    shape: r.shape,
    lowHeight,
    highHeight: Math.max(lowHeight, num(r.highHeight, lowHeight)),
    ridgeAngleDeg: wrapDeg(num(r.ridgeAngleDeg, 0)),
  };
  if (Array.isArray(r.openings)) {
    const openings = r.openings
      .map((o): RoofOpening | null => {
        const oo = obj(o);
        const pts: unknown[] = Array.isArray(oo.points) ? oo.points : [];
        if (pts.length < 3 || !pts.every(isPt)) return null;
        return { id: str(oo.id, newId()), points: (pts as Pt[]).map((pt) => ({ x: pt.x, y: pt.y })) };
      })
      .filter((o): o is RoofOpening => !!o);
    if (openings.length) roof.openings = openings;
  }
  return roof;
}

function normRoom(raw: unknown): Room | null {
  const r = obj(raw);
  const points = Array.isArray(r.points) ? r.points.filter(isPt).map((pt) => ({ x: pt.x, y: pt.y })) : [];
  if (points.length < 3) return null;
  const room: Room = { id: str(r.id, newId()), name: str(r.name, ""), points };
  if (isPt(r.labelPos)) room.labelPos = { x: r.labelPos.x, y: r.labelPos.y };
  if (Array.isArray(r.curves) && r.curves.length === points.length) {
    const curves = r.curves.map((c) => (isPt(c) ? { x: c.x, y: c.y } : null));
    if (curves.some((c) => c)) room.curves = curves;
  }
  const roof = normRoof(r.roof);
  if (roof) room.roof = roof;
  return room;
}

function normCrop(raw: unknown, width: number, height: number): FloorBackground["crop"] | undefined {
  const c = obj(raw);
  const x = num(c.x, NaN);
  const y = num(c.y, NaN);
  const w = num(c.w, NaN);
  const h = num(c.h, NaN);
  if (![x, y, w, h].every(Number.isFinite)) return undefined;
  if (w <= 0 || h <= 0) return undefined;
  if (x < 0 || y < 0 || x + w > width + 1e-6 || y + h > height + 1e-6) return undefined;
  return { x, y, w, h };
}

function normBackground(raw: unknown): FloorBackground | undefined {
  const b = obj(raw);
  if (typeof b.imageId !== "string" || !/^[0-9a-f]{32}$/.test(b.imageId)) return undefined;
  if (!(num(b.width, 0) > 0) || !(num(b.height, 0) > 0)) return undefined;
  const width = num(b.width, 0);
  const height = num(b.height, 0);
  const bg: FloorBackground = {
    imageId: b.imageId,
    width,
    height,
    x: num(b.x, 0),
    y: num(b.y, 0),
    scale: num(b.scale, 0.01) > 0 ? num(b.scale, 0.01) : 0.01,
    rotation: num(b.rotation, 0),
    opacity: Math.min(1, Math.max(0, num(b.opacity, 0.5))),
    visible: b.visible !== false,
  };
  const crop = normCrop(b.crop, width, height);
  if (crop) bg.crop = crop;
  return bg;
}

function normItem(raw: unknown): Item | null {
  const it = obj(raw);
  if (!isItemType(it.type)) return null;
  const x = num(it.x, NaN);
  const y = num(it.y, NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const def = ITEM_CATALOG[it.type];
  return {
    id: str(it.id, newId()),
    type: it.type,
    name: typeof it.name === "string" ? it.name : "",
    x,
    y,
    width: Math.min(MAX_ITEM_SIZE, Math.max(0.1, num(it.width, def.width))),
    depth: Math.min(MAX_ITEM_SIZE, Math.max(0.1, num(it.depth, def.depth))),
    rotation: wrapDeg(num(it.rotation, 0)),
  };
}

function normTextLabel(raw: unknown): TextLabel | null {
  const l = obj(raw);
  const text = typeof l.text === "string" ? cleanLabelText(l.text) : "";
  const x = num(l.x, NaN);
  const y = num(l.y, NaN);
  if (!text || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    id: str(l.id, newId()),
    text,
    x,
    y,
    size: clampTextSize(num(l.size, DEFAULT_TEXT_SIZE)),
    rotation: wrapLabelRotation(num(l.rotation, 0)),
  };
}

function normFloor(raw: unknown, index: number): Floor | null {
  const f = obj(raw);
  if (typeof f.id !== "string" || !f.id) return null;
  const level = num(f.level, index);
  const height = Math.max(1, num(f.height, DEFAULT_FLOOR_HEIGHT));
  const floor: Floor = {
    id: f.id,
    buildingId: str(f.buildingId, ""),
    name: str(f.name, `Floor ${index + 1}`),
    level,
    elevation: num(f.elevation, level * DEFAULT_FLOOR_HEIGHT),
    height,
    slab: isMaterialId(f.slab) ? (f.slab as MaterialId) : "slab_concrete",
    walls: Array.isArray(f.walls) ? f.walls.map((w) => normWall(w, height)).filter((w): w is Wall => !!w) : [],
    rooms: Array.isArray(f.rooms) ? f.rooms.map(normRoom).filter((r): r is Room => !!r) : [],
  };
  const bg = normBackground(f.background);
  if (bg) floor.background = bg;
  if (typeof f.ghostFloorId === "string" && f.ghostFloorId) floor.ghostFloorId = f.ghostFloorId;
  const items = Array.isArray(f.items) ? f.items.map(normItem).filter((it): it is Item => !!it) : [];
  if (items.length) floor.items = items;
  const labels: TextLabel[] = [];
  if (Array.isArray(f.labels)) {
    for (const rawLabel of f.labels) {
      if (labels.length >= MAX_LABELS_PER_FLOOR) break;
      const parsed = normTextLabel(rawLabel);
      if (parsed) labels.push(parsed);
    }
  }
  if (labels.length) floor.labels = labels;
  return floor;
}

/** Stable id for the building created when migrating plans made before buildings existed. */
export const DEFAULT_BUILDING_ID = "main";

function normBuilding(raw: unknown, index: number): Building | null {
  const b = obj(raw);
  if (typeof b.id !== "string" || !b.id) return null;
  return {
    id: b.id,
    name: str(b.name, `Building ${index + 1}`),
    color: typeof b.color === "string" && /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : BUILDING_COLORS[index % BUILDING_COLORS.length],
    x: num(b.x, 0),
    y: num(b.y, 0),
    visible: b.visible !== false,
  };
}

export function normalizeProject(raw: unknown, opts: { defaultBuildingName?: string } = {}): Project {
  const r = obj(raw);
  const buildings = (Array.isArray(r.buildings) ? r.buildings : [])
    .map(normBuilding)
    .filter((b): b is Building => !!b)
    .filter((b, i, all) => all.findIndex((o) => o.id === b.id) === i);
  const floors = sortFloors(
    (Array.isArray(r.floors) ? r.floors : []).map(normFloor).filter((f): f is Floor => !!f),
  );
  const liveFloorIds = new Set(floors.map((fl) => fl.id));
  for (const fl of floors) {
    if (fl.ghostFloorId && (fl.ghostFloorId === fl.id || !liveFloorIds.has(fl.ghostFloorId))) delete fl.ghostFloorId;
  }
  const known = new Set(buildings.map((b) => b.id));
  const orphans = floors.filter((f) => !known.has(f.buildingId));
  if (orphans.length) {
    let home = buildings[0];
    if (!home) {
      home = {
        id: DEFAULT_BUILDING_ID,
        name: opts.defaultBuildingName ?? "Building 1",
        color: BUILDING_COLORS[0],
        x: 0,
        y: 0,
        visible: true,
      };
      buildings.push(home);
    }
    for (const f of orphans) f.buildingId = home.id;
  }
  const floorIds = new Set(floors.map((f) => f.id));
  const placements: Record<string, Placement> = {};
  for (const [ieee, value] of Object.entries(obj(r.placements))) {
    const pl = obj(value);
    if (typeof pl.floorId !== "string" || !floorIds.has(pl.floorId)) continue;
    if (!Number.isFinite(pl.x) || !Number.isFinite(pl.y)) continue;
    const placement: Placement = {
      floorId: pl.floorId,
      x: pl.x as number,
      y: pl.y as number,
      height: num(pl.height, 1),
    };
    if (typeof pl.txPower === "number" && Number.isFinite(pl.txPower)) placement.txPower = pl.txPower;
    placements[ieee] = placement;
  }
  const s = obj(r.settings);
  const settings: RfSettings = {
    pathLossExponent: num(s.pathLossExponent, DEFAULT_RF.pathLossExponent),
    refLoss1m: num(s.refLoss1m, DEFAULT_RF.refLoss1m),
    rxSensitivity: num(s.rxSensitivity, DEFAULT_RF.rxSensitivity),
    defaultTx: {
      Coordinator: num(obj(s.defaultTx).Coordinator, DEFAULT_RF.defaultTx.Coordinator),
      Router: num(obj(s.defaultTx).Router, DEFAULT_RF.defaultTx.Router),
      EndDevice: num(obj(s.defaultTx).EndDevice, DEFAULT_RF.defaultTx.EndDevice),
    },
    materials: Object.fromEntries(
      Object.entries(obj(s.materials)).filter(([k, v]) => isMaterialId(k) && typeof v === "number" && Number.isFinite(v)),
    ),
    autoCalibrate: s.autoCalibrate !== false,
  };
  return { version: 1, buildings, floors, placements, settings };
}

const round = (v: number) => Math.round(v * 1000) / 1000;
