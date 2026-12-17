import { propagate, type SatRec } from "satellite.js";
import { EARTH_RADIUS_KM } from "../satellites/keyframe";
import {
  horizonAt,
  isSunlit,
  lookAt,
  sunAt,
  sunHeight,
  type Look,
  type Place,
  type Point,
} from "./sky";

export interface PassMoment extends Look {
  /** In milliseconds since 1970. */
  time: number;
}

/** One trip across the sky that can be seen, from when it can first be seen to when it no longer can. */
export interface Pass {
  /** Which satellite, by its place in the list. */
  satellite: number;
  start: PassMoment;
  highest: PassMoment;
  end: PassMoment;
  /** Whether it goes into Earth's shadow at the end, rather than getting low. */
  fades: boolean;
  /** The way it takes, every few seconds. */
  path: PassMoment[];
}

const SECOND = 1000;
/** Passes over in a few minutes, so checking this often can't miss one worth seeing. */
const STRIDE = 60 * SECOND;
const STEP = 5 * SECOND;
/** Lower than this, in degrees, it's usually behind trees or buildings, or lost in haze. */
export const LOWEST = 10;
/** It has to climb at least this high to be worth going outside for. */
const WORTHWHILE = 15;
/** How far down the Sun has to be for the sky to be dark enough for something this bright. */
const DUSK = -6;
/** Shorter than this, it's gone before you've found it. */
const SHORTEST = 60 * SECOND;

function positionOf(satellite: SatRec, time: number): Point | undefined {
  const state = propagate(satellite, new Date(time));
  if (!state) return undefined;
  const { x, y, z } = state.position;
  return { x: x / EARTH_RADIUS_KM, y: z / EARTH_RADIUS_KM, z: -y / EARTH_RADIUS_KM };
}

/**
 * When a bright satellite such as a space station can be seen from somewhere: it's dark there, and
 * the satellite is up and still in sunlight.
 */
export function findPasses(
  orbit: SatRec,
  satellite: number,
  place: Place,
  from: number,
  until: number,
): Pass[] {
  const look = (time: number): PassMoment | undefined => {
    const position = positionOf(orbit, time);
    return position && { time, ...lookAt(horizonAt(place, time), position) };
  };
  const isUp = (time: number) => (look(time)?.elevation ?? -90) >= LOWEST;
  const isDark = (time: number) => sunHeight(horizonAt(place, time), sunAt(time)) < DUSK;
  const isLit = (time: number) => {
    const position = positionOf(orbit, time);
    return position !== undefined && isSunlit(position, sunAt(time));
  };

  const passes: Pass[] = [];
  for (let time = from; time < until; time += STRIDE) {
    if (!isDark(time) || !isUp(time)) continue;
    // Back to the start of it, then on to the end.
    let first = time;
    while (first > from && isUp(first - STEP)) first -= STEP;
    const path: PassMoment[] = [];
    let at = first;
    for (; isUp(at); at += STEP) {
      if (isDark(at) && isLit(at)) path.push(look(at)!);
      else if (path.length > 0) break;
    }
    const [start, end] = [path[0], path.at(-1)];
    if (start && end && end.time - start.time >= SHORTEST) {
      const highest = path.reduce((best, next) => (next.elevation > best.elevation ? next : best));
      const fades = !isLit(end.time + STEP);
      if (highest.elevation >= WORTHWHILE) {
        passes.push({ satellite, start, highest, end, fades, path });
      }
    }
    while (isUp(at)) at += STEP;
    time = at;
  }
  return passes;
}
