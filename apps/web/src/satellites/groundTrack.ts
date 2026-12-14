import { eciToGeodetic, gstime, propagate, type SatRec } from "satellite.js";
import { orbitPeriod } from "./orbitPath";

const DAY = 24 * 60 * 60 * 1000;
const SEGMENTS = 1080;

/**
 * How much extra is worked out before and after, as a share of the span, so the part being shown
 * can move along smoothly before a new track is needed.
 */
export const TRACK_MARGIN = 0.25;

/** How far ahead to show, in milliseconds. A day of a slow, distant orbit is already a tangle. */
export function trackSpan(satellite: SatRec): number {
  return Math.min(orbitPeriod(satellite), DAY);
}

/**
 * The places a satellite passes over, as x, y, z points on a globe of radius 1 that turns with the
 * ground. Evenly spaced in time, from the margin before this time to the margin after the span.
 * Empty if its orbit can't be worked out that far.
 */
export function computeGroundTrack(satellite: SatRec, time: number): Float32Array<ArrayBuffer> {
  const span = trackSpan(satellite);
  const points = new Float32Array((SEGMENTS + 1) * 3);
  for (let i = 0; i <= SEGMENTS; i++) {
    const share = (i / SEGMENTS) * (1 + 2 * TRACK_MARGIN) - TRACK_MARGIN;
    const date = new Date(time + share * span);
    const state = propagate(satellite, date);
    if (!state) return new Float32Array();
    const { latitude, longitude } = eciToGeodetic(state.position, gstime(date));
    points[i * 3] = Math.cos(latitude) * Math.cos(longitude);
    points[i * 3 + 1] = Math.sin(latitude);
    points[i * 3 + 2] = -Math.cos(latitude) * Math.sin(longitude);
  }
  return points;
}
