import { Vector3, type Matrix4 } from "three";
import { EARTH_RADIUS_KM, KEYFRAME_SECONDS, KEYFRAME_STRIDE } from "./keyframe";

/** Two neighbouring keyframes and how far time has moved from one to the other, 0 to 1. */
export interface Moment {
  from: ArrayLike<number>;
  to: ArrayLike<number>;
  progress: number;
}

/** A spot on screen, and how far from it to look, in CSS pixels. */
export interface PickArea {
  x: number;
  y: number;
  reach: number;
  width: number;
  height: number;
}

/**
 * Where one satellite is, on the same curve the vertex shader draws. False if its orbit couldn't be
 * worked out.
 */
export function positionAt({ from, to, progress: t }: Moment, index: number, out: Vector3) {
  const i = index * KEYFRAME_STRIDE;
  if (from[i] === undefined) return false;
  const missing = (data: ArrayLike<number>) =>
    data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0;
  if (missing(from) || missing(to)) return false;

  const t2 = t * t;
  const t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1;
  const b = t3 - 2 * t2 + t;
  const c = 3 * t2 - 2 * t3;
  const d = t3 - t2;
  const along = (j: number) => a * from[j]! + b * from[j + 3]! + c * to[j]! + d * to[j + 3]!;
  out.set(along(i), along(i + 1), along(i + 2));
  return true;
}

/** How fast and which way one satellite is moving along that curve, in Earth radii per keyframe. */
export function velocityAt({ from, to, progress: t }: Moment, index: number, out: Vector3) {
  const i = index * KEYFRAME_STRIDE;
  const a = 6 * t * t - 6 * t;
  const b = 3 * t * t - 4 * t + 1;
  const d = 3 * t * t - 2 * t;
  const along = (j: number) => a * (from[j]! - to[j]!) + b * from[j + 3]! + d * to[j + 3]!;
  return out.set(along(i), along(i + 1), along(i + 2));
}

/** Closer than this, satellites share one dot however far you zoom in. In Earth radii, about 1 km. */
const TOGETHER = 1 / EARTH_RADIUS_KM;
/** Any faster than this past each other, about 10 m/s, and they're only crossing paths. */
const PASSING = (0.01 * KEYFRAME_SECONDS) / EARTH_RADIUS_KM;

/** Other satellites in the same place as this one, such as everything docked to a space station. */
export function companionsOf(moment: Moment, satellite: number): number[] {
  const here = new Vector3();
  const point = new Vector3();
  const companions: number[] = [];
  if (!positionAt(moment, satellite, here)) return companions;
  const going = velocityAt(moment, satellite, new Vector3());
  const count = moment.from.length / KEYFRAME_STRIDE;
  for (let index = 0; index < count; index++) {
    if (index === satellite || !positionAt(moment, index, point)) continue;
    if (point.distanceTo(here) >= TOGETHER) continue;
    if (velocityAt(moment, index, point).distanceTo(going) < PASSING) companions.push(index);
  }
  return companions;
}

/** Whether Earth is between the camera and this point. */
export function behindEarth(camera: Vector3, point: Vector3): boolean {
  const x = point.x - camera.x;
  const y = point.y - camera.y;
  const z = point.z - camera.z;
  const along = -(camera.x * x + camera.y * y + camera.z * z) / (x * x + y * y + z * z);
  if (along <= 0 || along >= 1) return false;
  return Math.hypot(camera.x + along * x, camera.y + along * y, camera.z + along * z) < 1;
}

/**
 * Satellites this close together on screen, in pixels, are as good as in the same place. The first
 * one wins, which for a space station is the station rather than the spacecraft docked to it.
 */
const SAME_PLACE = 1;

/**
 * The visible satellite closest to a spot on screen, or undefined if none is within reach. With a
 * filter on, shown has a 0 for each satellite to ignore.
 */
export function pickSatellite(
  moment: Moment,
  viewProjection: Matrix4,
  camera: Vector3,
  area: PickArea,
  point: Vector3,
  shown?: ArrayLike<number>,
): number | undefined {
  const m = viewProjection.elements;
  const count = moment.from.length / KEYFRAME_STRIDE;
  let best: number | undefined;
  let bestDistance = area.reach + SAME_PLACE;

  for (let index = 0; index < count; index++) {
    if (shown?.[index] === 0 || !positionAt(moment, index, point)) continue;
    const { x, y, z } = point;
    const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    if (w <= 0) continue;
    const screenX = (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w + 1) / 2) * area.width;
    const screenY = ((1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) / 2) * area.height;
    const distance = Math.hypot(screenX - area.x, screenY - area.y);
    if (distance > bestDistance - SAME_PLACE || behindEarth(camera, point)) continue;
    best = index;
    bestDistance = distance;
  }
  return best;
}
