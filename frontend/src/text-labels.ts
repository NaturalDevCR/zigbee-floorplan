import type { Pt, TextLabel } from "./types";

/** meters; text height of a new label */
export const DEFAULT_TEXT_SIZE = 0.3;
export const MIN_TEXT_SIZE = 0.05;
export const MAX_TEXT_SIZE = 5;
/** code points kept after trimming */
export const MAX_TEXT_LENGTH = 200;
/** labels kept per floor when loading */
export const MAX_LABELS_PER_FLOOR = 500;
/** labels shorter than this on screen (px) are neither drawn nor clickable */
export const MIN_TEXT_PX = 5;
/** approximate glyph advance as a fraction of the text height */
const CHAR_WIDTH = 0.6;
/** screen pixels of slack around a label's box when clicking it */
const HIT_PAD_PX = 3;

/** Trimmed text capped at MAX_TEXT_LENGTH code points; "" means "no label". */
export function cleanLabelText(raw: string): string {
  // pre-slice code units so hostile megabyte strings stay cheap; 2 units per code point is the worst case
  return [...raw.trim().slice(0, MAX_TEXT_LENGTH * 2)].slice(0, MAX_TEXT_LENGTH).join("").trim();
}

/** Text height clamped to [MIN_TEXT_SIZE, MAX_TEXT_SIZE]; non-finite values give the default. */
export function clampTextSize(v: number): number {
  return Number.isFinite(v) ? Math.min(MAX_TEXT_SIZE, Math.max(MIN_TEXT_SIZE, v)) : DEFAULT_TEXT_SIZE;
}

/** Degrees wrapped to [0, 360); non-finite values give 0. */
export function wrapLabelRotation(v: number): number {
  return Number.isFinite(v) ? ((v % 360) + 360) % 360 : 0;
}

/** Approximate rendered width in meters: 0.6 × size per character. */
export function textLabelWidth(l: Pick<TextLabel, "text" | "size">): number {
  return CHAR_WIDTH * l.size * Math.max(1, [...l.text].length);
}

/** World-space corners of the label's rotated box: top-left, top-right, bottom-right, bottom-left in its own frame. */
export function textLabelCorners(l: TextLabel): Pt[] {
  const r = (l.rotation * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const hw = textLabelWidth(l) / 2;
  const hh = l.size / 2;
  return [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([lx, ly]) => ({ x: l.x + lx * cos - ly * sin, y: l.y + lx * sin + ly * cos }));
}

/** True when the label is tall enough on screen (at `scale` px per meter) to be drawn. */
export function textLabelShown(l: TextLabel, scale: number): boolean {
  return l.size * scale >= MIN_TEXT_PX;
}

/** Id of the topmost drawn label whose rotated box, padded by a few screen pixels, contains `pt`. */
export function textLabelAt(labels: TextLabel[], pt: Pt, scale: number): string | null {
  const pad = HIT_PAD_PX / scale;
  for (let i = labels.length - 1; i >= 0; i--) {
    const l = labels[i];
    if (!textLabelShown(l, scale)) continue;
    const r = (l.rotation * Math.PI) / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const dx = pt.x - l.x;
    const dy = pt.y - l.y;
    const lx = dx * cos + dy * sin;
    const ly = -dx * sin + dy * cos;
    if (Math.abs(lx) <= textLabelWidth(l) / 2 + pad && Math.abs(ly) <= l.size / 2 + pad) return l.id;
  }
  return null;
}
