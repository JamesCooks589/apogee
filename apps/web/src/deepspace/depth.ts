import { MathUtils, Vector3 } from "three";

/**
 * How far into the zoom from Earth to L2 the camera is: 0 while satellites are the subject, 1 once
 * L2 is in view. Measured by ratio, so it changes steadily as you scroll.
 */
export function depthAt(distance: number, from: number, full: number): number {
  if (full <= from) return 0;
  return MathUtils.clamp(Math.log(distance / from) / Math.log(full / from), 0, 1);
}

/** How strongly each thing shows at some depth, 0 to 1. */
export interface Fades {
  satellites: number;
  /** What the satellites turn into: a soft light round Earth. */
  glow: number;
  moon: number;
  l2: number;
  /** How far the view has moved from Earth towards L2. */
  slide: number;
}

export function fadesAt(depth: number): Fades {
  const between = (start: number, end: number) => MathUtils.smoothstep(depth, start, end);
  return {
    satellites: 1 - between(0, 0.45),
    glow: between(0.1, 0.5),
    moon: between(0.15, 0.5),
    l2: between(0.45, 0.85),
    slide: between(0.1, 1),
  };
}

/** How to see a set of points from one side. */
export interface Framing {
  distance: number;
  /** How far along the line from the origin to look at, in the same units as the points. */
  centre: number;
}

/**
 * The closest view, looking along a direction, that fits every point. Tries looking at different
 * spots along the x axis, because what's nearer looks bigger and takes more room. The half views
 * are the tangents of half the angle the points may take up, across and up.
 */
export function frame(
  points: Vector3[],
  direction: Vector3,
  up: Vector3,
  length: number,
  halfAcross: number,
  halfUp: number,
): Framing {
  const towards = direction.clone().normalize();
  const right = up.clone().cross(towards).normalize();
  const above = towards.clone().cross(right);
  let best: Framing = { distance: Infinity, centre: 0 };
  const point = new Vector3();
  for (let share = 0.3; share <= 0.9; share += 0.02) {
    const centre = length * share;
    let distance = 0;
    for (const candidate of points) {
      point.copy(candidate);
      point.x -= centre;
      const size = Math.max(
        Math.abs(point.dot(right)) / halfAcross,
        Math.abs(point.dot(above)) / halfUp,
      );
      distance = Math.max(distance, point.dot(towards) + size);
    }
    if (distance < best.distance) best = { distance, centre };
  }
  return best;
}
