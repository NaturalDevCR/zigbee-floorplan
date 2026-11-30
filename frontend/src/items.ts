import { mdiBedOutline, mdiCampfire, mdiChairRolling, mdiCubeOutline, mdiSofaOutline, mdiTableFurniture } from "@mdi/js";
import type { Item, ItemType, Pt } from "./types";

export interface ItemDef {
  width: number;
  depth: number;
  icon: string;
}

export const ITEM_CATALOG: Record<ItemType, ItemDef> = {
  chair: { width: 0.5, depth: 0.5, icon: mdiChairRolling },
  table: { width: 1.2, depth: 0.8, icon: mdiTableFurniture },
  sofa: { width: 2, depth: 0.9, icon: mdiSofaOutline },
  bed: { width: 1.4, depth: 2, icon: mdiBedOutline },
  firepit: { width: 0.8, depth: 0.8, icon: mdiCampfire },
  generic: { width: 1, depth: 1, icon: mdiCubeOutline },
};

export const ITEM_TYPES = Object.keys(ITEM_CATALOG) as ItemType[];

export function isItemType(v: unknown): v is ItemType {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(ITEM_CATALOG, v);
}

/** World-space corners: top-left, top-right, bottom-right, bottom-left in the item's own frame. */
export function itemCorners(item: Item): Pt[] {
  const r = (item.rotation * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const hw = item.width / 2;
  const hd = item.depth / 2;
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([lx, ly]) => ({ x: item.x + lx * cos - ly * sin, y: item.y + lx * sin + ly * cos }));
}
