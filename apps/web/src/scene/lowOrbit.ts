import { MathUtils, Matrix4, Vector3 } from "three";
import { falling, METRE } from "../deepspace/approach";

/*
 * What it takes to look at a satellite from a few metres away, with the Earth right below it.
 * Positions are from Earth's centre, and distances are from the camera to the satellite.
 */

/** Axes that go round with a satellite: y is away from Earth, and z is ahead along its orbit. */
export function orbitAxes(position: Vector3, velocity: Vector3, target: Matrix4): Matrix4 {
  const up = position.clone().normalize();
  const ahead = velocity.clone().addScaledVector(up, -velocity.dot(up)).normalize();
  return target.makeBasis(up.clone().cross(ahead), up, ahead);
}

/** Which way Hubble is turned: z is where it looks, and y is as near to the Sun as that allows. */
export function hubbleAxes(sun: Vector3, looking: Vector3, target: Matrix4): Matrix4 {
  const ahead = looking.clone().normalize();
  const up = sun.clone().addScaledVector(ahead, -sun.dot(ahead)).normalize();
  return target.makeBasis(up.clone().cross(ahead), up, ahead);
}

/** How far to turn something about x, so that its y side faces the Sun as squarely as it can. */
export const turnAboutX = (sun: Vector3) => Math.atan2(sun.z, sun.y);

/**
 * How far to turn one of the station's wings along its mast, to face the Sun, once the truss that
 * holds it has turned by turnAboutX. side is the way it faces along x at rest, 1 or -1.
 */
export function turnOfWing(sun: Vector3, side: number): number {
  const turn = Math.atan2(Math.hypot(sun.y, sun.z), sun.x);
  return side > 0 ? turn : turn - Math.PI;
}

/** How much of the Sun's light gets past the Earth to here, from 0 to 1. */
export function sunlightAt(position: Vector3, sun: Vector3): number {
  const along = -position.dot(sun);
  if (along <= 0) return 1;
  // The Sun isn't a point and air bends its light, so it takes a few seconds to go.
  return MathUtils.smoothstep(Math.sqrt(position.lengthSq() - along ** 2), 0.998, 1.005);
}

/**
 * Where to look from, in orbitAxes: above the satellite enough to have the Earth below it, and on
 * whichever corner of it the Sun lights most.
 */
export function sunnyCorner(sun: Vector3): Vector3 {
  const side = (value: number) => (value < 0 ? -1 : 1);
  return new Vector3(0.62 * side(sun.x), 0.24, 0.75 * side(sun.z)).normalize();
}

/** Past this the view goes back out to the whole Earth, which is still below any way you look. */
export const FARTHEST_CLOSE = 0.035;

/** How much faster to zoom once the satellite is only a dot. */
export const closeBoostAt = (distance: number) => 5 * (1 - falling(distance, 0.004, 400 * METRE));

/**
 * The start of what the camera can show. Closer in it has to start closer, but depth only has so many
 * steps, and the Earth still has to hide what's behind it. Down to 5 cm, for models small enough to
 * hold: the model is drawn on its own, after the rest, so the Earth's depths aren't squeezed by it.
 */
export const nearAt = (distance: number) => MathUtils.clamp(distance * 0.05, 0.05 * METRE, 0.01);
