import { describe, expect, it } from "vitest";
import { createTool, SelectTool, TextTool, type Hit, type ToolHost } from "../src/canvas/tools";
import { translator, type I18nKey } from "../src/i18n";
import { addBuilding, addFloor, addTextLabel, addWalls, createProject } from "../src/project/ops";
import type { Project, Pt, TextLabel } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

const SCALE = 50;

/** Minimal host: screen = world * SCALE, no pan; records commits, emits and snap options. */
function fakeHost(
  project: Project,
  floorId: string,
  opts: { selection?: string[]; hit?: Hit | null; labelsVisible?: boolean } = {},
) {
  const state = {
    project,
    selection: opts.selection ?? [],
    preview: null as Project | null,
    commits: 0,
    emitted: [] as [string, unknown][],
    grid: [] as boolean[],
  };
  const host: ToolHost = {
    get project() {
      return state.project;
    },
    get floor() {
      return state.project.floors.find((f) => f.id === floorId)!;
    },
    vp: { scale: SCALE, tx: 0, ty: 0 },
    get selection() {
      return state.selection;
    },
    wallMaterial: "drywall",
    wallThickness: 0.15,
    itemType: "sofa",
    gridSize: 0.1,
    labelsVisible: opts.labelsVisible ?? true,
    world: (ev) => p(ev.clientX / SCALE, ev.clientY / SCALE),
    toScreen: (pt) => p(pt.x * SCALE, pt.y * SCALE),
    snap: (raw) => ({ pt: raw, kind: "grid" }),
    snapGrid: (pt, free) => {
      state.grid.push(free);
      return free ? pt : { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 };
    },
    hitTest: () => opts.hit ?? null,
    commit: (fn) => {
      state.project = fn(state.project);
      state.commits++;
    },
    select: (ids) => {
      state.selection = ids;
    },
    setPreview: (pr) => {
      state.preview = pr;
    },
    redraw: () => {},
    emit: (name, detail) => {
      state.emitted.push([name, detail]);
    },
    t: (key) => key,
  };
  return { host, state };
}

const ev = (pt: Pt, extra: Partial<PointerEvent> = {}) =>
  ({ clientX: pt.x * SCALE, clientY: pt.y * SCALE, button: 0, shiftKey: false, ...extra }) as PointerEvent;
const key = (k: string, mods: Partial<KeyboardEvent> = {}) =>
  ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false, ...mods }) as KeyboardEvent;

function withLabel(over: Partial<Omit<TextLabel, "id">> = {}) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const withText = addTextLabel(project, floorId, { id: "t1", text: "abcd", x: 2, y: 2, size: 0.5, rotation: 0, ...over });
  return { project: withText, floorId };
}

const labelOf = (pr: Project, id: string) => pr.floors[0].labels?.find((l) => l.id === id);

function drag(tool: SelectTool, host: ToolHost, from: Pt, to: Pt) {
  tool.down(ev(from), host);
  tool.move(ev(to), host);
  tool.up(ev(to), host);
}

describe("SelectTool with text labels", () => {
  it("pressing a label selects it and dragging moves it in one undo step", () => {
    const { project, floorId } = withLabel();
    const { host, state } = fakeHost(project, floorId, { hit: { kind: "text", id: "t1" } });
    drag(new SelectTool(), host, p(2, 2), p(3, 2.5));
    expect(state.selection).toEqual(["t1"]);
    expect(labelOf(state.project, "t1")).toMatchObject({ x: 3, y: 2.5 });
    expect(state.commits).toBe(1);
  });

  it("marquee selects a label only when its whole box is inside", () => {
    const { project, floorId } = withLabel();
    const a = fakeHost(project, floorId);
    drag(new SelectTool(), a.host, p(1, 1), p(3, 3));
    expect(a.state.selection).toEqual(["t1"]);
    const b = fakeHost(project, floorId);
    drag(new SelectTool(), b.host, p(1, 1), p(2, 3));
    expect(b.state.selection).toEqual([]);
  });

  it("marquee skips labels that are hidden (layer off or too small on screen)", () => {
    const { project, floorId } = withLabel();
    const off = fakeHost(project, floorId, { labelsVisible: false });
    drag(new SelectTool(), off.host, p(1, 1), p(3, 3));
    expect(off.state.selection).toEqual([]);
    const tiny = withLabel({ size: 0.05 });
    const small = fakeHost(tiny.project, tiny.floorId);
    drag(new SelectTool(), small.host, p(1, 1), p(3, 3));
    expect(small.state.selection).toEqual([]);
  });

  it("Delete removes selected labels", () => {
    const { project, floorId } = withLabel();
    const { host, state } = fakeHost(project, floorId, { selection: ["t1"] });
    expect(new SelectTool().key(key("Delete"), host)).toBe(true);
    expect(state.project.floors[0].labels).toBeUndefined();
    expect(state.selection).toEqual([]);
  });

  it("arrow keys nudge labels by one grid step (ten with Shift)", () => {
    const { project, floorId } = withLabel();
    const { host, state } = fakeHost(project, floorId, { selection: ["t1"] });
    const tool = new SelectTool();
    tool.key(key("ArrowRight"), host);
    expect(labelOf(state.project, "t1")!.x).toBeCloseTo(2.1, 9);
    tool.key(key("ArrowUp", { shiftKey: true }), host);
    expect(labelOf(state.project, "t1")!.y).toBeCloseTo(1, 9);
  });

  it("Ctrl+D duplicates selected labels and walls together in one undo step", () => {
    const { project, floorId } = withLabel();
    const { project: p1, ids } = addWalls(project, floorId, [{ a: p(0, 0), b: p(4, 0), thickness: 0.1, material: "drywall" }]);
    const { host, state } = fakeHost(p1, floorId, { selection: [ids[0], "t1"] });
    expect(new SelectTool().key(key("d", { ctrlKey: true }), host)).toBe(true);
    expect(state.commits).toBe(1);
    const f = state.project.floors[0];
    expect(f.walls).toHaveLength(2);
    expect(f.labels).toHaveLength(2);
    const copy = f.labels!.find((l) => l.id !== "t1")!;
    expect(copy.text).toBe("abcd");
    expect(copy.x).toBeCloseTo(2.2, 9);
    expect(copy.y).toBeCloseTo(2.2, 9);
    expect(state.selection).toHaveLength(2);
    expect(state.selection).toContain(copy.id);
    expect(state.selection).not.toContain("t1");
    expect(state.selection).not.toContain(ids[0]);
  });

  it("Ctrl+D works with only labels selected", () => {
    const { project, floorId } = withLabel();
    const { host, state } = fakeHost(project, floorId, { selection: ["t1"] });
    expect(new SelectTool().key(key("d", { metaKey: true }), host)).toBe(true);
    expect(state.project.floors[0].labels).toHaveLength(2);
  });
});

describe("TextTool", () => {
  function emptyFloor() {
    const b = addBuilding(createProject(), "House");
    return addFloor(b.project, "Ground", b.buildingId);
  }

  it("is created for the text tool id", () => {
    expect(createTool("text")).toBeInstanceOf(TextTool);
    expect(createTool("text").id).toBe("text");
  });

  it("click places a default label at the grid-snapped point, selects it and asks to switch to Select", () => {
    const { project, floorId } = emptyFloor();
    const { host, state } = fakeHost(project, floorId);
    const tool = new TextTool();
    tool.down(ev(p(1.23, 3.47)), host);
    expect(state.emitted).toEqual([]);
    tool.up(ev(p(1.23, 3.47)), host);
    const labels = state.project.floors[0].labels!;
    expect(labels).toHaveLength(1);
    expect(labels[0]).toMatchObject({ text: "text.default", size: 0.3, rotation: 0 });
    expect(labels[0].x).toBeCloseTo(1.2, 9);
    expect(labels[0].y).toBeCloseTo(3.5, 9);
    expect(state.commits).toBe(1);
    expect(state.selection).toEqual([labels[0].id]);
    expect(state.emitted).toEqual([["zfp-text-placed", { id: labels[0].id }]]);
    expect(state.grid.at(-1)).toBe(false);
  });

  it("Shift places without snapping", () => {
    const { project, floorId } = emptyFloor();
    const { host, state } = fakeHost(project, floorId);
    new TextTool().down(ev(p(1, 1), { shiftKey: true }), host);
    expect(state.grid.at(-1)).toBe(true);
  });

  it("ignores non-primary buttons", () => {
    const { project, floorId } = emptyFloor();
    const { host, state } = fakeHost(project, floorId);
    new TextTool().down(ev(p(1, 1), { button: 2 }), host);
    expect(state.commits).toBe(0);
    expect(state.emitted).toEqual([]);
  });
});

describe("text label strings", () => {
  it("exist in English and Spanish", () => {
    const en = translator("en");
    const es = translator("es");
    const keys: I18nKey[] = ["tool.text", "hint.text", "text.default", "inspector.text_label", "inspector.text", "inspector.text_size"];
    for (const k of keys) {
      expect(en(k)).not.toBe(k);
      expect(es(k)).not.toBe(en(k));
    }
    expect(es("text.default")).toBe("Texto");
    expect(es("tool.text")).toBe("Texto");
  });
});
