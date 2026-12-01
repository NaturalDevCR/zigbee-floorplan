import { describe, expect, it } from "vitest";
import {
  ALL_CARD_LAYERS,
  cardLayers,
  DEFAULT_CARD_LAYERS,
  DEFAULT_LAYERS,
  effectiveCardLayerList,
  normalizeLayers,
} from "../src/layers";

describe("normalizeLayers", () => {
  it("defaults everything, devices and measurements included", () => {
    expect(normalizeLayers(undefined)).toEqual(DEFAULT_LAYERS);
    expect(DEFAULT_LAYERS.devices).toBe(true);
    expect(DEFAULT_LAYERS.measurements).toBe(true);
  });

  it("turns the new layers on for prefs saved before they existed", () => {
    const old = { heatmap: false, links: true, labels: false, background: true, suggestions: false, ghost: true, roof: true };
    expect(normalizeLayers(old)).toEqual({ ...old, devices: true, measurements: true });
  });

  it("drops non-boolean values and unknown keys", () => {
    const out = normalizeLayers({ devices: "no", labels: 0, heatmap: false, measurements: null, extra: true });
    expect(out).toEqual({ ...DEFAULT_LAYERS, heatmap: false });
    expect("extra" in out).toBe(false);
  });

  it("ignores prefs that aren't an object", () => {
    for (const raw of [null, "x", 3, true, [false]]) expect(normalizeLayers(raw)).toEqual(DEFAULT_LAYERS);
  });
});

describe("card layers", () => {
  it("accepts devices and measurements; ghost isn't a card layer", () => {
    expect(ALL_CARD_LAYERS).toContain("devices");
    expect(ALL_CARD_LAYERS).toContain("measurements");
    expect(ALL_CARD_LAYERS).not.toContain("ghost");
  });

  it("defaults add devices but not measurements", () => {
    expect(DEFAULT_CARD_LAYERS).toContain("devices");
    expect(DEFAULT_CARD_LAYERS).not.toContain("measurements");
    const l = cardLayers(undefined);
    expect(l.devices).toBe(true);
    expect(l.measurements).toBe(false);
    expect(l.suggestions).toBe(false);
    expect(l.ghost).toBe(false);
  });

  it("keeps devices on for a list saved before 0.3.0", () => {
    const l = cardLayers(["heatmap", "labels"]);
    expect(l).toMatchObject({ heatmap: true, labels: true, devices: true, measurements: false, links: false });
    expect(cardLayers([]).devices).toBe(true);
    expect(effectiveCardLayerList(["heatmap"])).toEqual(["heatmap", "devices"]);
  });

  it("takes a new-style list literally", () => {
    expect(cardLayers(["measurements"])).toMatchObject({ devices: false, measurements: true });
    expect(cardLayers(["devices"])).toMatchObject({ devices: true, measurements: false });
    expect(effectiveCardLayerList(["labels", "measurements"])).toEqual(["labels", "measurements"]);
  });

  it("takes a version 2 list literally, even without devices", () => {
    expect(effectiveCardLayerList(["heatmap"], 2)).toEqual(["heatmap"]);
    expect(cardLayers(["heatmap"], 2).devices).toBe(false);
    expect(cardLayers([], 2).devices).toBe(false);
  });
});
