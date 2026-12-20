import { readFileSync } from "node:fs";
import { eciToGeodetic, propagate } from "satellite.js";
import { describe, expect, it } from "vitest";
import { computeKeyframe, EARTH_RADIUS_KM } from "./keyframe";
import { computeOrbitPath, heightRange, orbitPeriod } from "./orbitPath";
import { classifyOrbit } from "./orbitTypes";
import { toSatrec, type Snapshot } from "./snapshot";

const snapshot = JSON.parse(
  readFileSync(new URL("../../public/data/satellites.json", import.meta.url), "utf8"),
) as Snapshot;
const time = Date.parse(snapshot.fetchedAt);

/** The ISS and the first satellite of each orbit type. */
const samples = [
  snapshot.satellites.find((row) => row[0] === 25544)!,
  ...[0, 1, 2, 3].map((type) =>
    snapshot.satellites.find((r) => classifyOrbit(r[4], r[5]) === type)!,
  ),
];

/** Distance from a point to the nearest part of the path, in kilometres. */
function distanceTo(path: Float32Array, [x, y, z]: number[]): number {
  let nearest = Infinity;
  for (let i = 0; i + 5 < path.length; i += 3) {
    const start = [path[i]!, path[i + 1]!, path[i + 2]!];
    const step = [0, 1, 2].map((axis) => path[i + 3 + axis]! - start[axis]!);
    const offset = [x! - start[0]!, y! - start[1]!, z! - start[2]!];
    const dot = (a: number[], b: number[]) => a.reduce((sum, v, axis) => sum + v * b[axis]!, 0);
    const t = Math.min(1, Math.max(0, dot(offset, step) / dot(step, step)));
    nearest = Math.min(nearest, Math.hypot(...offset.map((v, axis) => v - t * step[axis]!)));
  }
  return nearest * EARTH_RADIUS_KM;
}

describe("orbit path", () => {
  it.each(samples.map((row) => [row[1], row] as const))("closes the loop for %s", (_, row) => {
    const path = computeOrbitPath(toSatrec(row), time);
    expect(path.length).toBe(361 * 3);
    for (let axis = 0; axis < 3; axis++) {
      expect(path[axis]).toBeCloseTo(path[360 * 3 + axis]!, 5);
    }
  });

  it.each(samples.map((row) => [row[1], row] as const))("bounds the height of %s", (_, row) => {
    const satellite = toSatrec(row);
    const { lowest, highest } = heightRange(computeOrbitPath(satellite, time));
    // Large orbits shift a little more during one trip round.
    const slack = 3 + highest / 5000;
    for (let part = -0.5; part <= 0.5; part += 0.01) {
      const date = new Date(time + part * orbitPeriod(satellite));
      const { height } = eciToGeodetic(propagate(satellite, date)!.position, 0);
      expect(height).toBeGreaterThan(lowest - slack);
      expect(height).toBeLessThan(highest + slack);
    }
  });

  it.each(samples.map((row) => [row[1], row] as const))(
    "passes through %s until it's due to be redrawn",
    (_, row) => {
      const satellite = toSatrec(row);
      const path = computeOrbitPath(satellite, time);
      for (const part of [-1 / 8, 0, 1 / 16, 1 / 8]) {
        const position = computeKeyframe([satellite], time + part * orbitPeriod(satellite));
        // Straight segments cut the corner slightly, more so on bigger orbits.
        const size = Math.hypot(position[0]!, position[1]!, position[2]!);
        expect(distanceTo(path, [...position.slice(0, 3)])).toBeLessThan(size);
      }
    },
  );
});
