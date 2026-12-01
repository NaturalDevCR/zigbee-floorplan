import { curveMidpoint, dist, lerp, polylineLength, wallPolyline } from "./geometry";
import type { Pt, Wall } from "./types";

/** "3.25 m": meters with at most two decimals, trailing zeros trimmed. */
export function formatLength(m: number): string {
  return `${Number(m.toFixed(2))} m`;
}

/** Estimated on-screen width (px) of a dimension label at the 10.5 px font used on the canvas. */
export const dimLabelWidth = (text: string): number => text.length * 6.2 + 6;

/** Where and how a wall's length label is drawn. */
export interface WallDimension {
  /** world point on the wall the label is centered on (straight: midpoint; curve: Bézier t=½) */
  at: Pt;
  /** degrees, in (-90, 90] so the text never reads upside down */
  angle: number;
  /** unit vector toward the label's side (the text's own "up") */
  normal: Pt;
  text: string;
}

/** Length label for a wall, or null when the wall is degenerate or the label wouldn't fit along it at `scale` (px/m). */
export function wallDimension(wall: Wall, scale: number, heightText: string | null): WallDimension | null {
  if (dist(wall.a, wall.b) < 1e-6) return null;
  const length = wall.curve ? polylineLength(wallPolyline(wall)) : dist(wall.a, wall.b);
  const text = heightText ? `${formatLength(length)} · ${heightText}` : formatLength(length);
  if (dimLabelWidth(text) > length * scale) return null;
  // a quadratic Bézier's tangent at t=½ is parallel to its chord
  let angle = (Math.atan2(wall.b.y - wall.a.y, wall.b.x - wall.a.x) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  else if (angle <= -90) angle += 180;
  const rad = (angle * Math.PI) / 180;
  return {
    at: wall.curve ? curveMidpoint(wall.a, wall.b, wall.curve) : lerp(wall.a, wall.b, 0.5),
    angle,
    normal: { x: Math.sin(rad), y: -Math.cos(rad) },
    text,
  };
}
