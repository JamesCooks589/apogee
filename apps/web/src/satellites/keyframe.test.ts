import { readFileSync } from "node:fs";
import { eciToGeodetic, gstime, propagate } from "satellite.js";
import { describe, expect, it } from "vitest";
import { computeKeyframe, EARTH_RADIUS_KM, KEYFRAME_SECONDS, KEYFRAME_STRIDE } from "./keyframe";
import { toSatrec, type Snapshot } from "./snapshot";

const snapshot = JSON.parse(
  readFileSync(new URL("../../public/data/satellites.json", import.meta.url), "utf8"),
) as Snapshot;
const satellites = snapshot.satellites.map(toSatrec);
const start = Date.parse(snapshot.fetchedAt);

describe("satellite positions", () => {
  it("puts the ISS at its known height and within its known latitudes", () => {
    const iss = satellites[snapshot.satellites.findIndex((row) => row[0] === 25544)]!;
    for (let minute = 0; minute < 95; minute += 5) {
      const date = new Date(start + minute * 60_000);
      const { height, latitude } = eciToGeodetic(propagate(iss, date)!.position, gstime(date));
      expect(height).toBeGreaterThan(370);
      expect(height).toBeLessThan(460);
      expect(Math.abs((latitude * 180) / Math.PI)).toBeLessThan(52);
    }
  });

  it("stays within 50 m of the exact path halfway between keyframes", () => {
    const length = KEYFRAME_SECONDS * 1000;
    const from = computeKeyframe(satellites, start);
    const exact = computeKeyframe(satellites, start + length / 2);
    const to = computeKeyframe(satellites, start + length);

    let worst = 0;
    for (let i = 0; i < from.length; i += KEYFRAME_STRIDE) {
      if (from[i] === 0 || exact[i] === 0 || to[i] === 0) continue;
      // The shader's Hermite curve at its midpoint.
      const offsets = [0, 1, 2].map(
        (axis) =>
          (from[i + axis]! + to[i + axis]!) / 2 +
          (from[i + axis + 3]! - to[i + axis + 3]!) / 8 -
          exact[i + axis]!,
      );
      worst = Math.max(worst, Math.hypot(...offsets) * EARTH_RADIUS_KM);
    }
    expect(worst).toBeLessThan(0.05);
  });

  it("leaves a satellite it can't place as zeros", () => {
    const decayed = toSatrec([
      ...snapshot.satellites[0]!.slice(0, 4),
      16.9,
      0.0001,
      51,
      0,
      0,
      0,
      0.9,
      0.5,
      0,
    ] as unknown as Snapshot["satellites"][number]);
    const keyframe = computeKeyframe([decayed], start + 400 * 86_400_000);
    expect([...keyframe]).toEqual([0, 0, 0, 0, 0, 0]);
  });
});
