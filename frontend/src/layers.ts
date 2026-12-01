/** Which overlays the plan view draws. */
export interface Layers {
  heatmap: boolean;
  /** device markers and their names; off also hides links and suggestions */
  devices: boolean;
  links: boolean;
  /** room names, free text labels, device names, link LQI numbers */
  labels: boolean;
  /** wall lengths/heights, room areas, areas of wall-enclosed regions */
  measurements: boolean;
  background: boolean;
  suggestions: boolean;
  ghost: boolean;
  roof: boolean;
}

export const DEFAULT_LAYERS: Layers = {
  heatmap: true,
  devices: true,
  links: true,
  labels: true,
  measurements: true,
  background: true,
  suggestions: true,
  ghost: true,
  roof: true,
};

/** Saved panel prefs → Layers: known keys must be booleans, anything missing or malformed takes its default. */
export function normalizeLayers(raw: unknown): Layers {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: Layers = { ...DEFAULT_LAYERS };
  for (const key of Object.keys(DEFAULT_LAYERS) as (keyof Layers)[]) {
    if (typeof src[key] === "boolean") out[key] = src[key] as boolean;
  }
  return out;
}

export type CardLayer = keyof Layers;

/** Layers the Lovelace card can show; "ghost" is an editing aid and stays off. */
export const ALL_CARD_LAYERS: CardLayer[] = [
  "heatmap",
  "devices",
  "links",
  "labels",
  "measurements",
  "background",
  "suggestions",
  "roof",
];
export const DEFAULT_CARD_LAYERS: CardLayer[] = ["heatmap", "devices", "links", "labels", "background", "roof"];

export const CARD_LAYERS_VERSION = 2;

/** A card's layer list as it takes effect. Lists written before 0.3.0 carry no `layers_version`
 * and name neither "devices" nor "measurements"; devices were always drawn then, so such a
 * list keeps them. A versioned list is taken literally. */
export function effectiveCardLayerList(list: readonly CardLayer[] | undefined, version?: number): CardLayer[] {
  const l = list ?? DEFAULT_CARD_LAYERS;
  if (version !== undefined) return [...l];
  return l.includes("devices") || l.includes("measurements") ? [...l] : [...l, "devices"];
}

export function cardLayers(list: readonly CardLayer[] | undefined, version?: number): Layers {
  const on = new Set(effectiveCardLayerList(list, version));
  const out = { ...DEFAULT_LAYERS };
  for (const key of Object.keys(out) as (keyof Layers)[]) out[key] = key !== "ghost" && on.has(key);
  return out;
}
