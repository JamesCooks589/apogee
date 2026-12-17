import type { Look } from "./sky";

/** How wide the sky map is, in pixels. */
export const SIZE = 268;
/** Leaves room around the edge for the compass letters. */
const RADIUS = SIZE / 2 - 18;

/** Straight up is the middle and the horizon is the edge. East is on the left, as when looking up. */
export function project({ azimuth, elevation }: Look): [x: number, y: number] {
  const away = ((90 - elevation) / 90) * RADIUS;
  const angle = (azimuth * Math.PI) / 180;
  return [SIZE / 2 - away * Math.sin(angle), SIZE / 2 - away * Math.cos(angle)];
}
