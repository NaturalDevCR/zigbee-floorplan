import { halfWallHeight, wallPolyline, wallSegmentsExcludingOpenings } from "../geometry";
import { materialDb } from "../materials";
import { WallGrid, type Segment } from "../spatial-grid";
import type { Calibration, DeviceType, Floor, Project, Pt, RfSettings, Wall } from "../types";

export const DEFAULT_RF: RfSettings = {
  pathLossExponent: 2.2,
  refLoss1m: 40,
  rxSensitivity: -100,
  defaultTx: { Coordinator: 5, Router: 5, EndDevice: 3 },
  materials: {},
  autoCalibrate: true,
};

/** Receiver height used for coverage maps, meters above the floor. */
export const RX_HEIGHT = 1;
const MIN_DISTANCE = 0.5;

/** Approximate LQI → RSSI mapping (chip specific in reality). */
export const lqiToRssi = (lqi: number): number => -100 + (lqi * 60) / 255;
export const rssiToLqi = (rssi: number): number => ((rssi + 100) * 255) / 60;

export interface ModelParams {
  exponent: number;
  /** total loss at 1 m including calibration offset */
  refLoss: number;
}

export function modelParams(settings: RfSettings, cal: Calibration | null): ModelParams {
  if (cal?.applied && settings.autoCalibrate) {
    return { exponent: cal.exponent, refLoss: settings.refLoss1m + cal.offsetDb };
  }
  return { exponent: settings.pathLossExponent, refLoss: settings.refLoss1m };
}

export interface Node3 {
  ieee: string;
  type: DeviceType;
  floorId: string;
  pos: Pt;
  /** height above the floor, meters */
  height: number;
  tx: number;
}

interface FloorInfo {
  floor: Floor;
  order: number;
  grid: WallGrid<RfSegment>;
  buildingId: string;
  /** offset from the floor's local coordinates to site coordinates */
  offset: Pt;
}

const shift = (p: Pt, o: Pt): Pt => ({ x: p.x + o.x, y: p.y + o.y });

/** Copy of a floor with its geometry moved into site coordinates. */
function toSite(floor: Floor, o: Pt): Floor {
  if (!o.x && !o.y) return floor;
  return {
    ...floor,
    walls: floor.walls.map((w) => ({ ...w, a: shift(w.a, o), b: shift(w.b, o), ...(w.curve ? { curve: shift(w.curve, o) } : {}) })),
    rooms: floor.rooms.map((r) => ({
      ...r,
      points: r.points.map((pt) => shift(pt, o)),
      ...(r.curves ? { curves: r.curves.map((c) => (c ? shift(c, o) : null)) } : {}),
    })),
  };
}

/** A straight piece of wall material as the RF model sees it. `top` is the absolute height
 * of its top edge (floor elevation + wall height), +∞ for a full-height wall. */
export interface RfSegment extends Wall {
  top: number;
}

/** Straight pieces of a wall that carry material: curved walls are sampled, door spans are cut out. */
function rfSegments(w: Wall, floor: Floor): RfSegment[] {
  const h = halfWallHeight(w, floor);
  const top = h === null ? Infinity : floor.elevation + h;
  if (w.curve) {
    const pts = wallPolyline(w);
    const out: RfSegment[] = [];
    for (let i = 0; i < pts.length - 1; i++) out.push({ ...w, a: pts[i], b: pts[i + 1], top });
    return out;
  }
  return wallSegmentsExcludingOpenings(w).map((seg) => ({ ...w, ...seg, top }));
}

/** Absolute height of the ray from→to (rising linearly from z0 to z1) where it crosses `seg`.
 * A ray running along the segment reports its lowest point. */
export function rayZAt(from: Pt, to: Pt, seg: Segment, z0: number, z1: number): number {
  if (z0 === z1) return z0;
  const rx = to.x - from.x;
  const ry = to.y - from.y;
  const sx = seg.b.x - seg.a.x;
  const sy = seg.b.y - seg.a.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return Math.min(z0, z1);
  const t = ((seg.a.x - from.x) * sy - (seg.a.y - from.y) * sx) / den;
  return z0 + (z1 - z0) * Math.min(1, Math.max(0, t));
}

/**
 * Everything is computed in site coordinates: each building's floors are
 * offset by the building position, so buildings shadow each other through
 * their exterior walls. Slabs only attenuate between floors of the same
 * building.
 */
export class RfScene {
  readonly floors = new Map<string, FloorInfo>();
  /** floors of each building, lowest level first */
  private readonly stacks = new Map<string, Floor[]>();
  /** every placed device that exists in the network */
  readonly nodes = new Map<string, Node3>();
  /** routers + coordinator */
  readonly emitters: Node3[] = [];
  readonly settings: RfSettings;

  constructor(project: Project, deviceTypes: Map<string, DeviceType>) {
    this.settings = project.settings;
    const offsets = new Map((project.buildings ?? []).map((b) => [b.id, { x: b.x, y: b.y }]));
    for (const floor of [...project.floors].sort((a, b) => a.level - b.level)) {
      const stack = this.stacks.get(floor.buildingId) ?? [];
      stack.push(floor);
      this.stacks.set(floor.buildingId, stack);
    }
    for (const [buildingId, stack] of this.stacks) {
      const offset = offsets.get(buildingId) ?? { x: 0, y: 0 };
      stack.forEach((raw, order) => {
        const floor = toSite(raw, offset);
        this.floors.set(raw.id, {
          floor,
          order,
          grid: new WallGrid(floor.walls.flatMap((w) => rfSegments(w, floor)), 1),
          buildingId,
          offset,
        });
      });
    }
    for (const [ieee, pl] of Object.entries(project.placements)) {
      const type = deviceTypes.get(ieee);
      const info = this.floors.get(pl.floorId);
      if (!type || !info) continue;
      const node: Node3 = {
        ieee,
        type,
        floorId: pl.floorId,
        pos: shift(pl, info.offset),
        height: pl.height ?? RX_HEIGHT,
        tx: pl.txPower ?? txDefault(this.settings, type),
      };
      this.nodes.set(ieee, node);
      if (type === "Coordinator" || type === "Router") this.emitters.push(node);
    }
  }

  /** Offset that turns a floor's local coordinates into site coordinates. */
  offsetOf(floorId: string): Pt {
    return this.floors.get(floorId)?.offset ?? { x: 0, y: 0 };
  }

  absZ(floorId: string, height: number): number {
    return (this.floors.get(floorId)?.floor.elevation ?? 0) + height;
  }

  /** Wall + slab attenuation between two points (dB). `fromH`/`toH` are heights above each
   * point's floor; a half wall only counts where the ray passes at or below its top. */
  obstruction(fromFloor: string, from: Pt, toFloor: string, to: Pt, fromH = RX_HEIGHT, toH = RX_HEIGHT): number {
    const a = this.floors.get(fromFloor);
    const b = this.floors.get(toFloor);
    if (!a || !b) return 0;
    const z0 = a.floor.elevation + fromH;
    const z1 = b.floor.elevation + toH;
    let loss = this.addWallLoss(0, b.grid, from, to, z0, z1);
    if (a !== b) {
      loss = this.addWallLoss(loss, a.grid, from, to, z0, z1);
      if (a.buildingId === b.buildingId) {
        const stack = this.stacks.get(a.buildingId)!;
        const lo = Math.min(a.order, b.order);
        const hi = Math.max(a.order, b.order);
        for (let i = lo + 1; i <= hi; i++) loss += materialDb(this.settings, stack[i].slab);
      }
    }
    return loss;
  }

  /** `loss` plus the material of every segment the ray crosses at or below its top. Adds in
   * crossing order onto the running total, so full walls sum exactly as they always did. */
  private addWallLoss(loss: number, grid: WallGrid<RfSegment>, from: Pt, to: Pt, z0: number, z1: number): number {
    for (const w of grid.crossed(from, to)) {
      if (w.top !== Infinity && rayZAt(from, to, w, z0, z1) > w.top) continue;
      loss += materialDb(this.settings, w.material);
    }
    return loss;
  }

  distance(fromFloor: string, from: Pt, fromH: number, toFloor: string, to: Pt, toH: number): number {
    const dz = this.absZ(toFloor, toH) - this.absZ(fromFloor, fromH);
    return Math.max(MIN_DISTANCE, Math.hypot(to.x - from.x, to.y - from.y, dz));
  }

  /** Estimated RSSI (dBm) at a point from an emitter. */
  rssi(e: Node3, floorId: string, pt: Pt, height: number, p: ModelParams): number {
    const d = this.distance(e.floorId, e.pos, e.height, floorId, pt, height);
    return e.tx - p.refLoss - 10 * p.exponent * Math.log10(d) - this.obstruction(e.floorId, e.pos, floorId, pt, e.height, height);
  }

  /** Free-space upper bound, used to prune expensive wall checks. */
  rssiUpperBound(e: Node3, floorId: string, pt: Pt, height: number, p: ModelParams): number {
    const d = this.distance(e.floorId, e.pos, e.height, floorId, pt, height);
    return e.tx - p.refLoss - 10 * p.exponent * Math.log10(d);
  }

  bestRssi(floorId: string, pt: Pt, height: number, p: ModelParams, exclude?: string): number {
    let best = -Infinity;
    for (const e of this.emitters) {
      if (e.ieee === exclude) continue;
      if (this.rssiUpperBound(e, floorId, pt, height, p) <= best) continue;
      const v = this.rssi(e, floorId, pt, height, p);
      if (v > best) best = v;
    }
    return best;
  }
}

export function txDefault(settings: RfSettings, type: DeviceType): number {
  if (type === "Unknown") return settings.defaultTx.EndDevice;
  return settings.defaultTx[type];
}
