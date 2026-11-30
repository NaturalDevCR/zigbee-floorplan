// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { editorConfig } from "../src/card/card-editor";
import { ZigbeeFloorplanCard } from "../src/card/zfp-card";

describe("card layers_version", () => {
  const card = () => new ZigbeeFloorplanCard();

  it("accepts 2 and no version", () => {
    expect(() => card().setConfig({ type: "t", layers: ["heatmap"], layers_version: 2 })).not.toThrow();
    expect(() => card().setConfig({ type: "t", layers: ["heatmap"] })).not.toThrow();
  });

  it("rejects any other version", () => {
    for (const v of [1, 3, "2", null]) {
      expect(() => card().setConfig({ type: "t", layers: ["heatmap"], layers_version: v as never })).toThrow(/layers_version/);
    }
  });

  it("the editor writes layers_version 2 with a layers list", () => {
    const out = editorConfig({ layers: ["heatmap"], floor: "", title: "", building: "" }, "t");
    expect(out.layers_version).toBe(2);
    expect(out.layers).toEqual(["heatmap"]);
    expect("floor" in out).toBe(false);
  });
});
