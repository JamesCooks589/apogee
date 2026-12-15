import { eciToGeodetic, propagate, type SatRec } from "satellite.js";
import { EARTH_RADIUS_KM } from "./keyframe";

const SEGMENTS = 360;
const MINUTE = 60_000;

/** How long one trip around the orbit takes, in milliseconds. */
export function orbitPeriod(satellite: SatRec): number {
  return ((2 * Math.PI) / satellite.no) * MINUTE;
}

/** Solves Kepler's equation: how far round a stretched orbit a satellite is, from its timing. */
function eccentricAnomaly(meanAnomaly: number, eccentricity: number): number {
  let anomaly = meanAnomaly + eccentricity * Math.sin(meanAnomaly);
  for (let i = 0; i < 12; i++) {
    anomaly -=
      (anomaly - eccentricity * Math.sin(anomaly) - meanAnomaly) /
      (1 - eccentricity * Math.cos(anomaly));
  }
  return anomaly;
}

/**
 * One full orbit as x, y, z points in the scene's axes, from half an orbit before this time to half
 * an orbit after. Points are spread evenly around the orbit rather than evenly in time, because a
 * satellite on a stretched orbit races through the low part.
 */
export function computeOrbitPath(satellite: SatRec, time: number): Float32Array<ArrayBuffer> {
  const { ecco, no, mo, jdsatepoch } = satellite;
  const epoch = (jdsatepoch - 2440587.5) * 1440;
  const here = eccentricAnomaly((mo + no * (time / MINUTE - epoch)) % (2 * Math.PI), ecco);
  const meanHere = here - ecco * Math.sin(here);

  const points: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const anomaly = here + (i / SEGMENTS - 0.5) * 2 * Math.PI;
    const minutes = (anomaly - ecco * Math.sin(anomaly) - meanHere) / no;
    const state = propagate(satellite, new Date(time + minutes * MINUTE));
    if (!state) continue;
    const { x, y, z } = state.position;
    points.push(x / EARTH_RADIUS_KM, z / EARTH_RADIUS_KM, -y / EARTH_RADIUS_KM);
  }

  // Orbits turn slowly, so the two ends miss each other by a few kilometres. Share the gap out over
  // the far side of the loop, leaving the part near the satellite exact.
  if (points.length === (SEGMENTS + 1) * 3) {
    const gap = [0, 1, 2].map((axis) => points[SEGMENTS * 3 + axis]! - points[axis]!);
    for (let i = 0; i <= SEGMENTS; i++) {
      const share = 4 * (i / SEGMENTS - 0.5) ** 3;
      for (let axis = 0; axis < 3; axis++) points[i * 3 + axis]! -= gap[axis]! * share;
    }
  }
  return new Float32Array(points);
}

/**
 * The least and greatest height above the ground along a path from computeOrbitPath, in kilometres.
 * Measured like the live height, from an Earth that's 21 km flatter at the poles. Quoted apogees
 * assume it's round, so a satellite can appear to fly higher than its own highest point.
 */
export function heightRange(points: Float32Array): { lowest: number; highest: number } {
  let lowest = Infinity;
  let highest = -Infinity;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = points.subarray(i, i + 3);
    const position = {
      x: x! * EARTH_RADIUS_KM,
      y: -z! * EARTH_RADIUS_KM,
      z: y! * EARTH_RADIUS_KM,
    };
    // Height doesn't depend on which way round Earth has turned.
    const { height } = eciToGeodetic(position, 0);
    lowest = Math.min(lowest, height);
    highest = Math.max(highest, height);
  }
  return { lowest, highest };
}
