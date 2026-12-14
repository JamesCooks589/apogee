import { gstime, jday, sunPos } from "satellite.js";
import { Vector3 } from "three";

/** Which way the Sun is from Earth, in the scene's fixed axes. */
export function sunDirection(time: number): Vector3 {
  const { x, y, z } = sunPos(jday(new Date(time))).rsun;
  return new Vector3(x, z, -y).normalize();
}

/** How far Earth has turned about its axis, in radians, lining Greenwich up with the fixed sky. */
export function earthRotation(time: number): number {
  return gstime(new Date(time));
}
