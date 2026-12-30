import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";

/** One metre, in the scene's units. */
export const METRE = 0.001 / EARTH_RADIUS_KM;

/*
 * The way in to a spacecraft covers eight powers of ten, from all of deep space to a few metres. The
 * functions below say what happens along it. Distances are from the camera to what it turns around.
 */

/** 0 to 1 as the distance falls from one value to another, measured by ratio. */
export const falling = (distance: number, from: number, to: number) =>
  MathUtils.smoothstep(-Math.log(distance), -Math.log(from), -Math.log(to));

/** How far the view has moved from the whole region, seen from this distance, to the spacecraft. */
export const homingAt = (distance: number, whole: number) =>
  falling(distance, whole * 0.9, whole * 0.12);

/** How far everything around the spacecraft has faded, because it's now outside the view. */
export const apartAt = (distance: number) => falling(distance, 30, 2);

/** How far the view has rolled, so that away from the Sun is up. Only once there's nothing around. */
export const rollAt = (distance: number) => falling(distance, 3, 0.002);

/** How much faster to zoom across the empty part, or it would take a hundred turns of the wheel. */
export const boostAt = (distance: number) =>
  9 * falling(distance, 60, 2) * (1 - falling(distance, 2000 * METRE, 80 * METRE));

/** The same for the Moon, which is far bigger: what's orbiting it shows, and its north is up. */
export const atMoonAt = (distance: number) => falling(distance, 45, 15);

/** Part of the way round from one direction to another, the short way. */
export function turnBetween(from: Vector3, to: Vector3, share: number): Vector3 {
  const turn = new Quaternion().slerp(new Quaternion().setFromUnitVectors(from, to), share);
  return from.clone().applyQuaternion(turn);
}

/**
 * Which way Webb's model is turned: its z axis is where it looks, and its sunshield, down its y axis,
 * faces the Sun as squarely as that allows.
 */
export function webbAxes(sun: Vector3, looking: Vector3, target: Matrix4): Matrix4 {
  const ahead = looking.clone().normalize();
  const up = sun.clone().negate();
  up.addScaledVector(ahead, -up.dot(ahead)).normalize();
  return target.makeBasis(up.clone().cross(ahead), up, ahead);
}

/**
 * Which way the other models are turned, from sunAxes: y towards the Sun, or up from the plane of
 * Earth's orbit for one that spins on that, and z towards the other. Both turn once a year.
 */
export function facingAxes(facing: "sun" | "north", around: Matrix4, target: Matrix4): Matrix4 {
  const [away, up] = [new Vector3(), new Vector3()];
  around.extractBasis(away, up, new Vector3());
  const sun = away.negate();
  const [y, z] = facing === "sun" ? [sun, up] : [up, sun];
  return target.makeBasis(y.clone().cross(z), y, z);
}
