export interface Pt {
  x: number;
  y: number;
}

export type MaterialId =
  | "drywall"
  | "wood"
  | "glass"
  | "glass_lowe"
  | "brick"
  | "block"
  | "concrete"
  | "reinforced"
  | "metal"
  | "slab_wood"
  | "slab_concrete";

export interface Wall {
  id: string;
  a: Pt;
  b: Pt;
  thickness: number;
  material: MaterialId;
  openings?: Opening[];
  /** quadratic Bézier control point (world coords); absent = straight */
  curve?: Pt;
  /** meters above the floor; absent = full height (the floor's `height`) */
  height?: number;
}

export interface Opening {
  id: string;
  /** 0..1 fraction of the wall's length, from a to b */
  offset: number;
  /** meters */
  width: number;
  material: MaterialId;
  swing: "left" | "right" | "none";
  /** leaf opens to the other side of the wall; absent = false */
  flip?: boolean;
}

export type RoofShape = "flat" | "shed" | "gable";

/** A skylight drawn on the plan; documentation only. */
export interface RoofOpening {
  id: string;
  points: Pt[];
}

/** Ceiling description for the 2D plan; never used by the RF model. */
export interface Roof {
  shape: RoofShape;
  /** meters, at the eave(s) — also the flat height */
  lowHeight: number;
  /** meters, at the ridge / high edge */
  highHeight: number;
  /** direction of the ridge line, degrees, 0 = along +x */
  ridgeAngleDeg: number;
  openings?: RoofOpening[];
}

export interface Room {
  id: string;
  name: string;
  points: Pt[];
  /** world coords; absent = auto-placed near the top-left corner */
  labelPos?: Pt;
  /** curves[i] bows the edge points[i] → points[(i + 1) % n]; null = straight */
  curves?: (Pt | null)[];
  roof?: Roof;
}

export type ItemType = "chair" | "table" | "sofa" | "bed" | "firepit" | "generic";

/** A piece of furniture: an oriented rectangle centered on (x, y). */
export interface Item {
  id: string;
  type: ItemType;
  name: string;
  x: number;
  y: number;
  /** meters, along the item's own x axis */
  width: number;
  /** meters, along the item's own y axis */
  depth: number;
  /** degrees, clockwise (SVG convention) */
  rotation: number;
}

/** Free text drawn on the plan in world units; documentation only. */
export interface TextLabel {
  id: string;
  text: string;
  /** world coords of the text's center */
  x: number;
  y: number;
  /** text height in meters */
  size: number;
  /** degrees, clockwise (SVG convention) */
  rotation: number;
}

export interface FloorBackground {
  imageId: string;
  /** natural size in pixels */
  width: number;
  height: number;
  x: number;
  y: number;
  /** meters per image pixel */
  scale: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  /** image-pixel-space crop rect; absent = full image */
  crop?: { x: number; y: number; w: number; h: number };
}

/** A building or zone; its floors use local coordinates offset by (x, y) on the site. */
export interface Building {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  /** shown in the site view */
  visible: boolean;
}

export interface Floor {
  id: string;
  buildingId: string;
  name: string;
  level: number;
  elevation: number;
  height: number;
  slab: MaterialId;
  walls: Wall[];
  rooms: Room[];
  background?: FloorBackground;
  /** another floor's id, shown as a dim alignment reference; never rendered interactively */
  ghostFloorId?: string;
  items?: Item[];
  labels?: TextLabel[];
}

export interface Placement {
  floorId: string;
  x: number;
  y: number;
  /** meters above the floor */
  height: number;
  /** dBm override */
  txPower?: number;
}

/** Result of fitting the path-loss model to real link quality. */
export interface Calibration {
  applied: boolean;
  offsetDb: number;
  exponent: number;
  rmse: number | null;
  samples: number;
}

export interface RfSettings {
  pathLossExponent: number;
  refLoss1m: number;
  rxSensitivity: number;
  defaultTx: { Coordinator: number; Router: number; EndDevice: number };
  materials: Partial<Record<MaterialId, number>>;
  autoCalibrate: boolean;
}

export interface Project {
  version: 1;
  buildings: Building[];
  floors: Floor[];
  placements: Record<string, Placement>;
  settings: RfSettings;
}

export type DeviceType = "Coordinator" | "Router" | "EndDevice" | "Unknown";

export interface ZDevice {
  ieee: string;
  name: string;
  type: DeviceType;
  model: string | null;
  vendor: string | null;
  description: string | null;
  power_source: string | null;
  network_address: number | null;
  interview_completed: boolean;
  supported: boolean;
  available: boolean | null;
  lqi: number | null;
  battery: number | null;
  last_seen: string | null;
  ha_device_id: string | null;
}

export interface ZLink {
  a: string;
  b: string;
  lqi: number | null;
  lqi_ab: number | null;
  lqi_ba: number | null;
  relationship: "tree" | "sibling" | "other";
  parent: string | null;
  depth: number | null;
}

export interface ScanState {
  status: "idle" | "scanning" | "error";
  last_scan: string | null;
  error: string | null;
}

export interface NetworkState {
  bridge_online: boolean | null;
  devices: ZDevice[];
  links: ZLink[];
  scan: ScanState;
}
