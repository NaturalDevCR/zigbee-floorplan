// @vitest-environment happy-dom
import { render } from "lit";
import { describe, expect, it } from "vitest";
import { translator } from "../src/i18n";
import { renderInspector, type PaneContext } from "../src/panel/panes";
import { addBuilding, addFloor, addOpening, addWalls, createProject, setWallHeight, updateOpening } from "../src/project/ops";
import type { Opening, Project } from "../src/types";

const p = (x: number, y: number) => ({ x, y });

function withWalls(n = 1) {
  const b = addBuilding(createProject(), "House");
  const { project, floorId } = addFloor(b.project, "Ground", b.buildingId);
  const walls = Array.from({ length: n }, (_, i) => ({ a: p(0, i), b: p(5, i), thickness: 0.1, material: "brick" as const }));
  const { project: p1, ids } = addWalls(project, floorId, walls);
  return { project: p1, floorId, ids };
}

/** Renders the inspector in Spanish; `edit` applies the op and re-renders, like the panel. */
function mount(project: Project, floorId: string, selection: string[]) {
  const state = { project, edits: 0, lengths: [] as number[] };
  const el = document.createElement("div");
  const edit = (fn: (p: Project) => Project): void => {
    state.project = fn(state.project);
    state.edits++;
    draw();
  };
  const draw = (): void => {
    const ctx = {
      t: translator("es"),
      project: state.project,
      floor: state.project.floors.find((f) => f.id === floorId),
      network: null,
      rf: null,
      selection,
      canEdit: true,
      edit,
      editWalls: () => {},
      setWallLength: (_id: string, v: number) => state.lengths.push(v),
      editOpening: (wallId: string, openingId: string, patch: Partial<Omit<Opening, "id">>) =>
        edit((pr) => updateOpening(pr, floorId, wallId, openingId, patch)),
      removeOpening: () => {},
    } as unknown as PaneContext;
    render(renderInspector(ctx), el);
  };
  draw();
  return { el, state };
}

function field<T extends HTMLInputElement | HTMLSelectElement>(el: HTMLElement, label: string): T {
  const lbl = [...el.querySelectorAll("label.field")].find((l) => l.querySelector("span")?.textContent?.trim() === label);
  if (!lbl) throw new Error(`no field "${label}"`);
  return lbl.querySelector("input, select") as T;
}

function change(input: HTMLInputElement | HTMLSelectElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("change"));
}

describe("inspector: wall height", () => {
  it("shows full walls as empty with the floor height as placeholder", () => {
    const { project, floorId, ids } = withWalls();
    const { el } = mount(project, floorId, ids);
    const input = field<HTMLInputElement>(el, "Altura (m)");
    expect(input.value).toBe("");
    expect(input.placeholder).toBe("completa · 2.7 m");
  });

  it("sets the height of every selected wall in one edit", () => {
    const { project, floorId, ids } = withWalls(2);
    const { el, state } = mount(project, floorId, ids);
    change(field(el, "Altura (m)"), "1.1");
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls.map((w) => w.height)).toEqual([1.1, 1.1]);
    expect(field<HTMLInputElement>(el, "Altura (m)").value).toBe("1.1");
  });

  it("shows mixed heights as —", () => {
    const { project, floorId, ids } = withWalls(2);
    const mixed = setWallHeight(setWallHeight(project, floorId, [ids[0]], 1), floorId, [ids[1]], 1.5);
    const { el } = mount(mixed, floorId, ids);
    const input = field<HTMLInputElement>(el, "Altura (m)");
    expect(input.value).toBe("");
    expect(input.placeholder).toBe("—");
  });

  it("clearing the field restores full height", () => {
    const { project, floorId, ids } = withWalls(2);
    const half = setWallHeight(project, floorId, ids, 1);
    const { el, state } = mount(half, floorId, ids);
    change(field(el, "Altura (m)"), "");
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls.every((w) => !("height" in w))).toBe(true);
  });
});

describe("inspector: wall length", () => {
  it("applies a valid length", () => {
    const { project, floorId, ids } = withWalls();
    const { el, state } = mount(project, floorId, ids);
    change(field(el, "Largo (m)"), "3");
    expect(state.lengths).toEqual([3]);
  });

  it("ignores zero and negative input and shows the current length again", () => {
    const { project, floorId, ids } = withWalls();
    const { el, state } = mount(project, floorId, ids);
    for (const bad of ["0", "-2", "0.001"]) {
      change(field(el, "Largo (m)"), bad);
      expect(field<HTMLInputElement>(el, "Largo (m)").value).toBe("5");
    }
    expect(state.lengths).toEqual([]);
  });
});

describe("inspector: door hinge and side", () => {
  function withDoor() {
    const { project, floorId, ids } = withWalls();
    const { project: p1, id } = addOpening(project, floorId, ids[0], 0.5);
    return { project: p1, floorId, ids, openingId: id! };
  }
  const flipButton = (el: HTMLElement) => el.querySelector<HTMLButtonElement>("button.flip-side");

  it("offers Izquierda / Derecha / Sin hoja under Bisagra", () => {
    const { project, floorId, ids } = withDoor();
    const { el } = mount(project, floorId, ids);
    const select = field<HTMLSelectElement>(el, "Bisagra");
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual(["Izquierda", "Derecha", "Sin hoja"]);
    expect(select.value).toBe("right");
  });

  it("changing the hinge edits the swing", () => {
    const { project, floorId, ids } = withDoor();
    const { el, state } = mount(project, floorId, ids);
    change(field(el, "Bisagra"), "left");
    expect(state.project.floors[0].walls[0].openings![0].swing).toBe("left");
  });

  it("Invertir lado flips the door in one edit and shows the side it opens to", () => {
    const { project, floorId, ids } = withDoor();
    const { el, state } = mount(project, floorId, ids);
    const before = flipButton(el)!;
    expect(before.textContent).toContain("Invertir lado");
    expect(before.getAttribute("aria-pressed")).toBe("false");
    // wall runs a→b along +x: the leaf opens toward +y (down on screen)
    expect(before.querySelector(".side-arrow")!.textContent).toBe("↓");
    before.click();
    expect(state.edits).toBe(1);
    expect(state.project.floors[0].walls[0].openings![0].flip).toBe(true);
    const after = flipButton(el)!;
    expect(after.getAttribute("aria-pressed")).toBe("true");
    expect(after.querySelector(".side-arrow")!.textContent).toBe("↑");
  });

  it("a plain opening (Sin hoja) has no side toggle", () => {
    const { project, floorId, ids } = withDoor();
    const { el } = mount(project, floorId, ids);
    change(field(el, "Bisagra"), "none");
    expect(flipButton(el)).toBeNull();
  });
});
