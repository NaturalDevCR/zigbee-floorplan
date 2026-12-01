import { nothing, svg, type SVGTemplateResult } from "lit";
import {
  add,
  bboxCenter,
  clampWallHeight,
  controlFromMidpoint,
  curveMidpoint,
  dist,
  distToSegment,
  lerp,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  projectOnSegment,
  roomLabelAnchor,
  roomPolyline,
  sub,
  wallPolyline,
  type BBox,
} from "../geometry";
import { ITEM_CATALOG, itemCorners } from "../items";
import {
  addItem,
  addOpening,
  addRoofOpening,
  addRoom,
  addTextLabel,
  addWalls,
  backgroundOrigin,
  DEFAULT_DOOR_WIDTH,
  DEVICE_PREFIX,
  flipOpening,
  moveRoomLabel,
  moveSelection,
  moveVertex,
  newId,
  placeDevice,
  removeItems,
  rotateSelection,
  selectionBounds,
  setBackgroundCrop,
  setRoomEdgeCurve,
  setRoomRoof,
  setWallCurve,
  splitSelection,
  unplaceDevice,
  updateOpening,
  updatePlacement,
  type VertexRef,
} from "../project/ops";
import { rectFitsOutline } from "../roof";
import { faceAt, facesWithoutRoom, floorFaces } from "../wall-faces";
import { DEFAULT_TEXT_SIZE, textLabelCorners, textLabelShown } from "../text-labels";
import type { Floor, ItemType, MaterialId, Project, Pt, Room, TextLabel, Wall } from "../types";
import type { SnapOptions, SnapResult } from "./snapping";
import type { Viewport } from "./viewport";

export { DEVICE_PREFIX } from "../project/ops";

export type ToolId =
  | "select"
  | "wall"
  | "room"
  | "calibrate"
  | "measure"
  | "pan"
  | "image"
  | "crop"
  | "door"
  | "item"
  | "text"
  | "skylight";

export type CurveRef = { kind: "wall"; id: string } | { kind: "room"; id: string; edge: number };

export type Hit =
  | { kind: "device"; ieee: string }
  | { kind: "vertex"; ref: VertexRef; pt: Pt }
  | { kind: "curve"; ref: CurveRef }
  | { kind: "wall"; id: string }
  | { kind: "opening"; wallId: string; openingId: string }
  | { kind: "room"; id: string }
  | { kind: "label"; roomId: string }
  | { kind: "item"; id: string }
  | { kind: "text"; id: string }
  | { kind: "selrotate" }
  | { kind: "ridge"; roomId: string }
  | { kind: "building"; id: string; label: boolean };

export interface ToolHost {
  readonly project: Project;
  readonly floor: Floor;
  readonly vp: Viewport;
  readonly selection: string[];
  readonly wallMaterial: MaterialId;
  readonly wallThickness: number;
  /** meters for new walls; undefined = full height */
  readonly wallHeight?: number;
  readonly itemType: ItemType;
  readonly gridSize: number;
  /** devices layer off: hidden devices can't be marquee-selected */
  readonly devicesHidden?: boolean;
  /** free text labels are drawn (Labels layer on); undefined = visible */
  readonly labelsVisible?: boolean;
  world(ev: PointerEvent | MouseEvent): Pt;
  toScreen(p: Pt): Pt;
  snap(raw: Pt, opts?: SnapOptions): SnapResult;
  /** `pt` rounded to the grid; unchanged when `free` (Shift) or the "Grilla" toggle is off */
  snapGrid(pt: Pt, free: boolean): Pt;
  hitTest(ev: PointerEvent | MouseEvent): Hit | null;
  commit(fn: (p: Project) => Project): void;
  select(ids: string[]): void;
  setPreview(p: Project | null): void;
  redraw(): void;
  emit(name: string, detail?: unknown): void;
  t(key: string, vars?: Record<string, string | number>): string;
}

export interface Tool {
  readonly id: ToolId;
  cursor(host: ToolHost): string;
  down(ev: PointerEvent, host: ToolHost): void;
  move(ev: PointerEvent, host: ToolHost): void;
  up(ev: PointerEvent, host: ToolHost): void;
  dblclick?(ev: MouseEvent, host: ToolHost): void;
  key(ev: KeyboardEvent, host: ToolHost): boolean;
  cancel(host: ToolHost): void;
  overlay(host: ToolHost): unknown;
}

const DRAG_THRESHOLD_PX = 4;
const fmtM = (v: number) => `${v.toFixed(v < 10 ? 2 : 1)} m`;

// ---------- overlay helpers ----------

const trimCoord = (v: number) => String(Math.round(v * 100) / 100 + 0);

/** "x, y" in meters, two decimals at most (trailing zeros trimmed). */
export const fmtCoord = (pt: Pt): string => `${trimCoord(pt.x)}, ${trimCoord(pt.y)}`;

function coordTag(host: ToolHost, pt: Pt): SVGTemplateResult {
  const s = host.toScreen(pt);
  const text = fmtCoord(pt);
  const w = text.length * 6.5 + 10;
  return svg`<g class="coord" transform="translate(${s.x + 12} ${s.y + 14})">
    <rect width=${w} height="18" rx="4"></rect>
    <text x="5" y="13">${text}</text>
  </g>`;
}

/** Snap indicator at the snapped point; `readout` adds the "x, y" tag used while drawing. */
export function snapMarker(host: ToolHost, snap: SnapResult | null, readout = false): SVGTemplateResult | typeof nothing {
  if (!snap) return nothing;
  const s = host.toScreen(snap.pt);
  const tag = readout ? coordTag(host, snap.pt) : nothing;
  switch (snap.kind) {
    case "vertex":
      return svg`<rect class="snap vertex" x=${s.x - 6} y=${s.y - 6} width="12" height="12" rx="2"></rect>${tag}`;
    case "wall":
      return svg`<path class="snap wall" d="M${s.x} ${s.y - 7}L${s.x + 7} ${s.y}L${s.x} ${s.y + 7}L${s.x - 7} ${s.y}Z"></path>${tag}`;
    case "axis":
      return svg`<circle class="snap axis" cx=${s.x} cy=${s.y} r="6"></circle>${tag}`;
    default:
      return svg`<circle class="snap grid" cx=${s.x} cy=${s.y} r="3.5"></circle>${tag}`;
  }
}

function dimLabel(host: ToolHost, a: Pt, b: Pt, text = fmtM(dist(a, b))): SVGTemplateResult {
  const sa = host.toScreen(a);
  const sb = host.toScreen(b);
  const mx = (sa.x + sb.x) / 2;
  const my = (sa.y + sb.y) / 2;
  const w = text.length * 7 + 14;
  return svg`<g class="dim" transform="translate(${mx} ${my - 16})">
    <rect x=${-w / 2} y="-11" width=${w} height="22" rx="11"></rect>
    <text text-anchor="middle" dy="4">${text}</text>
  </g>`;
}

function rubber(host: ToolHost, a: Pt, b: Pt, cls = "rubber"): SVGTemplateResult {
  const sa = host.toScreen(a);
  const sb = host.toScreen(b);
  return svg`<line class=${cls} x1=${sa.x} y1=${sa.y} x2=${sb.x} y2=${sb.y}></line>`;
}

/** Nearest point on a polygon's boundary to p. */
function clampToPolygon(p: Pt, poly: Pt[]): Pt {
  let best = poly[0];
  let bestD = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const c = projectOnSegment(p, poly[j], poly[i]);
    const d = dist(c, p);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export function labelTarget(world: Pt, poly: Pt[], scale: number): Pt {
  if (pointInPolygon(world, poly)) return world;
  const edge = clampToPolygon(world, poly);
  const centroid = polygonCentroid(poly);
  const toCentroid = sub(centroid, edge);
  const len = Math.hypot(toCentroid.x, toCentroid.y);
  if (len === 0) return centroid;
  const step = Math.min(10 / scale, len);
  const inner = add(edge, { x: (toCentroid.x / len) * step, y: (toCentroid.y / len) * step });
  return pointInPolygon(inner, poly) ? inner : centroid;
}

/** Offset along its wall that a dragged opening lands on, kept clear of the wall's
 * ends and stopped against the neighbouring openings on either side. */
function openingOffset(floor: Floor, wallId: string, openingId: string, world: Pt): number | null {
  const wall = floor.walls.find((w) => w.id === wallId);
  const opening = wall?.openings?.find((o) => o.id === openingId);
  if (!wall || !opening) return null;
  const length = dist(wall.a, wall.b);
  if (length <= 0) return null;
  const halfT = opening.width / 2 / length;
  let lo = halfT;
  let hi = 1 - halfT;
  for (const o of wall.openings!) {
    if (o.id === openingId) continue;
    const gap = o.width / 2 / length + halfT + 1e-9;
    if (o.offset < opening.offset) lo = Math.max(lo, o.offset + gap);
    else hi = Math.min(hi, o.offset - gap);
  }
  if (lo > hi) return null;
  return Math.min(hi, Math.max(lo, projectOnSegment(world, wall.a, wall.b).t));
}

/** Endpoints and current control point of the edge a curve handle belongs to. */
export function curveEdge(floor: Floor, ref: CurveRef): { a: Pt; b: Pt; control: Pt | null } | null {
  if (ref.kind === "wall") {
    const w = floor.walls.find((x) => x.id === ref.id);
    return w ? { a: w.a, b: w.b, control: w.curve ?? null } : null;
  }
  const r = floor.rooms.find((x) => x.id === ref.id);
  if (!r) return null;
  return { a: r.points[ref.edge], b: r.points[(ref.edge + 1) % r.points.length], control: r.curves?.[ref.edge] ?? null };
}

/** Where a curve handle is drawn: on the curve at t=½, or the chord midpoint when straight. */
export function curveHandlePos(e: { a: Pt; b: Pt; control: Pt | null }): Pt {
  return e.control ? curveMidpoint(e.a, e.b, e.control) : lerp(e.a, e.b, 0.5);
}

/** Apply a dragged handle position: straighten when dropped within `tol` of the chord. */
export function applyCurveHandle(p: Project, floorId: string, ref: CurveRef, e: { a: Pt; b: Pt }, at: Pt, tol: number): Project {
  const control = distToSegment(at, e.a, e.b) <= tol ? undefined : controlFromMidpoint(e.a, e.b, at);
  return ref.kind === "wall"
    ? setWallCurve(p, floorId, ref.id, control)
    : setRoomEdgeCurve(p, floorId, ref.id, ref.edge, control);
}

export type ShapeTarget = { kind: "wall"; wall: Wall } | { kind: "room"; room: Room };

/** The wall or room whose vertex and ◆ handles are live: only when it is the whole selection. */
export function shapeEditTarget(floor: Floor, selection: string[]): ShapeTarget | null {
  if (selection.length !== 1) return null;
  const wall = floor.walls.find((w) => w.id === selection[0]);
  if (wall) return { kind: "wall", wall };
  const room = floor.rooms.find((r) => r.id === selection[0]);
  return room ? { kind: "room", room } : null;
}

/** Selection id of the entity a press landed on; null for handles and empty space. */
function memberId(hit: Hit | null): string | null {
  if (!hit) return null;
  if (hit.kind === "device") return DEVICE_PREFIX + hit.ieee;
  if (hit.kind === "wall" || hit.kind === "room" || hit.kind === "item" || hit.kind === "text") return hit.id;
  return null;
}

const RIDGE_HANDLE_PX = 22;

/** Ridge-direction handle of a sloped roof: on the line from the room's centroid along the ridge,
 * `RIDGE_HANDLE_PX` screen pixels beyond the outline (pass Infinity for the outline point itself). */
export function ridgeHandle(room: Room, scale: number): Pt | null {
  if (!room.roof || room.roof.shape === "flat") return null;
  const poly = roomPolyline(room);
  const c = polygonCentroid(poly);
  const a = (room.roof.ridgeAngleDeg * Math.PI) / 180;
  const u = { x: Math.cos(a), y: Math.sin(a) };
  const reach = Math.max(...poly.map((pt) => (pt.x - c.x) * u.x + (pt.y - c.y) * u.y)) + RIDGE_HANDLE_PX / scale;
  return { x: c.x + u.x * reach, y: c.y + u.y * reach };
}

/** Ridge angle (degrees, 0 = +x) pointing from the room's centroid at `world`; Shift-free drags snap to 15°. */
function ridgeAngleToward(room: Room, world: Pt, free: boolean): number {
  const c = polygonCentroid(roomPolyline(room));
  const deg = (Math.atan2(world.y - c.y, world.x - c.x) * 180) / Math.PI;
  const snapped = free ? deg : Math.round(deg / 15) * 15;
  return ((snapped % 360) + 360) % 360;
}

/** `p` with the room's ridge turned toward `world`, or `p` unchanged when the room has no roof. */
function aimRidge(p: Project, floor: Floor, roomId: string, world: Pt, free: boolean): Project {
  const room = floor.rooms.find((r) => r.id === roomId);
  if (!room?.roof) return p;
  return setRoomRoof(p, floor.id, roomId, { ...room.roof, ridgeAngleDeg: ridgeAngleToward(room, world, free) });
}

/** Screen px between the selection's bounding box and its rotate knob. */
export const ROTATE_HANDLE_PX = 28;

/** Screen positions of the selection rotate handle: `base` at the box's top-center, `knob` above it. */
export function selectionRotateHandle(box: BBox, toScreen: (p: Pt) => Pt): { base: Pt; knob: Pt } {
  const base = toScreen({ x: (box.minX + box.maxX) / 2, y: box.minY });
  return { base, knob: { x: base.x, y: base.y - ROTATE_HANDLE_PX } };
}

/** Direction from `center` to `p`, degrees clockwise on screen (y down), 0 = +x. */
export const pointerAngle = (center: Pt, p: Pt): number => (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;

/** Degrees the pointer has turned around `center` since it pressed at angle `from`, wrapped to
 * (-180, 180] and snapped to 15° unless `free`. */
export function turnAngle(center: Pt, from: number, world: Pt, free: boolean): number {
  const raw = pointerAngle(center, world) - from;
  const wrapped = raw - 360 * Math.ceil((raw - 180) / 360);
  return free ? wrapped : Math.round(wrapped / 15) * 15;
}

// ---------- select ----------

type Drag =
  | { kind: "move"; ids: string[]; start: Pt; startScreen: Pt; moved: boolean; anchor: Pt; ieee: string | null }
  | { kind: "vertex"; ref: VertexRef; start: Pt; startScreen: Pt; moved: boolean }
  | { kind: "device"; ieee: string; startScreen: Pt; moved: boolean; offset: Pt }
  | { kind: "label"; roomId: string; startScreen: Pt; moved: boolean; offset: Pt }
  | { kind: "opening"; wallId: string; openingId: string; startScreen: Pt; moved: boolean }
  | { kind: "rotate"; ids: string[]; center: Pt; from: number; deg: number; current: Pt; startScreen: Pt; moved: boolean }
  | { kind: "curve"; ref: CurveRef; startScreen: Pt; moved: boolean; offset: Pt }
  | { kind: "ridge"; roomId: string; startScreen: Pt; moved: boolean }
  | { kind: "marquee"; start: Pt; startScreen: Pt; current: Pt; additive: boolean };

type MoveDrag = Extract<Drag, { kind: "move" }>;

export class SelectTool implements Tool {
  readonly id = "select" as const;
  private drag: Drag | null = null;
  private snap: SnapResult | null = null;

  cursor(): string {
    const kind = this.drag?.kind;
    return kind === "move" || kind === "device" || kind === "opening" || kind === "rotate" || kind === "curve" || kind === "ridge"
      ? "grabbing"
      : "default";
  }

  /** A drag that moves the whole selection `ids`; a lone item drags by its center so it lands on the grid. */
  private groupDrag(ids: string[], world: Pt, screen: Pt, host: ToolHost, ieee: string | null = null): MoveDrag {
    const lone = ids.length === 1 ? host.floor.items?.find((it) => it.id === ids[0]) : undefined;
    const anchor = lone ? { x: lone.x, y: lone.y } : host.snapGrid(world, false);
    return { kind: "move", ids, start: world, startScreen: screen, moved: false, anchor, ieee };
  }

  /** Grid-snapped translation of a group drag (free with Shift). */
  private groupDelta(d: MoveDrag, world: Pt, free: boolean, host: ToolHost): Pt {
    return sub(host.snapGrid(sub(world, sub(d.start, d.anchor)), free), d.anchor);
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const hit = host.hitTest(ev);
    const world = host.world(ev);
    const screen = { x: ev.clientX, y: ev.clientY };
    const sel = host.selection;

    if (hit?.kind === "selrotate") {
      const box = selectionBounds(host.project, host.floor, sel);
      if (!box) return;
      const center = bboxCenter(box);
      this.drag = { kind: "rotate", ids: sel, center, from: pointerAngle(center, world), deg: 0, current: world, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "vertex") {
      this.drag = { kind: "vertex", ref: hit.ref, start: hit.pt, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "curve") {
      const e = curveEdge(host.floor, hit.ref);
      const offset = e ? sub(curveHandlePos(e), world) : { x: 0, y: 0 };
      this.drag = { kind: "curve", ref: hit.ref, startScreen: screen, moved: false, offset };
      return;
    }
    if (hit?.kind === "ridge") {
      this.drag = { kind: "ridge", roomId: hit.roomId, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "opening") {
      this.drag = { kind: "opening", wallId: hit.wallId, openingId: hit.openingId, startScreen: screen, moved: false };
      return;
    }
    if (hit?.kind === "label") {
      if (sel.length > 1 && sel.includes(hit.roomId)) {
        this.drag = this.groupDrag(sel, world, screen, host);
        return;
      }
      if (!sel.includes(hit.roomId)) host.select([hit.roomId]);
      const room = host.floor.rooms.find((r) => r.id === hit.roomId);
      const anchor = room ? roomLabelAnchor(room, host.vp.scale) : world;
      this.drag = { kind: "label", roomId: hit.roomId, startScreen: screen, moved: false, offset: sub(anchor, world) };
      return;
    }
    const id = memberId(hit);
    if (hit && id) {
      let ids = sel;
      if (ev.shiftKey) {
        if (sel.includes(id)) {
          host.select(sel.filter((s) => s !== id));
          return;
        }
        ids = [...sel, id];
        host.select(ids);
      } else if (!sel.includes(id)) {
        ids = [id];
        host.select(ids);
      }
      if (hit.kind === "device" && ids.length === 1) {
        const pl = host.project.placements[hit.ieee];
        this.drag = { kind: "device", ieee: hit.ieee, startScreen: screen, moved: false, offset: sub(world, pl) };
        return;
      }
      this.drag = this.groupDrag(ids, world, screen, host, hit.kind === "device" && !ev.shiftKey ? hit.ieee : null);
      return;
    }
    this.drag = { kind: "marquee", start: world, startScreen: screen, current: world, additive: ev.shiftKey };
  }

  private moved(ev: PointerEvent, startScreen: Pt): boolean {
    return Math.hypot(ev.clientX - startScreen.x, ev.clientY - startScreen.y) > DRAG_THRESHOLD_PX;
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const d = this.drag;
    if (!d) return;
    const world = host.world(ev);
    if (d.kind === "marquee") {
      d.current = world;
      host.redraw();
      return;
    }
    if (!d.moved && !this.moved(ev, d.startScreen)) return;
    d.moved = true;
    if (d.kind === "move") {
      host.setPreview(moveSelection(host.project, host.floor.id, d.ids, this.groupDelta(d, world, ev.shiftKey, host)));
    } else if (d.kind === "vertex") {
      this.snap = host.snap(world, { exclude: [d.start], free: ev.shiftKey });
      host.setPreview(moveVertex(host.project, host.floor.id, d.ref, this.snap.pt));
    } else if (d.kind === "device") {
      host.setPreview(updatePlacement(host.project, d.ieee, host.snapGrid(sub(world, d.offset), ev.shiftKey)));
    } else if (d.kind === "label") {
      const room = host.floor.rooms.find((r) => r.id === d.roomId);
      if (room) host.setPreview(moveRoomLabel(host.project, host.floor.id, d.roomId, labelTarget(add(world, d.offset), roomPolyline(room), host.vp.scale)));
    } else if (d.kind === "opening") {
      const offset = openingOffset(host.floor, d.wallId, d.openingId, world);
      if (offset !== null) host.setPreview(updateOpening(host.project, host.floor.id, d.wallId, d.openingId, { offset }));
    } else if (d.kind === "rotate") {
      d.current = world;
      d.deg = turnAngle(d.center, d.from, world, ev.shiftKey);
      host.setPreview(rotateSelection(host.project, host.floor.id, d.ids, d.center, d.deg));
    } else if (d.kind === "curve") {
      const e = curveEdge(host.floor, d.ref);
      if (e) host.setPreview(applyCurveHandle(host.project, host.floor.id, d.ref, e, add(world, d.offset), 8 / host.vp.scale));
    } else if (d.kind === "ridge") {
      host.setPreview(aimRidge(host.project, host.floor, d.roomId, world, ev.shiftKey));
    }
  }

  up(ev: PointerEvent, host: ToolHost): void {
    const d = this.drag;
    this.drag = null;
    this.snap = null;
    if (!d) return;
    if (d.kind === "marquee") {
      const moved = this.moved(ev, d.startScreen);
      if (!moved) {
        if (!d.additive) host.select([]);
      } else {
        host.select(marqueeSelect(host, d.start, d.current, d.additive ? host.selection : []));
      }
      host.redraw();
      return;
    }
    if (!d.moved) {
      if (d.kind === "device") host.emit("zfp-device-click", { ieee: d.ieee });
      else if (d.kind === "move" && d.ieee) host.emit("zfp-device-click", { ieee: d.ieee });
      else if (d.kind === "opening" && !host.selection.includes(d.wallId)) host.select([d.wallId]);
      return;
    }
    const world = host.world(ev);
    host.setPreview(null);
    if (d.kind === "curve") {
      const e = curveEdge(host.floor, d.ref);
      if (e) host.commit((p) => applyCurveHandle(p, host.floor.id, d.ref, e, add(world, d.offset), 8 / host.vp.scale));
      return;
    }
    if (d.kind === "ridge") {
      host.commit((p) => aimRidge(p, host.floor, d.roomId, world, ev.shiftKey));
      return;
    }
    if (d.kind === "rotate") {
      const deg = turnAngle(d.center, d.from, world, ev.shiftKey);
      if (deg) host.commit((p) => rotateSelection(p, host.floor.id, d.ids, d.center, deg));
      return;
    }
    if (d.kind === "label") {
      const room = host.floor.rooms.find((r) => r.id === d.roomId);
      if (room) {
        const target = labelTarget(add(world, d.offset), roomPolyline(room), host.vp.scale);
        host.commit((p) => moveRoomLabel(p, host.floor.id, d.roomId, target));
      }
      return;
    }
    if (d.kind === "opening") {
      const offset = openingOffset(host.floor, d.wallId, d.openingId, world);
      if (offset !== null) host.commit((p) => updateOpening(p, host.floor.id, d.wallId, d.openingId, { offset }));
      return;
    }
    if (d.kind === "move") {
      const delta = this.groupDelta(d, world, ev.shiftKey, host);
      if (delta.x || delta.y) host.commit((p) => moveSelection(p, host.floor.id, d.ids, delta));
    } else if (d.kind === "vertex") {
      const pt = host.snap(world, { exclude: [d.start], free: ev.shiftKey }).pt;
      host.commit((p) => moveVertex(p, host.floor.id, d.ref, pt));
    } else if (d.kind === "device") {
      const pt = host.snapGrid(sub(world, d.offset), ev.shiftKey);
      host.commit((p) => updatePlacement(p, d.ieee, pt));
    }
  }

  dblclick(ev: MouseEvent, host: ToolHost): void {
    const hit = host.hitTest(ev);
    if (hit?.kind === "opening") host.commit((p) => flipOpening(p, host.floor.id, hit.wallId, hit.openingId));
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    const sel = host.selection;
    if ((ev.key === "Delete" || ev.key === "Backspace") && sel.length) {
      const { geom, devices } = splitSelection(sel);
      host.commit((p) => {
        let next = removeItems(p, host.floor.id, geom);
        for (const ieee of devices) next = unplaceDevice(next, ieee);
        return next;
      });
      host.select([]);
      return true;
    }
    if (ev.key.startsWith("Arrow") && sel.length) {
      const step = host.gridSize * (ev.shiftKey ? 10 : 1);
      const delta = {
        x: ev.key === "ArrowLeft" ? -step : ev.key === "ArrowRight" ? step : 0,
        y: ev.key === "ArrowUp" ? -step : ev.key === "ArrowDown" ? step : 0,
      };
      host.commit((p) => moveSelection(p, host.floor.id, sel, delta));
      return true;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "d") {
      const walls = host.floor.walls.filter((w) => sel.includes(w.id));
      const labels = (host.floor.labels ?? []).filter((l) => sel.includes(l.id));
      if (!walls.length && !labels.length) return false;
      const off = { x: host.gridSize * 2, y: host.gridSize * 2 };
      let ids: string[] = [];
      host.commit((p) => {
        const res = addWalls(
          p,
          host.floor.id,
          walls.map((w) => ({ ...w, a: add(w.a, off), b: add(w.b, off), ...(w.curve ? { curve: add(w.curve, off) } : {}) })),
        );
        const labelIds = labels.map(() => newId());
        let next = res.project;
        labels.forEach((l, i) => {
          next = addTextLabel(next, host.floor.id, { ...l, id: labelIds[i], x: l.x + off.x, y: l.y + off.y });
        });
        ids = [...res.ids, ...labelIds];
        return next;
      });
      host.select(ids);
      return true;
    }
    if (ev.key === "Escape" && sel.length) {
      host.select([]);
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.drag = null;
    this.snap = null;
    host.setPreview(null);
  }

  overlay(host: ToolHost) {
    const d = this.drag;
    if (d?.kind === "marquee") {
      const a = host.toScreen(d.start);
      const b = host.toScreen(d.current);
      return svg`<rect class="marquee" x=${Math.min(a.x, b.x)} y=${Math.min(a.y, b.y)}
        width=${Math.abs(a.x - b.x)} height=${Math.abs(a.y - b.y)}></rect>`;
    }
    if (d?.kind === "rotate" && d.moved) {
      const c = host.toScreen(d.center);
      const m = host.toScreen(d.current);
      return svg`<line class="rubber" x1=${c.x} y1=${c.y} x2=${m.x} y2=${m.y}></line>
        <circle class="chain-pt" cx=${c.x} cy=${c.y} r="4"></circle>
        ${dimLabel(host, d.current, d.current, `${Math.round(d.deg * 10) / 10}°`)}`;
    }
    if (d?.kind === "vertex") return snapMarker(host, this.snap, true);
    return nothing;
  }
}

function marqueeSelect(host: ToolHost, a: Pt, b: Pt, base: string[]): string[] {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  const inside = (p: Pt) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
  const ids = new Set(base);
  for (const w of host.floor.walls) if (wallPolyline(w).every(inside)) ids.add(w.id);
  for (const r of host.floor.rooms) if (roomPolyline(r).every(inside)) ids.add(r.id);
  for (const it of host.floor.items ?? []) if (itemCorners(it).every(inside)) ids.add(it.id);
  if (host.labelsVisible !== false) {
    for (const l of host.floor.labels ?? []) {
      if (textLabelShown(l, host.vp.scale) && textLabelCorners(l).every(inside)) ids.add(l.id);
    }
  }
  if (!host.devicesHidden) {
    for (const [ieee, pl] of Object.entries(host.project.placements)) {
      if (pl.floorId === host.floor.id && inside(pl)) ids.add(DEVICE_PREFIX + ieee);
    }
  }
  return [...ids];
}

// ---------- walls ----------

export class WallTool implements Tool {
  readonly id = "wall" as const;
  private chain: Pt[] = [];
  private hover: SnapResult | null = null;

  cursor(): string {
    return "crosshair";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (ev.button === 2) {
      this.finish(host);
      return;
    }
    const last = this.chain[this.chain.length - 1] ?? null;
    const pt = host.snap(host.world(ev), { anchor: last, free: ev.shiftKey }).pt;
    if (!last) {
      this.chain = [pt];
      host.redraw();
      return;
    }
    if (dist(pt, last) < 1e-6) return;
    const height = clampWallHeight(host.wallHeight, host.floor.height);
    host.commit((p) =>
      addWalls(p, host.floor.id, [
        { a: last, b: pt, thickness: host.wallThickness, material: host.wallMaterial, ...(height !== undefined ? { height } : {}) },
      ]).project,
    );
    const closed = this.chain.length >= 2 && dist(pt, this.chain[0]) < 1e-6;
    if (closed) this.chain = [];
    else this.chain.push(pt);
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const last = this.chain[this.chain.length - 1] ?? null;
    this.hover = host.snap(host.world(ev), { anchor: last, free: ev.shiftKey });
    host.redraw();
  }

  up(): void {}

  dblclick(_ev: MouseEvent, host: ToolHost): void {
    this.finish(host);
  }

  private finish(host: ToolHost): void {
    this.chain = [];
    host.redraw();
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if ((ev.key === "Enter" || ev.key === "Escape") && this.chain.length) {
      this.finish(host);
      return true;
    }
    if (ev.key === "Backspace" && this.chain.length) {
      this.chain.pop();
      host.redraw();
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.chain = [];
    this.hover = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    const last = this.chain[this.chain.length - 1];
    const parts: unknown[] = [];
    if (last && this.hover) {
      parts.push(rubber(host, last, this.hover.pt, "rubber wall-preview"));
      parts.push(dimLabel(host, last, this.hover.pt));
    }
    if (last) {
      const s = host.toScreen(last);
      parts.push(svg`<circle class="chain-pt" cx=${s.x} cy=${s.y} r="4"></circle>`);
    }
    parts.push(snapMarker(host, this.hover, true));
    return svg`${parts}`;
  }
}

// ---------- rooms ----------

export class RoomTool implements Tool {
  readonly id = "room" as const;
  private pts: Pt[] = [];
  private hover: SnapResult | null = null;
  /** wall-enclosed region (without a room yet) under the cursor while no outline is being drawn */
  private face: Pt[] | null = null;
  /** `pts.length` before each of the last two presses; a double-click that began on an empty outline has 0 first */
  private before: number[] = [];

  get hoveredFace(): Pt[] | null {
    return this.face;
  }

  cursor(): string {
    return "crosshair";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    this.before = [...this.before.slice(-1), this.pts.length];
    this.face = null;
    const pt = host.snap(host.world(ev), { anchor: this.pts[this.pts.length - 1] ?? null, free: ev.shiftKey }).pt;
    const tol = 10 / host.vp.scale;
    if (this.pts.length >= 3 && dist(pt, this.pts[0]) <= tol) {
      this.close(host);
      return;
    }
    if (this.pts.length && dist(pt, this.pts[this.pts.length - 1]) < 1e-6) return;
    this.pts.push(pt);
    host.redraw();
  }

  private faceUnder(host: ToolHost, world: Pt): Pt[] | null {
    return faceAt(facesWithoutRoom(floorFaces(host.floor.walls), host.floor.rooms), world);
  }

  private close(host: ToolHost): void {
    if (this.pts.length < 3) return;
    this.create(host, this.pts);
  }

  /** Adds a room with the next default name ("Room N") and selects it. */
  private create(host: ToolHost, pts: Pt[]): void {
    const name = `${host.t("inspector.room")} ${host.floor.rooms.length + 1}`;
    let id = "";
    host.commit((p) => {
      const res = addRoom(p, host.floor.id, name, pts);
      id = res.id;
      return res.project;
    });
    this.pts = [];
    if (id) host.select([id]);
    host.redraw();
  }

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snap(host.world(ev), { anchor: this.pts[this.pts.length - 1] ?? null, free: ev.shiftKey });
    this.face = this.pts.length ? null : this.faceUnder(host, host.world(ev));
    host.redraw();
  }

  up(): void {}

  dblclick(ev: MouseEvent, host: ToolHost): void {
    // both presses of this double-click started from an empty outline: fill the region under the cursor
    if (this.before.length === 2 && this.before[0] === 0) {
      const face = this.faceUnder(host, host.world(ev));
      if (face) {
        this.face = null;
        this.before = [];
        this.create(host, face);
        return;
      }
      this.pts = [];
      this.before = [];
      host.redraw();
      return;
    }
    this.close(host);
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Enter" && this.pts.length >= 3) {
      this.close(host);
      return true;
    }
    if (ev.key === "Escape" && this.pts.length) {
      this.pts = [];
      host.redraw();
      return true;
    }
    if (ev.key === "Backspace" && this.pts.length) {
      this.pts.pop();
      host.redraw();
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.pts = [];
    this.hover = null;
    this.face = null;
    this.before = [];
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.pts.length) {
      const face = this.face
        ? svg`<polygon class="face-hover" points=${this.face.map((pt) => {
            const s = host.toScreen(pt);
            return `${s.x},${s.y}`;
          }).join(" ")}></polygon>`
        : nothing;
      return svg`${face}${snapMarker(host, this.hover, true)}`;
    }
    const all = this.hover ? [...this.pts, this.hover.pt] : this.pts;
    const pts = all.map((p) => host.toScreen(p));
    const area = all.length >= 3 ? polygonArea(all) : 0;
    const first = pts[0];
    const edges: SVGTemplateResult[] = [];
    for (let i = 0; i < all.length - 1; i++) edges.push(dimLabel(host, all[i], all[i + 1]));
    if (all.length >= 3) edges.push(dimLabel(host, all[all.length - 1], all[0]));
    return svg`
      <polygon class="room-preview" points=${pts.map((p) => `${p.x},${p.y}`).join(" ")}></polygon>
      ${this.pts.length >= 3 ? svg`<circle class="close-target" cx=${first.x} cy=${first.y} r="9"></circle>` : nothing}
      ${edges}
      ${area > 0 ? dimLabel(host, all[0], all[Math.floor(all.length / 2)], `${area.toFixed(1)} m²`) : nothing}
      ${snapMarker(host, this.hover, true)}`;
  }
}

// ---------- doors ----------

export class DoorTool implements Tool {
  readonly id = "door" as const;
  private hoverWallId: string | null = null;
  private hoverOffset = 0.5;
  private hoverValid = false;

  cursor(): string {
    return this.hoverWallId && this.hoverValid ? "copy" : "not-allowed";
  }

  private nearestWall(host: ToolHost, world: Pt): { wall: Wall; offset: number } | null {
    let best: { wall: Wall; offset: number; d: number } | null = null;
    for (const wall of host.floor.walls) {
      if (wall.curve) continue;
      const proj = projectOnSegment(world, wall.a, wall.b);
      const d = dist(proj, world);
      const tol = wall.thickness / 2 + 10 / host.vp.scale;
      if (d <= tol && (!best || d < best.d)) best = { wall, offset: proj.t, d };
    }
    if (!best) return null;
    // keep the default-width door inside the wall instead of hanging past an end
    const length = dist(best.wall.a, best.wall.b);
    const halfT = length > 0 ? Math.min(0.5, DEFAULT_DOOR_WIDTH / 2 / length) : 0.5;
    return { wall: best.wall, offset: Math.min(1 - halfT, Math.max(halfT, best.offset)) };
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (ev.button !== 0) return;
    const hit = this.nearestWall(host, host.world(ev));
    if (!hit) return;
    let id: string | null = null;
    host.commit((p) => {
      const res = addOpening(p, host.floor.id, hit.wall.id, hit.offset);
      id = res.id;
      return res.project;
    });
    if (id) host.select([hit.wall.id]);
    this.hoverValid = false;
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const hit = this.nearestWall(host, host.world(ev));
    this.hoverWallId = hit?.wall.id ?? null;
    this.hoverOffset = hit?.offset ?? 0.5;
    this.hoverValid = !!hit && addOpening(host.project, host.floor.id, hit.wall.id, hit.offset).id !== null;
    host.redraw();
  }

  up(): void {}

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.hoverWallId = null;
    this.hoverValid = false;
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.hoverWallId || !this.hoverValid) return nothing;
    const wall = host.floor.walls.find((w) => w.id === this.hoverWallId);
    if (!wall) return nothing;
    const s = host.toScreen(lerp(wall.a, wall.b, this.hoverOffset));
    return svg`<circle class="door-hover" cx=${s.x} cy=${s.y} r="6"></circle>`;
  }
}

// ---------- skylights ----------

export class SkylightTool implements Tool {
  readonly id = "skylight" as const;
  private start: Pt | null = null;
  private current: Pt | null = null;

  private room(host: ToolHost): Room | undefined {
    return host.floor.rooms.find((r) => host.selection.includes(r.id) && r.roof);
  }

  cursor(host: ToolHost): string {
    return this.room(host) ? "crosshair" : "not-allowed";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (ev.button !== 0 || !this.room(host)) return;
    this.start = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    this.current = this.start;
  }

  move(ev: PointerEvent, host: ToolHost): void {
    if (!this.start) return;
    this.current = host.snap(host.world(ev), { gridOnly: true, free: ev.shiftKey }).pt;
    host.redraw();
  }

  private corners(): Pt[] | null {
    if (!this.start || !this.current) return null;
    const x0 = Math.min(this.start.x, this.current.x);
    const x1 = Math.max(this.start.x, this.current.x);
    const y0 = Math.min(this.start.y, this.current.y);
    const y1 = Math.max(this.start.y, this.current.y);
    if (x1 - x0 < 0.1 || y1 - y0 < 0.1) return null;
    return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  }

  up(_ev: PointerEvent, host: ToolHost): void {
    const room = this.room(host);
    const pts = this.corners();
    this.start = this.current = null;
    host.redraw();
    if (!room || !pts) return;
    if (!rectFitsOutline(pts, roomPolyline(room))) return;
    host.commit((p) => addRoofOpening(p, host.floor.id, room.id, pts).project);
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Escape" && this.start) {
      this.cancel(host);
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.start = this.current = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    const pts = this.corners();
    if (!pts) return nothing;
    const s = pts.map((pt) => host.toScreen(pt));
    return svg`<polygon class="skylight-preview" points=${s.map((q) => `${q.x},${q.y}`).join(" ")}></polygon>`;
  }
}

// ---------- furniture ----------

export class ItemTool implements Tool {
  readonly id = "item" as const;
  private hover: Pt | null = null;

  cursor(): string {
    return "copy";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (ev.button !== 0) return;
    const pt = host.snapGrid(host.world(ev), ev.shiftKey);
    const type = host.itemType;
    let id = "";
    host.commit((p) => {
      const res = addItem(p, host.floor.id, type, pt, host.t(`item.${type}`));
      id = res.id;
      return res.project;
    });
    if (id) host.select([id]);
  }

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snapGrid(host.world(ev), ev.shiftKey);
    host.redraw();
  }

  up(): void {}

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.hover = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.hover) return nothing;
    const def = ITEM_CATALOG[host.itemType];
    const c = host.toScreen(this.hover);
    const w = def.width * host.vp.scale;
    const h = def.depth * host.vp.scale;
    return svg`<rect class="item-ghost" x=${c.x - w / 2} y=${c.y - h / 2} width=${w} height=${h} rx="3"></rect>`;
  }
}

// ---------- text labels ----------

export class TextTool implements Tool {
  readonly id = "text" as const;
  private hover: Pt | null = null;
  private placed: string | null = null;

  cursor(): string {
    return "text";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    if (ev.button !== 0) return;
    const pt = host.snapGrid(host.world(ev), ev.shiftKey);
    const id = newId();
    const text = host.t("text.default");
    host.commit((p) => addTextLabel(p, host.floor.id, { id, text, x: pt.x, y: pt.y, size: DEFAULT_TEXT_SIZE, rotation: 0 }));
    host.select([id]);
    this.placed = id;
  }

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snapGrid(host.world(ev), ev.shiftKey);
    host.redraw();
  }

  up(_ev: PointerEvent, host: ToolHost): void {
    const id = this.placed;
    this.placed = null;
    // on release, not press: the press's own mousedown would steal focus back to the canvas
    if (id) host.emit("zfp-text-placed", { id });
  }

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.placed = null;
    this.hover = null;
    host.redraw();
  }

  overlay(host: ToolHost) {
    if (!this.hover) return nothing;
    const ghost: TextLabel = {
      id: "",
      text: host.t("text.default"),
      x: this.hover.x,
      y: this.hover.y,
      size: DEFAULT_TEXT_SIZE,
      rotation: 0,
    };
    const pts = textLabelCorners(ghost).map((pt) => host.toScreen(pt));
    return svg`<polygon class="text-ghost" points=${pts.map((q) => `${q.x},${q.y}`).join(" ")}></polygon>`;
  }
}

// ---------- two-point tools (measure / calibrate) ----------

class TwoPointTool implements Tool {
  protected a: Pt | null = null;
  protected b: Pt | null = null;
  protected hover: SnapResult | null = null;
  protected done = false;

  constructor(readonly id: "measure" | "calibrate") {}

  cursor(): string {
    return "crosshair";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const pt = host.snap(host.world(ev), { anchor: this.done ? null : this.a, free: ev.shiftKey || this.id === "calibrate" }).pt;
    if (!this.a || this.done) {
      this.a = pt;
      this.b = null;
      this.done = false;
    } else {
      this.b = pt;
      this.done = true;
      this.complete(host);
    }
    host.redraw();
  }

  protected complete(_host: ToolHost): void {}

  move(ev: PointerEvent, host: ToolHost): void {
    this.hover = host.snap(host.world(ev), { anchor: this.done ? null : this.a, free: ev.shiftKey || this.id === "calibrate" });
    host.redraw();
  }

  up(): void {}

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Escape" && this.a) {
      this.cancel(host);
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.a = this.b = null;
    this.hover = null;
    this.done = false;
    host.redraw();
  }

  overlay(host: ToolHost) {
    const end = this.b ?? (this.a && !this.done ? this.hover?.pt : null);
    if (!this.a) return snapMarker(host, this.hover, true);
    const sa = host.toScreen(this.a);
    return svg`
      ${end ? rubber(host, this.a, end, "rubber measure") : nothing}
      <circle class="chain-pt" cx=${sa.x} cy=${sa.y} r="4"></circle>
      ${end ? svg`<circle class="chain-pt" cx=${host.toScreen(end).x} cy=${host.toScreen(end).y} r="4"></circle>` : nothing}
      ${end ? dimLabel(host, this.a, end) : nothing}
      ${this.done ? nothing : snapMarker(host, this.hover, true)}`;
  }
}

export class MeasureTool extends TwoPointTool {
  constructor() {
    super("measure");
  }
}

export class CalibrateTool extends TwoPointTool {
  constructor() {
    super("calibrate");
  }

  protected complete(host: ToolHost): void {
    if (this.a && this.b && dist(this.a, this.b) > 1e-3) {
      host.emit("zfp-calibrate", { a: this.a, b: this.b });
    }
  }
}

// ---------- pan / image move ----------

export class PanTool implements Tool {
  readonly id = "pan" as const;
  cursor(): string {
    return "grab";
  }
  down(): void {}
  move(): void {}
  up(): void {}
  key(): boolean {
    return false;
  }
  cancel(): void {}
  overlay() {
    return nothing;
  }
}

export class ImageTool implements Tool {
  readonly id = "image" as const;
  private drag: { start: Pt; origin: Pt } | null = null;

  cursor(): string {
    return this.drag ? "grabbing" : "move";
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const bg = host.floor.background;
    if (!bg) return;
    this.drag = { start: host.world(ev), origin: { x: bg.x, y: bg.y } };
  }

  private target(ev: PointerEvent, host: ToolHost): Pt | null {
    if (!this.drag) return null;
    const w = host.world(ev);
    return { x: this.drag.origin.x + w.x - this.drag.start.x, y: this.drag.origin.y + w.y - this.drag.start.y };
  }

  private withBg(p: Project, host: ToolHost, pos: Pt): Project {
    return {
      ...p,
      floors: p.floors.map((f) =>
        f.id === host.floor.id && f.background ? { ...f, background: { ...f.background, ...pos } } : f,
      ),
    };
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const pos = this.target(ev, host);
    if (pos) host.setPreview(this.withBg(host.project, host, pos));
  }

  up(ev: PointerEvent, host: ToolHost): void {
    const pos = this.target(ev, host);
    this.drag = null;
    host.setPreview(null);
    if (pos) host.commit((p) => this.withBg(p, host, pos));
  }

  key(): boolean {
    return false;
  }

  cancel(host: ToolHost): void {
    this.drag = null;
    host.setPreview(null);
  }

  overlay() {
    return nothing;
  }
}

type CropRect = { x: number; y: number; w: number; h: number };
type CropHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "move";

const MIN_CROP_PX = 2;

/**
 * Clamp a crop rect (image pixels) to the image bounds. Returns null when nothing
 * of the image is left, undefined when the rect covers the whole image (no crop).
 */
export function resolveCrop(r: CropRect, width: number, height: number): CropRect | undefined | null {
  if (![r.x, r.y, r.w, r.h].every(Number.isFinite)) return null;
  const x0 = Math.max(0, r.x);
  const y0 = Math.max(0, r.y);
  const x1 = Math.min(width, r.x + r.w);
  const y1 = Math.min(height, r.y + r.h);
  if (x1 - x0 <= 0 || y1 - y0 <= 0) return null;
  const crop = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  const full = crop.x <= 0.5 && crop.y <= 0.5 && crop.w >= width - 0.5 && crop.h >= height - 0.5;
  return full ? undefined : crop;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class CropTool implements Tool {
  readonly id = "crop" as const;
  private rect: CropRect | null = null;
  private drag: { handle: CropHandle; start: Pt; origin: CropRect } | null = null;

  private seed(host: ToolHost): CropRect | null {
    const bg = host.floor.background;
    if (!bg) return null;
    return bg.crop ? { ...bg.crop } : { x: 0, y: 0, w: bg.width, h: bg.height };
  }

  cursor(): string {
    return this.drag ? "grabbing" : "crosshair";
  }

  /** World position of the image's top-left pixel (bg.x/y is the top-left of the cropped area). */
  private imageOrigin(host: ToolHost): Pt {
    return backgroundOrigin(host.floor.background!);
  }

  /** Pointer position in image-pixel space. */
  private toImagePx(host: ToolHost, world: Pt): Pt {
    const bg = host.floor.background!;
    const o = this.imageOrigin(host);
    return { x: (world.x - o.x) / bg.scale, y: (world.y - o.y) / bg.scale };
  }

  down(ev: PointerEvent, host: ToolHost): void {
    const bg = host.floor.background;
    if (!bg) return;
    if (!this.rect) this.rect = this.seed(host);
    if (!this.rect) return;
    const px = this.toImagePx(host, host.world(ev));
    const tol = 10 / (host.vp.scale * bg.scale);
    const r = this.rect;
    const near = (a: number, b: number) => Math.abs(a - b) <= tol;
    const inX = px.x >= r.x - tol && px.x <= r.x + r.w + tol;
    const inY = px.y >= r.y - tol && px.y <= r.y + r.h + tol;
    const onLeft = inY && near(px.x, r.x);
    const onRight = inY && near(px.x, r.x + r.w);
    const onTop = inX && near(px.y, r.y);
    const onBottom = inX && near(px.y, r.y + r.h);
    let handle: CropHandle;
    if (onLeft && onTop) handle = "nw";
    else if (onRight && onTop) handle = "ne";
    else if (onLeft && onBottom) handle = "sw";
    else if (onRight && onBottom) handle = "se";
    else if (onTop) handle = "n";
    else if (onBottom) handle = "s";
    else if (onLeft) handle = "w";
    else if (onRight) handle = "e";
    else if (px.x > r.x && px.x < r.x + r.w && px.y > r.y && px.y < r.y + r.h) handle = "move";
    else return;
    this.drag = { handle, start: px, origin: { ...r } };
  }

  private resized(px: Pt, width: number, height: number): CropRect | null {
    if (!this.drag) return null;
    const { handle, origin } = this.drag;
    const dx = px.x - this.drag.start.x;
    const dy = px.y - this.drag.start.y;
    if (handle === "move") {
      return {
        x: clamp(origin.x + dx, 0, Math.max(0, width - origin.w)),
        y: clamp(origin.y + dy, 0, Math.max(0, height - origin.h)),
        w: origin.w,
        h: origin.h,
      };
    }
    let left = origin.x;
    let right = origin.x + origin.w;
    let top = origin.y;
    let bottom = origin.y + origin.h;
    if (handle.includes("w")) left = clamp(left + dx, 0, right - MIN_CROP_PX);
    if (handle.includes("e")) right = clamp(right + dx, left + MIN_CROP_PX, width);
    if (handle.includes("n")) top = clamp(top + dy, 0, bottom - MIN_CROP_PX);
    if (handle.includes("s")) bottom = clamp(bottom + dy, top + MIN_CROP_PX, height);
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  move(ev: PointerEvent, host: ToolHost): void {
    const bg = host.floor.background;
    if (!this.drag || !bg) return;
    const next = this.resized(this.toImagePx(host, host.world(ev)), bg.width, bg.height);
    if (next) this.rect = next;
    host.redraw();
  }

  up(): void {
    this.drag = null;
  }

  dblclick(_ev: MouseEvent, host: ToolHost): void {
    if (this.rect) this.commit(host);
  }

  key(ev: KeyboardEvent, host: ToolHost): boolean {
    if (ev.key === "Enter" && this.rect) {
      this.commit(host);
      return true;
    }
    if (ev.key === "Escape") {
      this.rect = null;
      host.redraw();
      return true;
    }
    return false;
  }

  cancel(host: ToolHost): void {
    this.drag = null;
    this.rect = null;
    host.redraw();
  }

  private commit(host: ToolHost): void {
    const bg = host.floor.background;
    if (!bg || !this.rect) return;
    const crop = resolveCrop(this.rect, bg.width, bg.height);
    this.drag = null;
    this.rect = null;
    if (crop === null) return;
    const prev = bg.crop;
    const same = crop === undefined
      ? !prev
      : !!prev && prev.x === crop.x && prev.y === crop.y && prev.w === crop.w && prev.h === crop.h;
    if (same) {
      host.redraw();
      return;
    }
    host.commit((p) => setBackgroundCrop(p, host.floor.id, crop));
  }

  overlay(host: ToolHost) {
    const bg = host.floor.background;
    if (!bg) return nothing;
    const r = this.rect ?? this.seed(host);
    if (!r) return nothing;
    const o = this.imageOrigin(host);
    const topLeft = host.toScreen({ x: o.x + r.x * bg.scale, y: o.y + r.y * bg.scale });
    const w = r.w * bg.scale * host.vp.scale;
    const h = r.h * bg.scale * host.vp.scale;
    const handles: [number, number][] = [
      [0, 0], [0.5, 0], [1, 0],
      [0, 0.5], [1, 0.5],
      [0, 1], [0.5, 1], [1, 1],
    ];
    return svg`
      <mask id="zfp-crop-mask" maskUnits="userSpaceOnUse" x="-100000" y="-100000" width="200000" height="200000">
        <rect x="-100000" y="-100000" width="200000" height="200000" fill="white"></rect>
        <rect x=${topLeft.x} y=${topLeft.y} width=${w} height=${h} fill="black"></rect></mask>
      <rect class="crop-dim" x="-100000" y="-100000" width="200000" height="200000" mask="url(#zfp-crop-mask)"></rect>
      <rect class="crop-rect" x=${topLeft.x} y=${topLeft.y} width=${w} height=${h}></rect>
      ${handles.map(
        ([fx, fy]) => svg`<rect class="crop-handle"
        x=${topLeft.x + w * fx - 5} y=${topLeft.y + h * fy - 5} width="10" height="10" rx="2"></rect>`,
      )}
    `;
  }
}

export function createTool(id: ToolId): Tool {
  switch (id) {
    case "wall":
      return new WallTool();
    case "room":
      return new RoomTool();
    case "measure":
      return new MeasureTool();
    case "calibrate":
      return new CalibrateTool();
    case "pan":
      return new PanTool();
    case "image":
      return new ImageTool();
    case "crop":
      return new CropTool();
    case "door":
      return new DoorTool();
    case "item":
      return new ItemTool();
    case "text":
      return new TextTool();
    case "skylight":
      return new SkylightTool();
    default:
      return new SelectTool();
  }
}

/** Place a device at a world point (used by drag-and-drop and place mode). Callers snap `pt` first. */
export function placeAt(p: Project, ieee: string, floorId: string, pt: Pt): Project {
  const existing = p.placements[ieee];
  return placeDevice(p, ieee, {
    floorId,
    x: pt.x,
    y: pt.y,
    height: existing?.height ?? 1,
    ...(existing?.txPower !== undefined ? { txPower: existing.txPower } : {}),
  });
}
