import { MathUtils, Vector3 } from "three";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import type { Body } from "./positions";

const HOUR = 60 * 60 * 1000;
/** How strongly the Moon pulls, in km³/s². */
const MOON_PULL = 4902.8;
export const MOON_RADIUS_KM = 1737.4;

/** As written by server/horizons.ts. */
export interface OrbitersFile {
  fetchedAt: string;
  /** Hours between positions. */
  step: number;
  /** Position in km and velocity in tenths of a metre a second, from the Moon's centre. */
  bodies: Body[];
}

interface State {
  position: Vector3;
  /** In km a second. */
  velocity: Vector3;
}

/** The two positions either side of a time, and how far it is from one to the other. */
function around({ start, states }: Body, step: number, time: number) {
  const along = (time - Date.parse(start)) / (step * HOUR);
  const index = Math.min(Math.floor(along), states.length - 2);
  const [from, to] = [states[index], states[index + 1]].map(
    (state) =>
      state && {
        position: new Vector3().fromArray(state),
        velocity: new Vector3().fromArray(state, 3).divideScalar(10_000),
      },
  );
  const share = along - index;
  return from && to && share <= 1 ? { from, to, share } : undefined;
}

/** How long one orbit takes, in seconds, and half its length, in km. */
function sizeOf({ position, velocity }: State) {
  const half = 1 / (2 / position.length() - velocity.lengthSq() / MOON_PULL);
  return { half, period: 2 * Math.PI * Math.sqrt(half ** 3 / MOON_PULL) };
}

/** Where something is some seconds before or after this, with only the Moon pulling on it. */
export function coast(state: State, seconds: number): Vector3 {
  const { position, velocity } = state;
  const { half } = sizeOf(state);
  const distance = position.length();
  const rate = Math.sqrt(MOON_PULL / half ** 3);
  const outward = position.dot(velocity) / Math.sqrt(MOON_PULL * half);
  // Kepler's equation, for the angle it has turned through, by Newton's method.
  let angle = rate * seconds;
  for (let i = 0; i < 8; i++) {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const error = angle - (1 - distance / half) * sin + outward * (1 - cos) - rate * seconds;
    angle -= error / (1 - (1 - distance / half) * cos + outward * sin);
  }
  return new Vector3()
    .addScaledVector(position, 1 - (half / distance) * (1 - Math.cos(angle)))
    .addScaledVector(velocity, seconds - (angle - Math.sin(angle)) / rate);
}

/**
 * Where a spacecraft orbiting the Moon is, from the Moon's centre, in the scene's axes and Earth
 * radii. Returns false if the time is outside the ones we have.
 */
export function orbiterAt(body: Body, step: number, time: number, target: Vector3): boolean {
  const near = around(body, step, time);
  if (!near) return false;
  const { from, to, share } = near;
  // The real Moon is lumpy, so following the orbit on from one and back from the other differ a little.
  const { x, y, z } = coast(from, share * step * 3600).lerp(
    coast(to, (share - 1) * step * 3600),
    MathUtils.smoothstep(share, 0, 1),
  );
  target.set(x, z, -y).divideScalar(EARTH_RADIUS_KM);
  return true;
}

/** Seconds to go round once, or undefined when that isn't known. */
export function periodAt(body: Body, step: number, time: number): number | undefined {
  const near = around(body, step, time);
  return near && sizeOf(near.from).period;
}

/** How many straight pieces an orbit is drawn with, more or less. */
const PIECES = 200;

/** The whole orbit around a time, or as much as is known, as x, y, z points from the Moon's centre. */
export function orbitAt(body: Body, step: number, time: number): Float32Array {
  const near = around(body, step, time);
  if (!near) return new Float32Array();
  const { half, period } = sizeOf(near.from);
  const point = new Vector3();
  const follow = (way: 1 | -1) => {
    const points: number[][] = [];
    let seconds = 0;
    while (seconds < period / 2) {
      if (!orbiterAt(body, step, time + way * seconds * 1000, point)) break;
      points.push(point.toArray());
      // Shorter steps close in, where it moves fast and turns sharply.
      seconds += ((period / PIECES) * point.length() * EARTH_RADIUS_KM) / half;
    }
    // Both ways end at the same place, so there's no gap.
    if (orbiterAt(body, step, time + (way * period * 1000) / 2, point)) {
      points.push(point.toArray());
    }
    return points;
  };
  return new Float32Array([...follow(-1).toReversed(), ...follow(1).slice(1)].flat());
}
