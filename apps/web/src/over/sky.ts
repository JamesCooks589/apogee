import { gstime, jday, sunPos } from "satellite.js";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";

/*
 * What's where in the sky from a place on the ground. Positions are in the scene's axes, where north
 * is +Y, in Earth radii. There's no Three.js here, because the worker uses it too.
 */

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** In degrees. North and east are positive. */
export interface Place {
  latitude: number;
  longitude: number;
}

/** Which way to look, in degrees: round from north through east, and up from the horizon. */
export interface Look {
  azimuth: number;
  elevation: number;
}

/** A place at one moment, with which way up, north and east are from there. */
export interface Horizon {
  position: Point;
  up: Point;
  north: Point;
  east: Point;
}

const RADIANS = Math.PI / 180;
/** How much shorter the Earth is from pole to pole than across the equator. */
const FLATTENING = 1 / 298.257223563;
const ECCENTRICITY = FLATTENING * (2 - FLATTENING);

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y + a.z * b.z;

export function horizonAt({ latitude, longitude }: Place, time: number): Horizon {
  const turned = longitude * RADIANS + gstime(new Date(time));
  const [sinLat, cosLat] = [Math.sin(latitude * RADIANS), Math.cos(latitude * RADIANS)];
  const [sin, cos] = [Math.sin(turned), Math.cos(turned)];
  const radius = 1 / Math.sqrt(1 - ECCENTRICITY * sinLat ** 2);
  return {
    position: {
      x: radius * cosLat * cos,
      y: radius * (1 - ECCENTRICITY) * sinLat,
      z: -radius * cosLat * sin,
    },
    up: { x: cosLat * cos, y: sinLat, z: -cosLat * sin },
    north: { x: -sinLat * cos, y: cosLat, z: sinLat * sin },
    east: { x: -sin, y: 0, z: -cos },
  };
}

function lookTowards({ up, north, east }: Horizon, direction: Point): Look {
  const height = dot(direction, up) / Math.sqrt(dot(direction, direction));
  const azimuth = Math.atan2(dot(direction, east), dot(direction, north)) / RADIANS;
  return {
    azimuth: (azimuth + 360) % 360,
    elevation: Math.asin(Math.min(1, Math.max(-1, height))) / RADIANS,
  };
}

/** Which way something is from there. */
export function lookAt(horizon: Horizon, { x, y, z }: Point): Look {
  const { position } = horizon;
  return lookTowards(horizon, { x: x - position.x, y: y - position.y, z: z - position.z });
}

/** Which way the Sun is from Earth, as sunDirection in scene/sky.ts. */
export function sunAt(time: number): Point {
  const { x, y, z } = sunPos(jday(new Date(time))).rsun;
  const length = Math.hypot(x, y, z);
  return { x: x / length, y: z / length, z: -y / length };
}

/** How high the Sun is in the sky there, in degrees. Below zero it has set. */
export const sunHeight = (horizon: Horizon, sun: Point) => lookTowards(horizon, sun).elevation;

/** Just above the ground, because air dims and bends the last of the sunlight. */
const SHADOW_RADIUS = 1 + 12 / EARTH_RADIUS_KM;

/** Whether something in orbit is in sunlight rather than Earth's shadow. */
export function isSunlit(position: Point, sun: Point): boolean {
  const along = -dot(position, sun);
  return along <= 0 || dot(position, position) - along ** 2 > SHADOW_RADIUS ** 2;
}

const WINDS = ["north", "north-east", "east", "south-east", "south", "south-west", "west"];

/** The nearest of eight compass directions, in words. */
export const compass = (azimuth: number) => WINDS[Math.round(azimuth / 45) % 8] ?? "north-west";
